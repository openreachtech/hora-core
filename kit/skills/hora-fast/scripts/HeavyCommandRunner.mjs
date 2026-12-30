import {
  execFileSync,
  spawn,
} from 'node:child_process'
import {
  appendFileSync,
  closeSync,
  openSync,
  writeFileSync,
} from 'node:fs'
import os from 'node:os'
import {
  basename,
  join,
  resolve as resolvePath,
} from 'node:path'
import {
  setTimeout as sleep,
} from 'node:timers/promises'

import HeavyCommandQueue from './HeavyCommandQueue.mjs'
import JestLaunch from './JestLaunch.mjs'
import JestWorkerPlanner from './JestWorkerPlanner.mjs'
import NpmRunArguments from './NpmRunArguments.mjs'
import PackageLocator from './PackageLocator.mjs'
import PackageManifest from './PackageManifest.mjs'
import PackageTestScript, {
  NODE_OPTIONS_CONFIG_BLOCKER,
} from './PackageTestScript.mjs'
import ProcessIdentity from './ProcessIdentity.mjs'
import ResidentMemorySnapshot from './ResidentMemorySnapshot.mjs'

const MEBIBYTE = 1024 * 1024
const EXIT_LACKED_ENVIRONMENT = 78
const EXIT_NOT_STARTED = 127
const SIGNAL_EXIT_BASE = 128
const KILLED_EXIT_CODES = [
  SIGNAL_EXIT_BASE + os.constants.signals.SIGKILL,
  SIGNAL_EXIT_BASE + os.constants.signals.SIGTERM,
]
const GROUP_POLL_MILLISECONDS = 200
const GROUP_END_GRACE_MILLISECONDS = 5000
const GATE_SCRIPT = 'read -r gate || exit 1; exec "$@" </dev/null'

export default class HeavyCommandRunner {
  /**
   * Constructor.
   *
   * @param {{
   *   outputPath: string
   *   workerMemoryMegabytes: number | null
   *   command: Array<string>
   * }} params - Parameters.
   */
  constructor ({
    outputPath,
    workerMemoryMegabytes,
    command,
  }) {
    this.outputPath = outputPath
    this.workerMemoryMegabytes = workerMemoryMegabytes
    this.command = command
  }

  /**
   * Factory method, from the script's own arguments.
   *
   * @param {Array<string>} args - Arguments after the script path.
   * @returns {HeavyCommandRunner | null} Instance, or null when the arguments are unusable.
   */
  static parse (args) {
    const separatorIndex = args.indexOf('--')

    if (separatorIndex === -1) {
      return null
    }

    const options = args.slice(0, separatorIndex)
    const command = args.slice(separatorIndex + 1)
    const outputPath = this.readOption({
      options,
      name: '--output',
    })
    const workerMemoryText = this.readOption({
      options,
      name: '--worker-memory',
    })
    const workerMemoryMegabytes = workerMemoryText === null
      ? null
      : Number(workerMemoryText)

    if (command.length === 0 || outputPath === null) {
      return null
    }

    if (workerMemoryMegabytes !== null && !(workerMemoryMegabytes > 0)) {
      return null
    }

    return new this({
      outputPath,
      workerMemoryMegabytes,
      command,
    })
  }

  /**
   * Read the value that follows an option name.
   *
   * @param {{
   *   options: Array<string>
   *   name: string
   * }} params - Parameters.
   * @returns {string | null} Its value, or null when absent.
   */
  static readOption ({
    options,
    name,
  }) {
    const index = options.indexOf(name)

    return index !== -1 && options[index + 1]
      ? options[index + 1]
      : null
  }

  /**
   * Check whether the command runs jest, directly or through the package's test script.
   *
   * @returns {boolean} true for jest.
   */
  isJest () {
    return this.findDirectJestIndex() !== -1
      || this.runsJestThroughPackageScript()
  }

  /**
   * Name what keeps the worker flags or the heap cap from jest, started directly or under `npm test`.
   *
   * @returns {string | null} The reason, or null when they reach it or the command does not run jest.
   */
  findUnreachableJestReason () {
    const inBandFlag = this.findInBandFlag()

    if (inBandFlag !== null) {
      return `jest refuses ${inBandFlag} beside the worker count run-heavy.mjs adds; start it as -- sh -c '<that command>', which only queues it`
    }

    const { blocker } = this.inspectPackageTestScript()

    return blocker === null
      ? null
      : `${blocker}; run any setup as a command of its own, then jest as npx jest`
  }

