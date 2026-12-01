import {
  basename,
} from 'node:path'

const ASSIGNMENT_PATTERN = /^[A-Za-z_]\w*=/u
const INHERITED_NODE_OPTIONS_PATTERN = /\$\{?NODE_OPTIONS\b/u
const JEST_MENTION_PATTERN = /\bjest\b/u
const WORD_PART = String.raw `[^\s'"\\;|&]|\\.|'[^']*'|"(?:[^"\\]|\\.)*"|&(?!&)`
const SHELL_TOKEN_PATTERN = new RegExp(String.raw `(?<separator>&&|\|\||[;|\n])|(?<comment>#[^\n]*)|(?<word>(?!#)(?:${WORD_PART})+)|[ \t\r]+`, 'gu')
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
const JEST_PROGRAMS = [
  'jest',
  'jest.js',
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
const RUN_SUBCOMMANDS = [
  'run',
  'run-script',
]
const MAX_DEPTH = 3
const NO_JEST = {
  runsJest: false,
  mentionsJest: false,
  blocker: null,
}

export default class PackageTestScript {
  /**
   * Constructor.
   *
   * @param {{
   *   scripts: Record<string, string>
   *   readFile: (filePath: string) => string | null
   * }} params - Parameters.
   */
  constructor ({
    scripts,
    readFile,
  }) {
    this.scripts = scripts
    this.readFile = readFile
  }

  /**
   * Factory method.
   *
   * @param {{
   *   scripts: Record<string, string>
   *   readFile: (filePath: string) => string | null
   * }} params - Parameters.
   * @returns {PackageTestScript} Instance of this class.
   */
  static create ({
    scripts,
    readFile,
  }) {
    return new this({
      scripts,
      readFile,
    })
  }

  /**
   * Tell whether the test script runs jest, and what keeps the added limits from reaching it.
   * A script that names jest in a way this class cannot follow counts as blocked.
   *
   * @returns {{ runsJest: boolean, blocker: string | null }} Result.
   */
  inspect () {
    const {
      runsJest,
      mentionsJest,
      blocker,
    } = this.inspectText({
      text: this.scripts.test ?? '',
      depth: 0,
    })

    if (!runsJest && mentionsJest) {
      return {
        runsJest: true,
        blocker: 'the test script names jest, but run-heavy.mjs cannot tell how it starts jest',
      }
    }

    return {
      runsJest,
      blocker,
    }
  }

  /**
   * Inspect a script or a shell file, one command at a time.
   *
   * @param {{
   *   text: string
   *   depth: number
   * }} params - Parameters.
   * @returns {{ runsJest: boolean, mentionsJest: boolean, blocker: string | null }} Result.
   */
  inspectText ({
    text,
    depth,
  }) {
    const commands = this.constructor.splitCommands(text)
    const findings = commands.map((command, index) => this.inspectCommand({
      command,
      isLast: index === commands.length - 1,
      isNodeOptionsReplaced: this.constructor.replacesNodeOptionsBefore(commands.slice(0, index)),
      depth,
    }))
    const mentionsJest = findings.some(it => it.mentionsJest)

    return findings.find(it => it.blocker !== null)
      ?? findings.find(it => it.runsJest)
      ?? {
        ...NO_JEST,
        mentionsJest,
      }
  }

  /**
   * Split a script into commands of words, honoring quotes and dropping comments.
   *
   * @param {string} text - Script text.
   * @returns {Array<{ words: Array<string>, endsInComment: boolean }>} Commands.
   */
  static splitCommands (text) {
    const tokens = [...text.matchAll(SHELL_TOKEN_PATTERN)]
      .map(({ groups }) => groups)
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
   * Check whether earlier commands left NODE_OPTIONS without the inherited value.
   *
   * @param {Array<{ words: Array<string> }>} commands - Commands before the one inspected.
   * @returns {boolean} true when the last such assignment drops it.
   */
  static replacesNodeOptionsBefore (commands) {
    const lastAssignment = commands
      .filter(it => it.words[0] === 'export' || it.words.every(word => ASSIGNMENT_PATTERN.test(word)))
      .flatMap(it => it.words)
      .filter(it => it.startsWith('NODE_OPTIONS='))
      .at(-1)

    if (!lastAssignment) {
      return false
    }

    return !INHERITED_NODE_OPTIONS_PATTERN.test(lastAssignment)
  }

  /**
   * Split a command into the assignments it carries and the words from its real program on.
   *
   * @param {Array<string>} words - Command words.
   * @returns {{ assignments: Array<string>, words: Array<string> }} Parts.
   */
  static separateProgram (words) {
    const isEnvironmentCommand = ENVIRONMENT_PREFIXES.includes(basename(words[0] ?? ''))
    const programIndex = words.findIndex(word => !ASSIGNMENT_PATTERN.test(word)
      && !PASS_THROUGH_PREFIXES.includes(word)
      && !ENVIRONMENT_PREFIXES.includes(basename(word))
      && !(isEnvironmentCommand && word.startsWith('-')))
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
    const program = basename(words[0])

    if (JEST_PROGRAMS.includes(program)) {
      return {
        jestArgs: words.slice(1),
        nodeFlags: [],
      }
    }

    if (program === 'npx' && words[1] === 'jest') {
      return {
        jestArgs: words.slice(2),
        nodeFlags: [],
      }
    }

    if (program !== 'node') {
      return null
    }

    const scriptIndex = words.findIndex((it, index) => index > 0 && !it.startsWith('-'))

    if (scriptIndex === -1 || !JEST_PROGRAMS.includes(basename(words[scriptIndex]))) {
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
   *   isNodeOptionsReplaced: boolean
   *   depth: number
   * }} params - Parameters.
   * @returns {{ runsJest: boolean, mentionsJest: boolean, blocker: string | null }} Result.
   */
  inspectCommand ({
    command,
    isLast,
    isNodeOptionsReplaced,
    depth,
  }) {
    const { assignments, words } = this.constructor.separateProgram(command.words)
    const mentionsJest = command.words.some(it => JEST_MENTION_PATTERN.test(it))

    if (words.length === 0) {
      return NO_JEST
    }

    const launch = this.constructor.findJestLaunch(words)

    if (launch !== null) {
      return {
        runsJest: true,
        mentionsJest: true,
        blocker: this.constructor.findJestBlocker({
          ...launch,
          assignments,
          endsInComment: command.endsInComment,
          isLast,
          isNodeOptionsReplaced,
        }),
      }
    }

    const indirection = depth < MAX_DEPTH
      ? this.inspectIndirection({
        words,
        depth,
      })
      : NO_JEST

    return {
      ...indirection,
      mentionsJest: mentionsJest || indirection.mentionsJest,
    }
  }

  /**
   * Name the first thing that keeps the added flags or heap cap from a jest command.
   *
   * @param {{
   *   jestArgs: Array<string>
   *   nodeFlags: Array<string>
   *   assignments: Array<string>
   *   endsInComment: boolean
   *   isLast: boolean
   *   isNodeOptionsReplaced: boolean
   * }} params - Parameters.
   * @returns {string | null} The blocker, or null.
   */
  static findJestBlocker ({
    jestArgs,
    nodeFlags,
    assignments,
    endsInComment,
    isLast,
    isNodeOptionsReplaced,
  }) {
    const ownFlag = jestArgs.map(it => it.split('=')[0])
      .find(it => OWN_LIMIT_FLAGS.includes(it))
    const ownHeapFlag = nodeFlags.find(it => it.startsWith('--max-old-space-size'))
    const nodeOptionsAssignment = assignments.findLast(it => it.startsWith('NODE_OPTIONS=')) ?? null
    const replacesNodeOptions = nodeOptionsAssignment === null
      ? isNodeOptionsReplaced
      : !INHERITED_NODE_OPTIONS_PATTERN.test(nodeOptionsAssignment)

    if (ownFlag) {
      return `the test script passes ${ownFlag} to jest itself, which overrides the flags run-heavy.mjs adds`
    }

    if (ownHeapFlag) {
      return 'the test script passes --max-old-space-size to node itself, which overrides the heap cap run-heavy.mjs adds'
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
   * @returns {{ runsJest: boolean, mentionsJest: boolean, blocker: string | null }} Result.
   */
  inspectIndirection ({
    words,
    depth,
  }) {
    const shellFile = this.constructor.findShellFile(words)
    const scriptName = this.constructor.findNpmScriptName(words)
    const through = shellFile ?? (scriptName && `npm run ${scriptName}`)
    const text = shellFile
      ? this.readFile(shellFile.replace(/^\.\//u, ''))
      : this.scripts[scriptName]

    if (!through || typeof text !== 'string') {
      return NO_JEST
    }

    const inside = this.inspectText({
      text,
      depth: depth + 1,
    })

    if (!inside.runsJest) {
      return {
        ...NO_JEST,
        mentionsJest: inside.mentionsJest,
      }
    }

    return {
      runsJest: true,
      mentionsJest: true,
      blocker: `npm test reaches jest through ${through}, where the flags run-heavy.mjs adds cannot follow`,
    }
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

  /**
   * Find the npm script a command runs with `npm run`.
   *
   * @param {Array<string>} words - Command words, program first.
   * @returns {string | null} The script name, or null.
   */
  static findNpmScriptName (words) {
    if (basename(words[0]) !== 'npm' || !RUN_SUBCOMMANDS.includes(words[1])) {
      return null
    }

    return words.slice(2)
      .find(it => !it.startsWith('-'))
      ?? null
  }
}
