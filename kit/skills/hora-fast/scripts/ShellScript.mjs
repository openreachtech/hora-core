import {
  basename,
} from 'node:path'

const SHELL_PROGRAMS = [
  'sh',
  'bash',
  'zsh',
]
const ASSIGNMENT_PATTERN = /^[A-Za-z_]\w*=/u
const WORD_PART = String.raw `[^\s'"\\;|&]|\\.|'[^']*'|"(?:[^"\\]|\\.)*"|(?<=[<>])&`
const SHELL_TOKEN_PATTERN = new RegExp(String.raw `(?<separator>&&|\|\||[;|&\n])|(?<comment>#[^\n]*)|(?<word>(?!#)(?:${WORD_PART})+)|[ \t\r]+`, 'gu')
const LITERAL_DOLLAR = '\\$'
const QUOTED_PART_PATTERN = /'([^']*)'|"((?:[^"\\]|\\.)*)"|\\(.)/gu
const PASS_THROUGH_PREFIXES = [
  'exec',
  'command',
]
const ENVIRONMENT_PREFIXES = [
  'env',
  'cross-env',
]

/**
 * @typedef {{
 *   assignments: Array<string>
 *   pending: Array<string>
 *   exportedNames: Array<string>
 *   exportsAll: boolean
 * }} ExportState
 */

export default class ShellScript {
  /**
   * Constructor.
   *
   * @param {{
   *   text: string
   * }} params - Parameters.
   */
  constructor ({
    text,
  }) {
    this.text = text
  }

  /**
   * Factory method.
   *
   * @param {{
   *   text: string
   * }} params - Parameters.
   * @returns {ShellScript} Instance of this class.
   */
  static create ({
    text,
  }) {
    return new this({
      text,
    })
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
   * @returns {boolean} true when the script ends in a separator.
   */
  endsWithSeparator () {
    const lastToken = this.constructor.tokenize(this.text)
      .filter(it => !it.comment)
      .at(-1)

    return Boolean(lastToken?.separator)
  }

  /**
   * Split the script into commands of words, honoring quotes and dropping comments.
   *
   * @returns {Array<{ words: Array<string>, endsInComment: boolean }>} Commands.
   */
  listCommands () {
    const tokens = this.constructor.tokenize(this.text)
    const commandIndexes = tokens.map((token, index) => tokens.slice(0, index + 1)
      .filter(it => it.separator)
      .length)
    const commandCount = commandIndexes.at(-1) ?? 0

    return Array.from({ length: commandCount + 1 }, (_, commandIndex) => tokens.filter((token, index) => commandIndexes[index] === commandIndex))
      .map(commandTokens => ({
        words: commandTokens.filter(it => it.word)
          .map(it => this.constructor.unquote(it.word)),
        endsInComment: commandTokens.some(it => it.comment),
      }))
      .filter(it => it.words.length > 0)
  }

  /**
   * Remove the quotes and escapes of a shell word, keeping a `$` the shell leaves unexpanded as `\$`.
   *
   * @param {string} word - Word as written.
   * @returns {string} Word as the program receives it, but for that `$`.
   */
  static unquote (word) {
    const markLiteralDollar = text => text.replaceAll('$', LITERAL_DOLLAR)

    return word.replace(QUOTED_PART_PATTERN, (match, single, double, escaped) => {
      const literal = single
        ?? double?.replace(/\\(.)/gu, (backslashed, character) => markLiteralDollar(character))

      return single === literal
        ? markLiteralDollar(literal ?? escaped)
        : literal
    })
  }

  /**
   * Collect the variable assignments that earlier commands left in the environment of later programs.
   *
   * @param {{
   *   commands: Array<{ words: Array<string> }>
   *   exportedNames: Array<string>
   * }} params - Commands before the one inspected, and the variables already exported.
   * @returns {Array<string>} Assignments, oldest first, without those to a variable never exported.
   */
  static collectAssignments ({
    commands,
    exportedNames,
  }) {
    return commands.reduce((collected, { words }) => this.addAssignments({
      collected,
      words,
    }), {
      assignments: [],
      pending: [],
      exportedNames,
      exportsAll: false,
    })
      .assignments
  }

  /**
   * Add the assignments of one command that reach later programs, holding back those to a variable not yet exported.
   *
   * @param {{
   *   collected: ExportState
   *   words: Array<string>
   * }} params - Parameters.
   * @returns {ExportState} Collected so far.
   */
  static addAssignments ({
    collected,
    words,
  }) {
    const nameOf = word => word.split('=')[0]

    if (words[0] === 'set') {
      return {
        ...collected,
        exportsAll: this.readAllExport({
          words,
          exportsAll: collected.exportsAll,
        }),
      }
    }

    if (words[0] === 'export' && words[1] === '-n') {
      const names = words.slice(2)
        .map(it => nameOf(it))
      const isNamed = word => names.includes(nameOf(word))

      return {
        ...collected,
        assignments: [
          ...collected.assignments.filter(it => !isNamed(it)),
          ...names.filter(it => collected.exportedNames.includes(it))
            .map(it => `${it}=`),
        ],
        pending: [
          ...collected.pending,
          ...collected.assignments.filter(it => isNamed(it)),
          ...words.slice(2)
            .filter(it => ASSIGNMENT_PATTERN.test(it)),
        ],
        exportedNames: collected.exportedNames.filter(it => !names.includes(it)),
      }
    }

    if (words[0] === 'export') {
      const names = words.slice(1)
        .map(it => nameOf(it))

      return {
        ...collected,
        assignments: [
          ...collected.assignments,
          ...collected.pending.filter(it => names.includes(nameOf(it))),
          ...words.filter(it => ASSIGNMENT_PATTERN.test(it)),
        ],
        pending: collected.pending.filter(it => !names.includes(nameOf(it))),
        exportedNames: [...collected.exportedNames, ...names],
      }
    }

    const assigned = words.every(it => ASSIGNMENT_PATTERN.test(it))
      ? words
      : []
    const isExported = word => collected.exportsAll || collected.exportedNames.includes(nameOf(word))

    return {
      ...collected,
      assignments: [...collected.assignments, ...assigned.filter(it => isExported(it))],
      pending: [...collected.pending, ...assigned.filter(it => !isExported(it))],
      exportedNames: collected.exportsAll
        ? [
          ...collected.exportedNames,
          ...assigned.map(it => nameOf(it)),
        ]
        : collected.exportedNames,
    }
  }

  /**
   * Read whether a `set` command turns the shell's allexport option on or off.
   *
   * @param {{
   *   words: Array<string>
   *   exportsAll: boolean
   * }} params - Parameters, with the option before the command.
   * @returns {boolean} The option after it.
   */
  static readAllExport ({
    words,
    exportsAll,
  }) {
    const flags = words.slice(1)
      .map((it, index, all) => (all[index + 1] === 'allexport'
        ? `${it[0]}a`
        : it))
    const lastFlag = flags.findLast(it => /^[-+]\w*a/u.test(it)) ?? null

    return lastFlag === null
      ? exportsAll
      : lastFlag.startsWith('-')
  }

  /**
   * Read variable assignments as the environment they set.
   *
   * @param {Array<string>} assignments - Assignments, oldest first.
   * @returns {Record<string, string>} Values by name, the last assignment winning.
   */
  static toEnvironment (assignments) {
    return Object.fromEntries(assignments.map(it => [
      it.slice(0, it.indexOf('=')),
      it.slice(it.indexOf('=') + 1),
    ]))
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