  /**
   * Find where jest sits in the command, as `jest ...` or `npx jest ...`.
   *
   * @returns {number} Index of the jest token, or -1.
   */
  findDirectJestIndex () {
    if (basename(this.command[0]) === 'jest') {
      return 0
    }

    if (basename(this.command[0]) === 'npx' && this.command[1] === 'jest') {
      return 1
    }

    return -1
  }

  /**
   * Find the in-band flag the command passes to jest.
   *
   * @returns {string | null} The flag, or null.
   */
  findInBandFlag () {
    return JestLaunch.create({
      jestArgs: this.readJestArguments(),
      nodeFlags: [],
    })
      .findInBandFlag()
  }

  /**
   * Read the arguments the command itself passes to jest, directly or after the `--` of `npm test`.
   *
   * @returns {Array<string>} Arguments, empty when the command does not run jest.
   */
  readJestArguments () {
    const jestIndex = this.findDirectJestIndex()

    if (jestIndex !== -1) {
      return this.command.slice(jestIndex + 1)
    }

    const separatorIndex = this.command.indexOf('--')

    return separatorIndex !== -1 && this.runsJestThroughPackageScript()
      ? this.command.slice(separatorIndex + 1)
      : []
  }

  /**
   * Check whether the command is `npm test` and the package's test script runs jest.
   *
   * @returns {boolean} true when it does.
   */
  runsJestThroughPackageScript () {
    return this.inspectPackageTestScript()
      .runsJest
  }

  /**
   * Inspect the test script of the package in the working directory once, when the command is `npm test`.
   *
   * @returns {{ runsJest: boolean, blocker: string | null }} Result.
   */
  inspectPackageTestScript () {
    if (!this.packageInspection) {
      this.packageInspection = this.readPackageInspection()
    }

    return this.packageInspection
  }

  /**
   * Read the test script of the package npm runs in, and the npm config that reaches it.
   *
   * @returns {{ runsJest: boolean, blocker: string | null }} Result.
   */
  readPackageInspection () {
    if (basename(this.command[0]) !== 'npm') {
      return {
        runsJest: false,
        blocker: null,
      }
    }

    const npmRun = NpmRunArguments.create({ words: this.command })
      .parse()
    const disablesWorkspaces = NpmRunArguments.disablesWorkspaces(this.command)
    const { rootPath, directory, workingDirectory, unreadablePattern } = npmRun?.prefix
      ? {
        rootPath: process.cwd(),
        directory: '.',
        workingDirectory: '.',
        unreadablePattern: null,
      }
      : PackageLocator.createOnFileSystem({ cwd: process.cwd() })
        .locate({ crossesWorkspaces: !disablesWorkspaces })

    if (unreadablePattern !== null && npmRun?.scriptName === 'test') {
      return {
        runsJest: true,
        blocker: PackageTestScript.describeUnreadablePattern(unreadablePattern),
      }
    }

    const manifest = PackageManifest.parse(PackageLocator.readTextFile(join(rootPath, 'package.json')))
    const root = PackageTestScript.create({
      scripts: manifest.scripts,
      workspaces: manifest.workspaces,
      readFile: filePath => PackageLocator.readTextFile(resolvePath(rootPath, filePath)),
      listDirectory: (directoryPath, options) => PackageLocator.listSubdirectories(resolvePath(rootPath, directoryPath), options),
      rootPath,
      workingDirectory,
      isPrefixed: disablesWorkspaces,
    })
    const inspector = directory === '.'
      ? root
      : root.createMember({
        directory,
        workingDirectory,
      })

    const inspection = inspector.inspectInvocation(this.command, { environment: process.env })
    const skipsConfig = !inspection.runsJest
      || inspection.blocker !== null
      || npmRun.nodeOptions !== null

    return skipsConfig
      ? inspection
      : {
        runsJest: true,
        blocker: this.findConfiguredNodeOptionsBlocker(npmRun.prefix ?? rootPath),
      }
  }

