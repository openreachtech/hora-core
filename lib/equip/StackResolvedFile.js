import { randomUUID } from 'node:crypto'
import fs from 'node:fs'
import path from 'node:path'

import SymbolicLinkInspector from './SymbolicLinkInspector.js'

import STACK_FORMAT from './constants/STACK_FORMAT.js'

/**
 * The `.hora/stack/resolved.json` of the consuming repository.
 */
export default class StackResolvedFile {
  /**
   * Constructor.
   *
   * @param {{
   *   workingDirectoryPath: string
   * }} params - Parameters.
   */
  constructor ({
    workingDirectoryPath,
  }) {
    this.workingDirectoryPath = workingDirectoryPath
  }

  /**
   * Factory method.
   *
   * @template {X extends typeof StackResolvedFile ? X : never} T, X
   * @param {{
   *   workingDirectoryPath: string
   * }} params - Parameters for the factory method.
   * @returns {InstanceType<T>} Instance of this class.
   * @this {T}
   * @public
   */
  static create ({
    workingDirectoryPath,
  }) {
    return new this({
      workingDirectoryPath,
    })
  }

  /**
   * Serialize a document the way the file holds it.
   *
   * @param {{
   *   resolvedDocument: unknown
   * }} params - Parameters.
   * @returns {string} Two-space indented JSON ending with a newline.
   */
  static serialize ({
    resolvedDocument,
  }) {
    return `${JSON.stringify(resolvedDocument, null, 2)}\n`
  }

  /**
   * Constructor of this instance.
   *
   * @returns {typeof StackResolvedFile} Constructor of this instance.
   */
  get Ctor () {
    return /** @type {typeof StackResolvedFile} */ (this.constructor)
  }

  /**
   * Node file system module.
   *
   * @returns {typeof fs} Node file system module.
   */
  get fs () {
    return fs
  }

  /**
   * Absolute path of the file.
   *
   * @returns {string} Path of the file.
   */
  get filePath () {
    return path.join(
      this.workingDirectoryPath,
      ...STACK_FORMAT.RESOLVED_SEGMENTS
    )
  }

  /**
   * Read the text the file holds.
   *
   * @returns {string | null} Content, or null when the file is absent.
   */
  readText () {
    if (!this.fs.existsSync(this.filePath)) {
      return null
    }

    return this.fs.readFileSync(this.filePath, 'utf8')
  }

  /**
   * Write a document, leaving the file untouched when it already holds it.
   *
   * The text goes to a temporary file beside the target and is renamed over it, so a reader
   * never sees half a file, and a failure leaves the previous file in place.
   *
   * @param {{
   *   resolvedDocument: unknown
   * }} params - Parameters.
   * @returns {{
   *   isWritten: boolean
   * }} Whether the file changed.
   * @throws {Error} When the file is reached through a symbolic link.
   * @public
   */
  writeResolved ({
    resolvedDocument,
  }) {
    if (SymbolicLinkInspector.create({ basePath: this.workingDirectoryPath })
      .isReachedThroughSymbolicLink({ targetPath: this.filePath })) {
      throw new Error(`${STACK_FORMAT.RESOLVED_SEGMENTS.join('/')} is reached through a symbolic link. Nothing was changed`)
    }

    const text = this.Ctor.serialize({ resolvedDocument })

    if (this.readText() === text) {
      return {
        isWritten: false,
      }
    }

    this.replaceWith({ text })

    return {
      isWritten: true,
    }
  }

  /**
   * Replace the file with a text through a temporary file.
   *
   * @param {{
   *   text: string
   * }} params - Parameters.
   * @returns {void}
   * @throws {Error} When the temporary file cannot be written or renamed.
   */
  replaceWith ({
    text,
  }) {
    const temporaryPath = `${this.filePath}.${randomUUID()}.tmp`

    this.fs.mkdirSync(path.dirname(this.filePath), { recursive: true })

    try {
      this.fs.writeFileSync(temporaryPath, text, { flag: 'wx' })
      this.fs.renameSync(temporaryPath, this.filePath)
    } catch (error) {
      this.fs.rmSync(temporaryPath, { force: true })

      throw error
    }
  }
}
