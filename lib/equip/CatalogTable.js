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
    return new this({
      text: this.readText({ filePath }),
    })
  }

  /**
   * Read a file, which may be absent.
   *
   * @param {{
   *   filePath: string
   * }} params - Parameters.
   * @returns {string} Content, empty when the file is absent.
   */
  static readText ({
    filePath,
  }) {
    if (!fs.existsSync(filePath)) {
      return ''
    }

    return fs.readFileSync(filePath, 'utf8')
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
      .replace(/^\|/u, '')
      .replace(/(?<!\\)\|$/u, '')
      .split(/(?<!\\)\|/u)
      .map(it => it.replaceAll('\\|', '|')
        .replaceAll('`', '')
        .replaceAll('**', '')
        .trim())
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
    const roles = [
      ...new Set(
        text.toLowerCase()
          .match(/\b(?:backend|frontend|fullstack)\b/gu) ?? []
      ),
    ]

    return roles.length === 1
      ? roles[0]
      : null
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
    return line.trim()
      .startsWith('|')
      && this.splitCells({ line })
        .at(0)
        .toLowerCase() === 'origin'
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
   * Constructor of this instance.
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
    const headingIndex = lines.findIndex(line => this.Ctor.isHeadingLine({ line }))

    if (headingIndex === -1 || !this.Ctor.isSeparatorLine({ line: lines[headingIndex + 1] ?? '' })) {
      return []
    }

    const headings = this.Ctor.splitCells({ line: lines[headingIndex] })
    const followingLines = lines.slice(headingIndex + 2)
    const endIndex = followingLines.findIndex(it => !it.trim()
      .startsWith('|'))
    const rowLines = endIndex === -1
      ? followingLines
      : followingLines.slice(0, endIndex)

    return rowLines
      .map(line => this.buildRow({ headings, line }))
      .filter(it => STACK_FORMAT.NAME_PATTERN.test(it.name))
      .filter((it, index, rows) => rows.findIndex(other => other.name === it.name) === index)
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

    return {
      name: cellTexts[0],
      cells: Object.fromEntries(
        cellTexts.slice(0, headings.length)
          .map((it, index) => [headings[index], it])
      ),
    }
  }
}