  /**
   * Remove the workspace selection npm config get refuses with ENOWORKSPACES.
   *
   * @param {Record<string, string | undefined>} environment - Environment.
   * @returns {Record<string, string | undefined>} Environment without it.
   */
  static dropWorkspaceConfig (environment) {
    return Object.fromEntries(
      Object.entries(environment)
        .filter(([key]) => !/^npm_config_workspaces?$/iu.test(key))
    )
  }

  /**
   * Ask npm for the node-options its config files and environment set, and name what drops the heap cap.
   *
   * @param {string} prefix - Package npm reads its project config from.
   * @returns {string | null} The blocker, or null when npm keeps the heap cap.
   */
  findConfiguredNodeOptionsBlocker (prefix) {
    const configFileArgs = NpmRunArguments.readTokens(this.command.slice(1))
      .filter(it => ['userconfig', 'globalconfig'].includes(it.option?.key))
      .map(({ option }) => `--${option.key}=${option.value}`)
    const configured = this.constructor.readCommandOutput({
      command: 'npm',
      args: ['config', 'get', 'node-options', `--prefix=${prefix}`, ...configFileArgs],
      env: {
        ...this.constructor.dropWorkspaceConfig(process.env),
        NODE_OPTIONS: this.appendHeapOption(),
      },
    })

    if (configured === null) {
      return 'npm config get node-options failed, so run-heavy.mjs cannot tell whether npm keeps the heap cap'
    }

    const heapCaps = [...configured.matchAll(/--max[-_]old[-_]space[-_]size=(\d+)/gu)]
    const keepsHeapCap = ['', 'null', 'undefined'].includes(configured)
      || heapCaps.at(-1)?.[1] === String(this.readHeapCapMebibytes())

    return keepsHeapCap
      ? null
      : NODE_OPTIONS_CONFIG_BLOCKER
  }

  /**
   * Run a short command and read its output, empty when it fails.
   *
   * @param {{
   *   command: string
   *   args: Array<string>
   *   env: Record<string, string | undefined>
   * }} params - Parameters.
   * @returns {string | null} Trimmed output, or null when the command fails.
   */
  static readCommandOutput ({
    command,
    args,
    env,
  }) {
    try {
      return execFileSync(command, args, {
        encoding: 'utf8',
        env,
        stdio: ['ignore', 'pipe', 'ignore'],
      })
        .trim()
    } catch {
      return null
    }
  }

  /**
   * Add flags to jest, right after it or after the arguments npm hands to the script.
   *
   * @param {Array<string>} flags - Flags to add.
   * @returns {Array<string>} The command with the flags.
   */
  withJestFlags (flags) {
    const directIndex = this.findDirectJestIndex()

    if (directIndex !== -1) {
      return [
        ...this.command.slice(0, directIndex + 1),
        ...flags,
        ...this.command.slice(directIndex + 1),
      ]
    }

    if (this.command.includes('--')) {
      return [
        ...this.command,
        ...flags,
      ]
    }

    return [
      ...this.command,
      '--',
      ...flags,
    ]
  }

  /**
   * Run the command through the queue and return its exit code.
   *
   * @returns {Promise<number>} Exit code for the script.
   */
  async run () {
    const unreachableReason = this.findUnreachableJestReason()

    if (unreachableReason !== null) {
      return this.refuse(unreachableReason)
    }

    if (this.isJest() && this.workerMemoryMegabytes === null) {
      return this.refuse('jest needs --worker-memory, the per-worker figure the stack handbook declares')
    }

    const queue = HeavyCommandQueue.create({
      directoryPath: join(os.tmpdir(), `hora-heavy-${process.getuid()}.lock`),
      command: this.command.join(' '),
      onWait: holder => process.stdout.write(`waiting for: ${holder.command ?? 'a command'} (pid ${holder.pid}, since ${holder.startedAt ?? 'unknown'})\n`),
    })

    process.on('exit', () => queue.leave())

    const enterError = await queue.enter()
      .then(() => null, error => error)

    if (enterError !== null) {
      return this.refuse(enterError.message)
    }

    try {
      return await this.spawnCommand(queue)
    } finally {
      queue.leave()
    }
  }

