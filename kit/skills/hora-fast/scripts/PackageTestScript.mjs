import {
  basename,
  isAbsolute,
  join,
  posix,
} from 'node:path'

import JestLaunch from './JestLaunch.mjs'
import NpmRunArguments from './NpmRunArguments.mjs'
import PackageWorkspaces from './PackageWorkspaces.mjs'
import ShellScript from './ShellScript.mjs'

const JEST_MENTION_PATTERN = /\bjest\b/u
const SHELL_PROGRAMS = [
  'sh',
  'bash',
  'zsh',
]
const MAX_DEPTH = 3
const BUILT_IN_SCRIPTS = {
  env: 'env',
}
const NO_JEST = {
  runsJest: false,
  blocker: null,
}
const UNREADABLE_JEST = {
  runsJest: true,
  blocker: 'the test script names jest, but run-heavy.mjs cannot tell how it starts jest',
}

export default class PackageTestScript {
  /**
   * Constructor.
   *
   * @param {{
   *   scripts: Record<string, string>
   *   workspaces?: Array<string> | { packages?: Array<string> }
   *   readFile: (filePath: string) => string | null
   *   listDirectory?: (directoryPath: string, options: { includesLinks: boolean }) => Array<string> | null
   *   rootPath?: string
   *   directory?: string
   *   workingDirectory?: string
   *   root?: PackageTestScript | null
   * }} params - Parameters.
   */
  constructor ({
    scripts,
    workspaces = [],
    readFile,
    listDirectory = () => null,
    rootPath = '/',
    directory = '.',
    workingDirectory = directory,
    root = null,
  }) {
    this.scripts = scripts
    this.workspaces = workspaces
    this.readFile = readFile
    this.listDirectory = listDirectory
    this.rootPath = rootPath
    this.directory = directory
    this.workingDirectory = workingDirectory
    this.root = root ?? this
  }

  /**
   * Factory method.
   *
   * @param {{
   *   scripts: Record<string, string>
   *   workspaces?: Array<string> | { packages?: Array<string> }
   *   readFile: (filePath: string) => string | null
   *   listDirectory?: (directoryPath: string, options: { includesLinks: boolean }) => Array<string> | null
   *   rootPath?: string
   *   directory?: string
   *   workingDirectory?: string
   *   root?: PackageTestScript | null
   * }} params - Parameters.
   * @returns {PackageTestScript} Instance of this class.
   */
  static create ({
    scripts,
    workspaces,
    readFile,
    listDirectory,
    rootPath,
    directory,
    workingDirectory,
    root,
  }) {
    return new this({
      scripts,
      workspaces,
      readFile,
      listDirectory,
      rootPath,
      directory,
      workingDirectory,
      root,
    })
  }

  /**
   * Tell whether the test script runs jest, and what keeps the added limits from reaching it.
   * A command that names jest in a way this class cannot follow counts as blocked.
   *
   * @param {{
   *   ignoresScripts?: boolean
   * }} [params] - Parameters.
   * @returns {{ runsJest: boolean, blocker: string | null }} Result.
   */
  inspect ({
    ignoresScripts = false,
  } = {}) {
    const hooks = this.constructor.listRunScriptNames({
      scripts: this.scripts,
      scriptName: 'test',
      ignoresScripts,
    })
      .filter(it => it !== 'test')
    const reachedHook = hooks.find(it => this.constructor.reachesJest({
      text: this.scripts[it],
      owner: this,
      depth: 0,
      ignoresScripts,
    }))

    if (reachedHook) {
      return {
        runsJest: true,
        blocker: `npm test reaches jest through the ${reachedHook} script, where the flags run-heavy.mjs adds cannot follow`,
      }
    }

    const text = this.scripts.test ?? ''
    const result = this.inspectText({
      text,
      depth: 0,
      ignoresScripts,
    })
    const isOpenEnded = result.runsJest
      && result.blocker === null
      && ShellScript.create({ text })
        .endsWithSeparator()

    if (isOpenEnded) {
      return {
        runsJest: true,
        blocker: 'the test script ends in a separator after jest, so the flags npm appends would run as a command of their own',
      }
    }

    return result
  }

  /**
   * Inspect a script or a shell file, one command at a time.
   *
   * @param {{
   *   text: string
   *   depth: number
   *   ignoresScripts?: boolean
   * }} params - Parameters.
   * @returns {{ runsJest: boolean, blocker: string | null }} Result.
   */
  inspectText ({
    text,
    depth,
    ignoresScripts = false,
  }) {
    const commands = ShellScript.create({ text })
      .listCommands()
    const findings = commands.map((command, index) => this.inspectCommand({
      command,
      isLast: index === commands.length - 1,
      earlierNodeOptions: ShellScript.collectNodeOptionsAssignments(commands.slice(0, index)),
      depth,
      ignoresScripts,
    }))

    return findings.find(it => it.blocker !== null)
      ?? findings.find(it => it.runsJest)
      ?? NO_JEST
  }

