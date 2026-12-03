import fs from 'node:fs'

/**
 * A JSON file of the consuming repository, which may be absent or unreadable.
 */
export default class JsonFile {
  /**
   * Constructor.
   *
   * @param {{
   *   filePath: string
   * }} params - Parameters.
   */
  constructor ({
    filePath,
  }) {
    this.filePath = filePath
  }

  /**
   * Factory method.
   *
   * @template {X extends typeof JsonFile ? X : never} T, X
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
      filePath,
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
   * get: Constructor of this instance.
   *
   * @returns {typeof JsonFile} Constructor of this instance.
   */
  get Ctor () {
    return /** @type {typeof JsonFile} */ (this.constructor)
  }

  /**
   * Tell whether the file exists.
   *
   * @returns {boolean} Whether the file exists.
   * @public
   */
  isPresent () {
    return this.Ctor.fs.existsSync(this.filePath)
  }

  /**
   * Load the file.
   *
   * @returns {{
   *   hash: unknown
   *   isReadable: boolean
   * }} Parsed content, and whether it could be read and parsed.
   * @public
   */
  loadContent () {
    try {
      const hash = JSON.parse(
        this.Ctor.fs.readFileSync(
          this.filePath,
          'utf8'
        )
      )

      return {
        hash,
        isReadable: true,
      }
    } catch {
      return {
        hash: null,
        isReadable: false,
      }
    }
  }
}
