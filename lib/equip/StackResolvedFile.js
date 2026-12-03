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
   * get: Constructor of the symbolic link inspector.
   *
   * @returns {typeof SymbolicLinkInspector} Constructor of the symbolic link inspector.
   */
  static get SymbolicLinkInspectorCtor () {
    return SymbolicLinkInspector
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
   * get: Node path module.
   *
   * @returns {typeof path} Node path module.
   */
  static get path () {
    return path
  }

  /**
   * get: Function that makes a random UUID.
   *
   * @returns {typeof randomUUID} Function that makes a random UUID.
   */
  static get randomUUID () {
    return randomUUID
  }

  /**
   * Create the inspector of the symbolic links below a base path.
   *
   * @param {{
   *   basePath: string
   * }} params - Parameters.
   * @returns {SymbolicLinkInspector} Inspector.
   */
  static createSymbolicLinkInspector ({
    basePath,
  }) {
    return this.SymbolicLinkInspectorCtor.create({
      basePath,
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
    const json = JSON.stringify(
      resolvedDocument,
      null,
      2
    )

    return `${json}\n`
  }

  /**
   * get: Constructor of this instance.
   *
   * @returns {typeof StackResolvedFile} Constructor of this instance.
   */
  get Ctor () {
    return /** @type {typeof StackResolvedFile} */ (this.constructor)
  }

  /**
   * Build the absolute path of the file.
   *
   * @returns {string} Path of the file.
   */
  buildFilePath () {
    return this.Ctor.path.join(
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
    const filePath = this.buildFilePath()

    if (!this.Ctor.fs.existsSync(filePath)) {
      return null
    }

    return this.Ctor.fs.readFileSync(
      filePath,
      'utf8'
    )
  }

  /**
   * Write a document, leaving the file untouched when it already holds it.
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
    const symbolicLinkInspector = this.Ctor.createSymbolicLinkInspector({
      basePath: this.workingDirectoryPath,
    })
    const isLinked = symbolicLinkInspector.isReachedThroughSymbolicLink({
      targetPath: this.buildFilePath(),
    })

    if (isLinked) {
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
   * Replace the file with a text through a temporary file beside it.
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
    const filePath = this.buildFilePath()
    const uuid = this.Ctor.randomUUID()
    const temporaryPath = `${filePath}.${uuid}.tmp`

    this.Ctor.fs.mkdirSync(
      this.Ctor.path.dirname(filePath),
      { recursive: true }
    )

    try {
      this.Ctor.fs.writeFileSync(
        temporaryPath,
        text,
        { flag: 'wx' }
      )
      this.Ctor.fs.renameSync(
        temporaryPath,
        filePath
      )
    } catch (error) {
      this.Ctor.fs.rmSync(
        temporaryPath,
        { force: true }
      )

      throw error
    }
  }
}
