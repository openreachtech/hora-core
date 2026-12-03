import {
  basename,
} from 'node:path'

const ASSIGNMENT_PATTERN = /^[A-Za-z_]\w*=/u
const WORD_PART = String.raw `[^\s'"\\;|&]|\\.|'[^']*'|"(?:[^"\\]|\\.)*"|(?<=[<>])&`
const SHELL_TOKEN_PATTERN = new RegExp(String.raw `(?<separator>&&|\|\||[;|&\n])|(?<comment>#[^\n]*)|(?<word>(?!#)(?:${WORD_PART})+)|[ \t\r]+`, 'gu')
const QUOTED_PART_PATTERN = /'([^']*)'|"((?:[^"\\]|\\.)*)"|\\(.)/gu
const PASS_THROUGH_PREFIXES = [
  'exec',
  'command',
]
const ENVIRONMENT_PREFIXES = [
  'env',
  'cross-env',
]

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
}