  /**
   * Report a lacked-environment refusal to the output file and to stdout.
   *
   * @param {string} reason - What the environment lacks.
   * @returns {number} Exit code for the script.
   */
  refuse (reason) {
    const refusal = `lacked-environment: ${reason}\n`

    writeFileSync(this.outputPath, refusal)
    process.stdout.write(refusal)

    return EXIT_LACKED_ENVIRONMENT
  }

  /**
   * Start the command with its output going straight to the output file.
   *
   * @param {HeavyCommandQueue} queue - Queue this caller holds.
   * @returns {Promise<number>} Exit code for the script.
   */
  spawnCommand (queue) {
    const { args, env, header } = this.prepareLaunch()
    const snapshot = ResidentMemorySnapshot.create()

    writeFileSync(this.outputPath, `${header}\n# resident memory at start\n${snapshot.capture()}\n\n`)

    const outputDescriptor = openSync(this.outputPath, 'a')
    const child = spawn('sh', ['-c', GATE_SCRIPT, 'run-heavy', ...args], {
      stdio: ['pipe', outputDescriptor, outputDescriptor],
      env,
      detached: true,
    })
    const recordError = this.constructor.recordChild({
      queue,
      child,
    })

    const forwardSignal = signal => this.constructor.signalGroup({
      groupId: child.pid,
      signal,
    })

    process.on('SIGHUP', forwardSignal)
    process.on('SIGINT', forwardSignal)
    process.on('SIGTERM', forwardSignal)

    return new Promise(resolve => {
      child.on('error', error => {
        closeSync(outputDescriptor)
        appendFileSync(this.outputPath, `\n# could not start: ${error.message}\n`)
        resolve(EXIT_NOT_STARTED)
      })

      child.on('exit', async (code, signal) => {
        closeSync(outputDescriptor)
        await this.endAbandonedGroup({
          groupId: child.pid,
          code,
          signal,
        })
        await this.waitForGroupToEnd(child.pid)

        if (recordError !== null) {
          appendFileSync(this.outputPath, `\n# could not record the command in the queue: ${recordError.message}\n`)
          resolve(EXIT_NOT_STARTED)

          return
        }

        appendFileSync(this.outputPath, `\n# resident memory at end\n${snapshot.capture()}\n`)

        if (signal === null) {
          resolve(code)

          return
        }

        appendFileSync(this.outputPath, `# killed by ${signal}\n`)
        resolve(SIGNAL_EXIT_BASE + os.constants.signals[signal])
      })
    })
  }

  /**
   * Record the started command in the queue, then open its gate, or close it unopened when recording fails.
   * The command waits at the gate, so it never runs unrecorded, even when this script dies first.
   *
   * @param {{
   *   queue: HeavyCommandQueue
   *   child: import('node:child_process').ChildProcess
   * }} params - Parameters.
   * @returns {Error | null} The recording error, or null once recorded.
   */
  static recordChild ({
    queue,
    child,
  }) {
    child.stdin.on('error', () => {
      // noop
    })

    if (typeof child.pid !== 'number') {
      child.stdin.end()

      return null
    }

    try {
      queue.attachChild(child.pid)
    } catch (error) {
      child.stdin.end()

      return error
    }

    child.stdin.end('\n')

    return null
  }

  /**
   * Send a signal to every process of a group, which may already have ended.
   *
   * @param {{
   *   groupId: number
   *   signal: string
   * }} params - Parameters.
   */
  static signalGroup ({
    groupId,
    signal,
  }) {
    try {
      process.kill(-groupId, signal)
    } catch {
      // noop
    }
  }

  /**
   * Check whether a process the ended command left in its group has nobody to end it.
   * Nothing jest starts is meant to outlive it, and a killed command never ends what it started.
   *
   * @param {{
   *   code: number | null
   *   signal: string | null
   * }} params - How the command ended.
   * @returns {boolean} true when such a process would hold the queue for good.
   */
  leavesNobodyToEndGroup ({
    code,
    signal,
  }) {
    return signal !== null
      || KILLED_EXIT_CODES.includes(code)
      || this.isJest()
  }

