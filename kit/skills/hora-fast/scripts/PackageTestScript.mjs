import {
  basename,
  join,
} from 'node:path'

import NpmRunArguments from './NpmRunArguments.mjs'
import PackageWorkspaces from './PackageWorkspaces.mjs'

const ASSIGNMENT_PATTERN = /^[A-Za-z_]\w*=/u
const INHERITED_NODE_OPTIONS_PATTERN = /\$\{?NODE_OPTIONS\b/u
const HEAP_FLAG_PATTERN = /--max[-_]old[-_]space[-_]size/u
const JEST_MENTION_PATTERN = /\bjest\b/u
const JEST_BINARY_PATTERN = /^(?:jest|(?:.*\/)?node_modules\/(?:\.bin\/jest|jest\/bin\/jest\.js))$/u
const WORD_PART = String.raw `[^\s'"\\;|&]|\\.|'[^']*'|"(?:[^"\\]|\\.)*"|(?<=[<>])&`
const SHELL_TOKEN_PATTERN = new RegExp(String.raw `(?<separator>&&|\|\||[;|&\n])|(?<comment>#[^\n]*)|(?<word>(?!#)(?:${WORD_PART})+)|[ \t\r]+`, 'gu')
const QUOTED_PART_PATTERN = /'([^']*)'|"((?:[^"\\]|\\.)*)"|\\(.)/gu
const OWN_LIMIT_FLAGS = [
  '--maxWorkers',
  '--max-workers',
  '-w',
  '--workerIdleMemoryLimit',
  '--worker-idle-memory-limit',
  '--runInBand',
  '--run-in-band',
  '-i',
]
const PASS_THROUGH_PREFIXES = [
  'exec',
  'command',
]
const ENVIRONMENT_PREFIXES = [
  'env',
  'cross-env',
]
const SHELL_PROGRAMS = [
  'sh',
  'bash',
  'zsh',
]
const MAX_DEPTH = 3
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
   *   listDirectory?: (directoryPath: string) => Array<string> | null
   *   directory?: string
   *   root?: PackageTestScript | null
   * }} params - Parameters.
   */
  constructor ({
    scripts,
    workspaces = [],
    readFile,
    listDirectory = () => null,
    directory = '.',
    root = null,
  }) {
    this.scripts = scripts
    this.workspaces = workspaces
    this.readFile = readFile
    this.listDirectory = listDirectory
    this.directory = directory
    this.root = root ?? this
  }

  /**
   * Factory method.
   *
   * @param {{
   *   scripts: Record<string, string>
   *   workspaces?: Array<string> | { packages?: Array<string> }
   *   readFile: (filePath: string) => string | null
   *   listDirectory?: (directoryPath: string) => Array<string> | null
   *   directory?: string
   *   root?: PackageTestScript | null
   * }} params - Parameters.
   * @returns {PackageTestScript} Instance of this class.
   */
  static create ({
    scripts,
    workspaces,
    readFile,
    listDirectory,
    directory,
    root,
  }) {
    return new this({
      scripts,
      workspaces,
      readFile,
      listDirectory,
      directory,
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
    })
    const isOpenEnded = result.runsJest
      && result.blocker === null
      && this.constructor.endsWithSeparator(text)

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
   * }} params - Parameters.
   * @returns {{ runsJest: boolean, blocker: string | null }} Result.
   */
  inspectText ({
    text,
    depth,
  }) {
    const commands = this.constructor.splitCommands(text)
    const findings = commands.map((command, index) => this.inspectCommand({
      command,
      isLast: index === commands.length - 1,
      earlierNodeOptions: this.constructor.collectNodeOptionsAssignments(commands.slice(0, index)),
      depth,
    }))

    return findings.find(it => it.blocker !== null)
      ?? findings.find(it => it.runsJest)
      ?? NO_JEST
  }

  /**
   * Split a script into tokens: separators, comments and words.
   *
   * @param {string} text - Script text.
   * @returns {Array<{ separator?: string, comment?: string, word?: string }>} Tokens, whitespace left out.
   */
  static tokenize (text) {
    return [...text.matchAll(SHELL_TOKEN_PATTERN)]
      .map(({ groups }) => groups)
      .filter(it => it.separator || it.comment || it.word)
  }

  /**
   * Check whether the last token outside comments is a command separator.
   *
   * @param {string} text - Script text.
   * @returns {boolean} true when the script ends in a separator.
   */
  static endsWithSeparator (text) {
    const lastToken = this.tokenize(text)
      .filter(it => !it.comment)
      .at(-1)

    return Boolean(lastToken?.separator)
  }

  /**
   * Split a script into commands of words, honoring quotes and dropping comments.
   *
   * @param {string} text - Script text.
   * @returns {Array<{ words: Array<string>, endsInComment: boolean }>} Commands.
   */
  static splitCommands (text) {
    const tokens = this.tokenize(text)
    const commandIndexes = tokens.map((token, index) => tokens.slice(0, index + 1)
      .filter(it => it.separator)
      .length)
    const commandCount = commandIndexes.at(-1) ?? 0

    return Array.from({ length: commandCount + 1 }, (_, commandIndex) => tokens.filter((token, index) => commandIndexes[index] === commandIndex))
      .map(commandTokens => ({
        words: commandTokens.filter(it => it.word)
          .map(it => this.unquote(it.word)),
        endsInComment: commandTokens.some(it => it.comment),
      }))
      .filter(it => it.words.length > 0)
  }

  /**
   * Remove the quotes and escapes of a shell word.
   *
   * @param {string} word - Word as written.
   * @returns {string} Word as the program receives it.
   */
  static unquote (word) {
    return word.replace(QUOTED_PART_PATTERN, (match, single, double, escaped) => single
      ?? double?.replace(/\\(.)/gu, '$1')
      ?? escaped)
  }

  /**
   * Collect the NODE_OPTIONS assignments that earlier commands left in the shell.
   *
   * @param {Array<{ words: Array<string> }>} commands - Commands before the one inspected.
   * @returns {Array<string>} Assignments, oldest first.
   */
  static collectNodeOptionsAssignments (commands) {
    return commands
      .filter(it => it.words[0] === 'export' || it.words.every(word => ASSIGNMENT_PATTERN.test(word)))
      .flatMap(it => it.words)
      .filter(it => it.startsWith('NODE_OPTIONS='))
  }

  /**
   * Split a command into the assignments it carries and the words from its real program on.
   *
   * @param {Array<string>} words - Command words.
   * @returns {{ assignments: Array<string>, words: Array<string> }} Parts.
   */
  static separateProgram (words) {
    const programIndex = words.findIndex(word => !ASSIGNMENT_PATTERN.test(word)
      && !PASS_THROUGH_PREFIXES.includes(word)
      && !ENVIRONMENT_PREFIXES.includes(basename(word)))
    const prefixEnd = programIndex === -1
      ? words.length
      : programIndex

    return {
      assignments: words.slice(0, prefixEnd)
        .filter(it => ASSIGNMENT_PATTERN.test(it)),
      words: words.slice(prefixEnd),
    }
  }

  /**
   * Find the jest arguments a command passes, when it starts jest in a form this class reads.
   *
   * @param {Array<string>} words - Command words, program first.
   * @returns {{ jestArgs: Array<string>, nodeFlags: Array<string> } | null} Arguments, or null.
   */
  static findJestLaunch (words) {
    if (JEST_BINARY_PATTERN.test(words[0])) {
      return {
        jestArgs: words.slice(1),
        nodeFlags: [],
      }
    }

    if (basename(words[0]) === 'npx' && words[1] === 'jest') {
      return {
        jestArgs: words.slice(2),
        nodeFlags: [],
      }
    }

    if (basename(words[0]) !== 'node') {
      return null
    }

    const scriptIndex = words.findIndex((it, index) => index > 0 && !it.startsWith('-'))

    if (scriptIndex === -1 || !JEST_BINARY_PATTERN.test(words[scriptIndex])) {
      return null
    }

    return {
      jestArgs: words.slice(scriptIndex + 1),
      nodeFlags: words.slice(1, scriptIndex),
    }
  }

  /**
   * Inspect one command: jest itself, a shell file, or another npm script.
   *
   * @param {{
   *   command: { words: Array<string>, endsInComment: boolean }
   *   isLast: boolean
   *   earlierNodeOptions: Array<string>
   *   depth: number
   * }} params - Parameters.
   * @returns {{ runsJest: boolean, blocker: string | null }} Result.
   */
  inspectCommand ({
    command,
    isLast,
    earlierNodeOptions,
    depth,
  }) {
    const { assignments, words } = this.constructor.separateProgram(command.words)
    const launch = words.length === 0
      ? null
      : this.constructor.findJestLaunch(words)

    if (launch !== null) {
      return {
        runsJest: true,
        blocker: this.constructor.findJestBlocker({
          ...launch,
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
      })
      : NO_JEST
    const mentionsJest = command.words.some(it => JEST_MENTION_PATTERN.test(it))

    if (!indirection.runsJest && mentionsJest) {
      return UNREADABLE_JEST
    }

    return indirection
  }

  /**
   * Name the first thing that keeps the added flags or heap cap from a jest command.
   *
   * @param {{
   *   jestArgs: Array<string>
   *   nodeFlags: Array<string>
   *   nodeOptionsAssignments: Array<string>
   *   endsInComment: boolean
   *   isLast: boolean
   * }} params - Parameters.
   * @returns {string | null} The blocker, or null.
   */
  static findJestBlocker ({
    jestArgs,
    nodeFlags,
    nodeOptionsAssignments,
    endsInComment,
    isLast,
  }) {
    const ownFlag = jestArgs.map(it => it.split('=')[0])
      .find(it => OWN_LIMIT_FLAGS.includes(it))
    const setsOwnHeap = [...nodeFlags, ...nodeOptionsAssignments]
      .some(it => HEAP_FLAG_PATTERN.test(it))
    const replacesNodeOptions = nodeOptionsAssignments
      .some(it => !INHERITED_NODE_OPTIONS_PATTERN.test(it))

    if (ownFlag) {
      return `the test script passes ${ownFlag} to jest itself, which overrides the flags run-heavy.mjs adds`
    }

    if (setsOwnHeap) {
      return 'the test script sets --max-old-space-size itself, which overrides the heap cap run-heavy.mjs adds'
    }

    if (replacesNodeOptions) {
      return 'the test script replaces NODE_OPTIONS for jest, which drops the heap cap run-heavy.mjs adds'
    }

    if (!isLast) {
      return 'jest is not the test script\'s last command, so the flags npm appends would reach another command'
    }

    if (jestArgs.includes('--')) {
      return 'the test script passes -- to jest, so jest would read the flags npm appends as test paths'
    }

    if (endsInComment) {
      return 'the test script ends in a comment, which swallows the flags npm appends'
    }

    return null
  }

  /**
   * Follow a shell file or another npm script, which the flags npm appends cannot pass through.
   *
   * @param {{
   *   words: Array<string>
   *   depth: number
   * }} params - Parameters.
   * @returns {{ runsJest: boolean, blocker: string | null }} Result.
   */
  inspectIndirection ({
    words,
    depth,
  }) {
    const reached = this.listIndirectTargets(words)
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
   * }} params - Parameters.
   * @returns {boolean} true when it does.
   */
  static reachesJest ({
    text,
    owner,
    depth,
  }) {
    if (typeof text !== 'string') {
      return false
    }

    return owner.inspectText({
      text,
      depth: depth + 1,
    })
      .runsJest
  }

  /**
   * List what a command runs indirectly: a shell file, or the npm scripts of this package or of its workspaces.
   *
   * @param {Array<string>} words - Command words, program first.
   * @returns {Array<{
   *   through?: string
   *   text?: string | null
   *   owner?: PackageTestScript
   *   blocker?: string
   * }>} Targets, where one holding a blocker stands for what cannot be read.
   */
  listIndirectTargets (words) {
    const shellFile = this.constructor.findShellFile(words)

    if (shellFile) {
      return [
        {
          through: shellFile,
          text: this.readFile(join(this.directory, shellFile.replace(/^\.\//u, ''))),
          owner: this,
        },
      ]
    }

    const npmRun = NpmRunArguments.create({ words })
      .parse()

    if (npmRun === null) {
      return []
    }

    const { scriptName } = npmRun
    const { packages, unreadablePattern } = this.selectPackages(npmRun)
    const targets = packages.flatMap(({ owner, directory }) => this.constructor.listRunScriptNames({
      scripts: owner.scripts,
      scriptName,
      ignoresScripts: npmRun.ignoresScripts,
    })
      .map(name => ({
        through: directory === null
          ? `npm run ${name}`
          : `npm run ${name} in the workspace ${directory}`,
        text: owner.scripts[name],
        owner,
      })))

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
      hasTest: Object.hasOwn(owner.scripts, 'test'),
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
   * }} npmRun - The run.
   * @returns {{
   *   packages: Array<{ owner: PackageTestScript, directory: string | null }>
   *   unreadablePattern: string | null
   * }} Packages, with directory null for one run in place.
   */
  selectPackages (npmRun) {
    const selectsWorkspaces = npmRun.workspaceNames.length > 0 || npmRun.allWorkspaces
    const placedPackages = [
      ...(npmRun.includesRoot
        ? [this.root]
        : []),
      ...(selectsWorkspaces
        ? []
        : [this]),
    ]
    const reader = PackageWorkspaces.create({
      workspaces: this.root.workspaces,
      readFile: this.readFile,
      listDirectory: this.listDirectory,
    })
    const workspacePackages = selectsWorkspaces
      ? reader.select({
        ...npmRun,
        relativeFrom: this.directory,
      })
      : []

    return {
      packages: [
        ...[...new Set(placedPackages)].map(owner => ({
          owner,
          directory: null,
        })),
        ...workspacePackages.map(({ directory, scripts }) => ({
          owner: this.constructor.create({
            scripts,
            workspaces: this.root.workspaces,
            readFile: this.readFile,
            listDirectory: this.listDirectory,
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