  /**
   * Inspect one command: jest itself, a shell file, or another npm script.
   *
   * @param {{
   *   command: { words: Array<string>, endsInComment: boolean }
   *   isLast: boolean
   *   earlierNodeOptions: Array<string>
   *   depth: number
   *   ignoresScripts: boolean
   * }} params - Parameters.
   * @returns {{ runsJest: boolean, blocker: string | null }} Result.
   */
  inspectCommand ({
    command,
    isLast,
    earlierNodeOptions,
    depth,
    ignoresScripts,
  }) {
    const { assignments, words } = ShellScript.separateProgram(command.words)
    const launch = words.length === 0
      ? null
      : JestLaunch.fromWords(words)

    if (launch !== null) {
      return {
        runsJest: true,
        blocker: launch.findBlocker({
          nodeOptionsAssignments: [
            ...earlierNodeOptions,
            ...assignments.filter(it => it.startsWith('NODE_OPTIONS=')),
          ],
          endsInComment: command.endsInComment,
          isLast,
        }),
      }
    }

    const indirection = words.length > 0 && depth < MAX_DEPTH
      ? this.inspectIndirection({
        words,
        depth,
        ignoresScripts,
      })
      : NO_JEST
    const mentionsJest = command.words.some(it => JEST_MENTION_PATTERN.test(it))

    if (!indirection.runsJest && mentionsJest) {
      return UNREADABLE_JEST
    }

    return indirection
  }

  /**
   * Follow a shell file or another npm script, which the flags npm appends cannot pass through.
   *
   * @param {{
   *   words: Array<string>
   *   depth: number
   *   ignoresScripts: boolean
   * }} params - Parameters.
   * @returns {{ runsJest: boolean, blocker: string | null }} Result.
   */
  inspectIndirection ({
    words,
    depth,
    ignoresScripts,
  }) {
    const reached = this.listIndirectTargets({
      words,
      ignoresScripts,
    })
      .find(target => target.blocker || this.constructor.reachesJest({
        ...target,
        depth,
      }))

    if (!reached) {
      return NO_JEST
    }

    return {
      runsJest: true,
      blocker: reached.blocker
        ?? `npm test reaches jest through ${reached.through}, where the flags run-heavy.mjs adds cannot follow`,
    }
  }

  /**
   * Check whether an indirect target starts jest.
   *
   * @param {{
   *   text: string | undefined | null
   *   owner: PackageTestScript
   *   depth: number
   *   ignoresScripts: boolean
   * }} params - Parameters.
   * @returns {boolean} true when it does.
   */
  static reachesJest ({
    text,
    owner,
    depth,
    ignoresScripts,
  }) {
    if (typeof text !== 'string') {
      return false
    }

    return owner.inspectText({
      text,
      depth: depth + 1,
      ignoresScripts,
    })
      .runsJest
  }

