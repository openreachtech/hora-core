import {
  basename,
} from 'node:path'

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
const RUN_SUBCOMMANDS = [
  'run',
  'run-script',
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
   * A command that names jest in a way this class cannot follow counts as blocked.
   *
   * @returns {{ runsJest: boolean, blocker: string | null }} Result.
   */
  inspect () {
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
      return NO_JEST
    }

    return {
      runsJest: true,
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