  /**
   * End what jest or a killed command left in its group, by force once the grace has passed.
   *
   * @param {{
   *   groupId: number
   *   code: number | null
   *   signal: string | null
   * }} params - Process group of the command, and how the command ended.
   * @returns {Promise<void>} Resolves once every such process has been told to end.
   */
  async endAbandonedGroup ({
    groupId,
    code,
    signal,
  }) {
    const isAbandoned = this.leavesNobodyToEndGroup({
      code,
      signal,
    })

    if (!isAbandoned || !ProcessIdentity.hasLiveGroupMember(groupId)) {
      return
    }

    appendFileSync(this.outputPath, '\n# ended the processes the command left running\n')
    this.constructor.signalGroup({
      groupId,
      signal: 'SIGTERM',
    })

    await Promise.race([
      this.waitForGroupToEnd(groupId),
      sleep(GROUP_END_GRACE_MILLISECONDS, null, { ref: false }),
    ])

    if (ProcessIdentity.hasLiveGroupMember(groupId)) {
      this.constructor.signalGroup({
        groupId,
        signal: 'SIGKILL',
      })
    }
  }

  /**
   * Hold the queue until every process the command left in its group has ended.
   *
   * @param {number} groupId - Process group of the command.
   * @returns {Promise<void>} Resolves once the group is empty.
   */
  async waitForGroupToEnd (groupId) {
    if (!ProcessIdentity.hasLiveGroupMember(groupId)) {
      return
    }

    await sleep(GROUP_POLL_MILLISECONDS)
    await this.waitForGroupToEnd(groupId)
  }

  /**
   * Work out the arguments, the environment and the header of the launch.
   *
   * @returns {{ args: Array<string>, env: object, header: string }} Launch.
   */
  prepareLaunch () {
    if (this.workerMemoryMegabytes === null) {
      return {
        args: this.command,
        env: process.env,
        header: `# command: ${this.command.join(' ')}`,
      }
    }

    const cpuCount = os.cpus().length
    const availableBytes = JestWorkerPlanner.measureAvailableBytes({
      processObject: process,
      osObject: os,
    })
    const isJest = this.isJest()
    const { workerCount, idleLimitMebibytes } = JestWorkerPlanner.create({
      cpuCount,
      availableBytes,
      workerMemoryMegabytes: this.workerMemoryMegabytes,
      capsHeap: isJest,
    })
      .plan()
    const jestLimitsText = isJest
      ? `recycled above: ${idleLimitMebibytes}MiB; heap cap: ${this.readHeapCapMebibytes()}MiB; `
      : ''
    const configuration = `# workers: ${workerCount}; per-worker memory: ${this.workerMemoryMegabytes}MB; ${jestLimitsText}available: ${Math.round(availableBytes / MEBIBYTE)}MB; cpus: ${cpuCount}`
    const args = isJest
      ? this.withJestFlags([
        `--maxWorkers=${workerCount}`,
        `--workerIdleMemoryLimit=${idleLimitMebibytes}MiB`,
      ])
      : this.command
    const heapLimitHash = isJest
      ? { NODE_OPTIONS: this.appendHeapOption() }
      : {}

    return {
      args,
      env: {
        ...process.env,
        HORA_MAX_WORKERS: String(workerCount),
        ...heapLimitHash,
      },
      header: `# command: ${args.join(' ')}\n${configuration}`,
    }
  }

  /**
   * Read the heap cap of one jest worker, which leaves the figure free above the idle limit.
   *
   * @returns {number} Heap cap in MiB.
   */
  readHeapCapMebibytes () {
    return JestWorkerPlanner.create({
      cpuCount: 1,
      availableBytes: 0,
      workerMemoryMegabytes: this.workerMemoryMegabytes,
      capsHeap: true,
    })
      .plan()
      .heapCapMebibytes
  }

  /**
   * Add the per-worker heap cap to the NODE_OPTIONS already set.
   *
   * @returns {string} NODE_OPTIONS for the launch.
   */
  appendHeapOption () {
    const heapOption = `--max-old-space-size=${this.readHeapCapMebibytes()}`

    if (!process.env.NODE_OPTIONS) {
      return heapOption
    }

    return `${process.env.NODE_OPTIONS} ${heapOption}`
  }
}
