import {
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
} from 'node:path'

import HeavyCommandQueue from './HeavyCommandQueue.mjs'
import JestWorkerPlanner from './JestWorkerPlanner.mjs'
import ResidentMemorySnapshot from './ResidentMemorySnapshot.mjs'

const MEBIBYTE = 1024 * 1024
const EXIT_LACKED_ENVIRONMENT = 78
const EXIT_NOT_STARTED = 127
const QUEUE_DIRECTORY_NAME = 'hora-heavy.lock'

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
   * Find where jest sits in the command, as `jest ...` or `npx jest ...`.
   *
   * @returns {number} Index of the jest token, or -1 for another command.
   */
  findJestIndex () {
    if (basename(this.command[0]) === 'jest') {
      return 0
    }

    if (basename(this.command[0]) === 'npx' && this.command[1] === 'jest') {
      return 1
    }

    return -1
  }

  /**
   * Run the command through the queue and return its exit code.
   *
   * @returns {Promise<number>} Exit code for the script.
   */
  async run () {
    const jestIndex = this.findJestIndex()

    if (jestIndex !== -1 && this.workerMemoryMegabytes === null) {
      const refusal = 'lacked-environment: jest needs --worker-memory, the per-worker figure the stack handbook declares\n'

      writeFileSync(this.outputPath, refusal)
      process.stdout.write(refusal)

      return EXIT_LACKED_ENVIRONMENT
    }

    const queue = HeavyCommandQueue.create({
      directoryPath: join(os.tmpdir(), QUEUE_DIRECTORY_NAME),
      command: this.command.join(' '),
      onWait: holder => process.stdout.write(`waiting for: ${holder?.command} (pid ${holder?.pid}, since ${holder?.startedAt})\n`),
    })

    process.on('exit', () => queue.leave())

    await queue.enter()

    try {
      return await this.spawnCommand(jestIndex)
    } finally {
      queue.leave()
    }
  }

  /**
   * Start the command with its output going straight to the output file.
   *
   * @param {number} jestIndex - Index of the jest token, or -1.
   * @returns {Promise<number>} Exit code for the script.
   */
  spawnCommand (jestIndex) {
    const { args, env, header } = this.prepareLaunch(jestIndex)
    const snapshot = ResidentMemorySnapshot.create()

    writeFileSync(this.outputPath, `${header}\n# resident memory at start\n${snapshot.capture()}\n\n`)

    const outputDescriptor = openSync(this.outputPath, 'a')
    const child = spawn(args[0], args.slice(1), {
      stdio: ['ignore', outputDescriptor, outputDescriptor],
      env,
    })

    const forwardSignal = signal => child.kill(signal)

    process.on('SIGINT', forwardSignal)
    process.on('SIGTERM', forwardSignal)

    return new Promise(resolve => {
      child.on('error', error => {
        closeSync(outputDescriptor)
        appendFileSync(this.outputPath, `\n# could not start: ${error.message}\n`)
        resolve(EXIT_NOT_STARTED)
      })

      child.on('exit', (code, signal) => {
        closeSync(outputDescriptor)
        appendFileSync(this.outputPath, `\n# resident memory at end\n${snapshot.capture()}\n`)

        if (signal === null) {
          resolve(code)

          return
        }

        appendFileSync(this.outputPath, `# killed by ${signal}\n`)
        resolve(128 + os.constants.signals[signal])
      })
    })
  }

  /**
   * Work out the arguments, the environment and the header of the launch.
   *
   * @param {number} jestIndex - Index of the jest token, or -1.
   * @returns {{ args: Array<string>, env: object, header: string }} Launch.
   */
  prepareLaunch (jestIndex) {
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
    const workerCount = JestWorkerPlanner.create({
      cpuCount,
      availableBytes,
      workerMemoryMegabytes: this.workerMemoryMegabytes,
    })
      .plan()
    const configuration = `# workers: ${workerCount}; per-worker memory: ${this.workerMemoryMegabytes}MB; available: ${Math.round(availableBytes / MEBIBYTE)}MB; cpus: ${cpuCount}`

    if (jestIndex === -1) {
      return {
        args: this.command,
        env: {
          ...process.env,
          HORA_MAX_WORKERS: String(workerCount),
        },
        header: `# command: ${this.command.join(' ')}\n${configuration}`,
      }
    }

    const args = [
      ...this.command.slice(0, jestIndex + 1),
      `--maxWorkers=${workerCount}`,
      `--workerIdleMemoryLimit=${this.workerMemoryMegabytes}MB`,
      ...this.command.slice(jestIndex + 1),
    ]
    const heapOption = `--max-old-space-size=${this.workerMemoryMegabytes}`
    const nodeOptions = process.env.NODE_OPTIONS
      ? `${process.env.NODE_OPTIONS} ${heapOption}`
      : heapOption

    return {
      args,
      env: {
        ...process.env,
        HORA_MAX_WORKERS: String(workerCount),
        NODE_OPTIONS: nodeOptions,
      },
      header: `# command: ${args.join(' ')}\n${configuration}`,
    }
  }
}
