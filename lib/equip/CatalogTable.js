import fs from 'node:fs'

import STACK_FORMAT from './constants/STACK_FORMAT.js'

/**
 * The origin table of `docs/stack/README.md`, whose first column is `Origin`.
 */
export default class CatalogTable {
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
   * @template {X extends typeof CatalogTable ? X : never} T, X
   * @param {{
   *   filePath: string
   * }} params - Parameters for the factory method.
   * @returns {InstanceType<T>} Instance of this class.
   * @this {T}
   * @public
   */
  static create ({
    filePath,
  }) {
    const text = this.readText({ filePath })

    return new this({
      text,
    })
  }

  /**
   * get: Node file system module.
   *
   * @returns {typeof fs} Node file system module.
   */
  static get fs () {
    return fs
  }

  /**
   * get: Pattern of an inline mark, capturing the text of a code span or the character a backslash escapes.
   *
   * @returns {RegExp} Pattern of an inline mark.
   */
  static get inlineMarkPattern () {
    return /`([^`]*)`|`|\*\*|\\([!-/:-@[-`{-~])/ug
  }

  /**
   * Read a file, which may be absent.
   *
   * @param {{
   *   filePath: string
   * }} params - Parameters.
   * @returns {string} Content, empty when the file is absent.
   * @throws {Error} When the path is a directory.
   */
  static readText ({
    filePath,
  }) {
    if (!this.fs.existsSync(filePath)) {
      return ''
    }

    if (this.fs.statSync(filePath)
      .isDirectory()) {
      throw new Error(`${filePath} is a directory, and a file is expected there`)
    }

    return this.fs.readFileSync(
      filePath,
      'utf8'
    )
  }

  /**
   * Clean the text of a cell, dropping the marks of code and bold and unescaping Markdown outside code.
   *
   * @param {{
   *   text: string
   * }} params - Parameters.
   * @returns {string} Text of the cell.
   */
  static cleanCellText ({
    text,
  }) {
    return text.replaceAll(
      '\\|',
      '|'
    )
      .replaceAll(
        this.inlineMarkPattern,
        (mark, codeText, escapedCharacter) => codeText
          ?? escapedCharacter
          ?? ''
      )
      .trim()
  }

  /**
   * Split a table line into cells, dropping the marks of code and bold.
   *
   * @param {{
   *   line: string
   * }} params - Parameters.
   * @returns {Array<string>} Cell texts.
   */
  static splitCells ({
    line,
  }) {
    return line.trim()
      .replace(
        /^\||(?<!\\)\|$/ug,
        ''
      )
      .split(/(?<!\\)\|/u)
      .map(it => this.cleanCellText({ text: it }))
  }

  /**
   * Infer the role a cell names, when it names exactly one.
   *
   * @param {{
   *   text: string
   * }} params - Parameters.
   * @returns {string | null} Role, or null when the text names none or several.
   * @public
   */
  static inferRole ({
    text,
  }) {
    const matchedRoles = text.toLowerCase()
      .match(/\b(?:backend|frontend|fullstack)\b/ug)
      ?? []
    const [role = null, ...otherRoles] = new Set(matchedRoles)

    if (otherRoles.length > 0) {
      return null
    }

    return role
  }

  /**
   * Tell whether a line is the heading of the origin table.
   *
   * @param {{
   *   line: string
   * }} params - Parameters.
   * @returns {boolean} Whether the line starts a table whose first column is `Origin`.
   */
  static isHeadingLine ({
    line,
  }) {
    const [firstCell = ''] = this.splitCells({ line })

    return line.trim()
      .startsWith('|')
      && firstCell.toLowerCase() === 'origin'
  }

  /**
   * Tell whether a line separates the heading from the rows.
   *
   * @param {{
   *   line: string
   * }} params - Parameters.
   * @returns {boolean} Whether the line is a separator.
   */
  static isSeparatorLine ({
    line,
  }) {
    return /^[\s|:-]+$/u.test(line)
      && line.includes('-')
  }

  /**
   * get: Constructor of this instance.
   *
   * @returns {typeof CatalogTable} Constructor of this instance.
   */
  get Ctor () {
    return /** @type {typeof CatalogTable} */ (this.constructor)
  }

  /**
   * Collect the rows of the origin table.
   *
   * @returns {Array<{
   *   name: string
   *   cells: Record<string, string>
   * }>} Rows that name an origin, the first row of a name winning.
   * @public
   */
  collectRows () {
    const lines = this.text.split(/\r?\n/u)
    const headingIndex = lines.findIndex(it => this.Ctor.isHeadingLine({ line: it }))

    if (headingIndex === -1) {
      return []
    }

    const [headingLine, separatorLine = '', ...followingLines] = lines.slice(headingIndex)

    if (!this.Ctor.isSeparatorLine({ line: separatorLine })) {
      return []
    }

    const headings = this.Ctor.splitCells({ line: headingLine })
    const endIndex = followingLines.findIndex(it => !it.trim()
      .startsWith('|'))
    const rowLines = endIndex === -1
      ? followingLines
      : followingLines.slice(0, endIndex)

    return rowLines
      .map(it => this.buildRow({ headings, line: it }))
      .filter(it => STACK_FORMAT.NAME_PATTERN.test(it.name))
      .filter((it, index, array) => array.findIndex(row => row.name === it.name) === index)
  }

  /**
   * Build a row from its line.
   *
   * @param {{
   *   headings: Array<string>
   *   line: string
   * }} params - Parameters.
   * @returns {{
   *   name: string
   *   cells: Record<string, string>
   * }} Row with the cells by column heading.
   */
  buildRow ({
    headings,
    line,
  }) {
    const cellTexts = this.Ctor.splitCells({ line })
    const [name = ''] = cellTexts
    const cells = Object.fromEntries(
      cellTexts.slice(0, headings.length)
        .map((it, index) => [headings[index], it])
    )

    return {
      name,
      cells,
    }
  }
}