  /**
   * List what a command runs indirectly: a shell file, or the npm scripts of this package or of its workspaces.
   *
   * @param {{
   *   words: Array<string>
   *   ignoresScripts: boolean
   * }} params - Parameters, with whether an outer npm passed down `--ignore-scripts`.
   * @returns {Array<{
   *   through?: string
   *   text?: string | null
   *   owner?: PackageTestScript
   *   ignoresScripts?: boolean
   *   blocker?: string
   * }>} Targets, where one holding a blocker stands for what cannot be read.
   */
  listIndirectTargets ({
    words,
    ignoresScripts,
  }) {
    const shellFile = this.constructor.findShellFile(words)

    if (shellFile) {
      return [
        {
          through: shellFile,
          text: this.readFile(join(this.directory, shellFile.replace(/^\.\//u, ''))),
          owner: this,
          ignoresScripts,
        },
      ]
    }

    const npmRun = NpmRunArguments.create({ words })
      .parse({ inheritedIgnoreScripts: ignoresScripts })

    if (npmRun === null) {
      return []
    }

    const { scriptName } = npmRun
    const { packages, unreadablePattern } = this.selectPackages(npmRun)
    const targets = packages.flatMap(({ owner, directory }) => {
      const scripts = {
        ...BUILT_IN_SCRIPTS,
        ...owner.scripts,
      }

      return this.constructor.listRunScriptNames({
        scripts,
        scriptName,
        ignoresScripts: npmRun.ignoresScripts,
      })
        .map(name => ({
          through: directory === null
            ? `npm run ${name}`
            : `npm run ${name} in the workspace ${directory}`,
          text: scripts[name],
          owner,
          ignoresScripts: npmRun.ignoresScripts,
        }))
    })

    return unreadablePattern === null
      ? targets
      : [{ blocker: this.constructor.describeUnreadablePattern(unreadablePattern) }, ...targets]
  }

  /**
   * Inspect the test script that a command `run-heavy.mjs` starts runs, in each package it selects.
   *
   * @param {Array<string>} words - Command words, program first.
   * @returns {{ runsJest: boolean, blocker: string | null }} Result.
   */
  inspectInvocation (words) {
    const npmRun = NpmRunArguments.create({ words })
      .parse()

    if (npmRun?.scriptName !== 'test') {
      return NO_JEST
    }

    const result = this.inspectSelection(npmRun)

    return result.runsJest && result.blocker === null && npmRun.nodeOptions !== null
      ? {
        runsJest: true,
        blocker: 'the command passes --node-options, which replaces NODE_OPTIONS and drops the heap cap run-heavy.mjs adds',
      }
      : result
  }

  /**
   * Inspect the test script of each package an `npm test` selects.
   *
   * @param {{
   *   workspaceNames: Array<string>
   *   allWorkspaces: boolean
   *   includesRoot: boolean
   *   ignoresScripts: boolean
   *   prefix: string | null
   * }} npmRun - The run.
   * @returns {{ runsJest: boolean, blocker: string | null }} Result.
   */
  inspectSelection (npmRun) {
    const { packages, unreadablePattern } = this.selectPackages(npmRun)

    if (unreadablePattern !== null) {
      return {
        runsJest: true,
        blocker: this.constructor.describeUnreadablePattern(unreadablePattern),
      }
    }

    const findings = packages.map(({ owner, directory }) => ({
      ...owner.inspect({ ignoresScripts: npmRun.ignoresScripts }),
      place: directory === null
        ? ''
        : `in the workspace ${directory}, `,
      hasTest: Boolean(owner.scripts.test),
    }))
    const blocked = findings.find(it => it.blocker !== null)
    const otherRunner = findings.find(it => it.hasTest && !it.runsJest)

    if (blocked) {
      return {
        runsJest: true,
        blocker: `${blocked.place}${blocked.blocker}`,
      }
    }

    if (!findings.some(it => it.runsJest)) {
      return NO_JEST
    }

    return {
      runsJest: true,
      blocker: otherRunner
        ? `${otherRunner.place}the test script runs no jest, yet the jest flags npm passes to every selected package would reach it`
        : null,
    }
  }

  /**
   * List the scripts npm runs for one script name: the script with its pre and post scripts.
   *
   * @param {{
   *   scripts: Record<string, string>
   *   scriptName: string
   *   ignoresScripts: boolean
   * }} params - Parameters.
   * @returns {Array<string>} Script names, none when the script is missing.
   */
  static listRunScriptNames ({
    scripts,
    scriptName,
    ignoresScripts,
  }) {
    if (!Object.hasOwn(scripts, scriptName)) {
      return []
    }

    return ignoresScripts
      ? [scriptName]
      : [`pre${scriptName}`, scriptName, `post${scriptName}`]
  }

  /**
   * Select the packages an npm run reaches: this one, the root, or workspaces of the root.
   *
   * @param {{
   *   workspaceNames: Array<string>
   *   allWorkspaces: boolean
   *   includesRoot: boolean
   *   prefix: string | null
   * }} npmRun - The run.
   * @returns {{
   *   packages: Array<{ owner: PackageTestScript, directory: string | null }>
   *   unreadablePattern: string | null
   * }} Packages, with directory null for one run in place.
   */
  selectPackages (npmRun) {
    if (npmRun.prefix !== null) {
      return this.createPackageAt(npmRun.prefix)
        .selectPackages({
          ...npmRun,
          prefix: null,
        })
    }

    const selectsWorkspaces = npmRun.workspaceNames.length > 0
      || (npmRun.allWorkspaces && this.root === this)
    const placedPackages = [...new Set([
      ...(npmRun.includesRoot
        ? [this.root]
        : []),
      ...(selectsWorkspaces
        ? []
        : [this]),
    ])]
      .map(it => it.atOwnDirectory())
    const reader = PackageWorkspaces.create({
      workspaces: this.root.workspaces,
      rootPath: this.root.rootPath,
      readFile: this.readFile,
      listDirectory: this.listDirectory,
    })
    const workspacePackages = selectsWorkspaces
      ? reader.select({
        ...npmRun,
        relativeFrom: this.workingDirectory,
      })
      : []

    return {
      packages: [
        ...placedPackages.map(owner => ({
          owner,
          directory: null,
        })),
        ...workspacePackages.map(({ directory, scripts }) => ({
          owner: this.constructor.create({
            scripts,
            workspaces: this.root.workspaces,
            readFile: this.readFile,
            listDirectory: this.listDirectory,
            rootPath: this.root.rootPath,
            directory,
            root: this.root,
          }),
          directory,
        })),
      ],
      unreadablePattern: selectsWorkspaces
        ? reader.findUnreadablePattern()
        : null,
    }
  }

  /**
   * Read this package as its scripts run it, from its own directory.
   *
   * @returns {PackageTestScript} This package, or a copy started in its own directory.
   */
  atOwnDirectory () {
    if (this.workingDirectory === this.directory) {
      return this
    }

    return this.constructor.create({
      scripts: this.scripts,
      workspaces: this.workspaces,
      readFile: this.readFile,
      listDirectory: this.listDirectory,
      rootPath: this.rootPath,
      directory: this.directory,
      root: this.root === this
        ? null
        : this.root,
    })
  }

  /**
   * Read a workspace of this root as the package npm runs in.
   *
   * @param {{
   *   directory: string
   *   workingDirectory?: string
   * }} params - Workspace directory, and the directory npm starts in, both relative to the root.
   * @returns {PackageTestScript} Workspace package.
   */
  createMember ({
    directory,
    workingDirectory = directory,
  }) {
    const manifest = this.constructor.parseManifest(this.readFile(join(directory, 'package.json')))

    return this.constructor.create({
      scripts: manifest.scripts ?? {},
      workspaces: this.workspaces,
      readFile: this.readFile,
      listDirectory: this.listDirectory,
      rootPath: this.rootPath,
      directory,
      workingDirectory,
      root: this,
    })
  }

  /**
   * Read the package `--prefix` names as a root of its own, as npm does.
   *
   * @param {string} prefix - Prefix as the command gives it.
   * @returns {PackageTestScript} Package.
   */
  createPackageAt (prefix) {
    const directory = isAbsolute(prefix)
      ? prefix
      : join(this.directory, prefix)
    const readFile = filePath => this.readFile(join(directory, filePath))
    const manifest = this.constructor.parseManifest(readFile('package.json'))
    const rootPath = posix.resolve(this.root.rootPath, directory)
    const workingPath = posix.relative(rootPath, posix.join(this.root.rootPath, this.workingDirectory))

    return this.constructor.create({
      scripts: manifest.scripts ?? {},
      workspaces: manifest.workspaces ?? [],
      readFile,
      listDirectory: (directoryPath, options) => this.listDirectory(join(directory, directoryPath), options),
      rootPath,
      workingDirectory: this.constructor.resolveWorkingDirectory(workingPath),
    })
  }

  /**
   * Resolve where npm matches `--workspace` paths from: the working directory, or the prefix when it lies outside.
   *
   * @param {string} workingPath - Working directory, relative to the prefix.
   * @returns {string} Directory, relative to the prefix.
   */
  static resolveWorkingDirectory (workingPath) {
    return workingPath === '' || workingPath.startsWith('..')
      ? '.'
      : workingPath
  }

  /**
   * Parse a `package.json` that may be missing or malformed.
   *
   * @param {string | null} text - File content.
   * @returns {{ scripts?: Record<string, string>, workspaces?: Array<string> | { packages?: Array<string> } }} Manifest, empty when unreadable.
   */
  static parseManifest (text) {
    try {
      return JSON.parse((text ?? '{}').replace(/^\uFEFF/u, '')) ?? {}
    } catch {
      return {}
    }
  }

  /**
   * Describe a workspace pattern that keeps the selected scripts from being read.
   *
   * @param {string} pattern - Pattern.
   * @returns {string} Blocker.
   */
  static describeUnreadablePattern (pattern) {
    return `the workspaces field holds ${pattern}, which run-heavy.mjs cannot expand, so it cannot tell which scripts npm runs`
  }

  /**
   * Find the shell file a command runs.
   *
   * @param {Array<string>} words - Command words, program first.
   * @returns {string | null} The file as the command names it, or null.
   */
  static findShellFile (words) {
    if (SHELL_PROGRAMS.includes(basename(words[0]))) {
      return words.slice(1)
        .find(it => !it.startsWith('-'))
        ?? null
    }

    if (words[0].startsWith('./') || words[0].endsWith('.sh')) {
      return words[0]
    }

    return null
  }
}
