import fs from 'node:fs'
import path from 'node:path'

/**
 * Inspector of the symbolic links a path is reached through, below a base directory.
 */
export default class SymbolicLinkInspector {
  /**
   * Constructor.
   *
   * @param {{
   *   basePath: string
   * }} params - Parameters.
   */
  constructor ({
    basePath,
  }) {
    this.basePath = basePath
  }

  /**
   * Factory method.
   *
   * @template {X extends typeof SymbolicLinkInspector ? X : never} T, X
   * @param {{
   *   basePath: string
   * }} params - Parameters for the factory method.
   * @returns {InstanceType<T>} Instance of this class.
   * @this {T}
   * @public
   */
  static create ({
    basePath,
  }) {
    return new this({
      basePath,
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
   * get: Node path module.
   *
   * @returns {typeof path} Node path module.
   */
  static get path () {
    return path
  }

  /**
   * get: Constructor of this instance.
   *
   * @returns {typeof SymbolicLinkInspector} Constructor of this instance.
   */
  get Ctor () {
    return /** @type {typeof SymbolicLinkInspector} */ (this.constructor)
  }

  /**
   * Build the path of every step from the base directory down to a path below it.
   *
   * @param {{
   *   targetPath: string
   * }} params - Parameters.
   * @returns {Array<string>} Path of every step, the target path last.
   * @public
   */
  buildPathSteps ({
    targetPath,
  }) {
    const segments = this.Ctor.path.relative(
      this.basePath,
      targetPath
    )
      .split(this.Ctor.path.sep)
      .filter(it => it !== '')

    return segments.map((it, index) => this.Ctor.path.join(
      this.basePath,
      ...segments.slice(0, index + 1)
    ))
  }

  /**
   * Tell whether a path is a symbolic link, which an absent path is not.
   *
   * @param {{
   *   filePath: string
   * }} params - Parameters.
   * @returns {boolean} Whether the path is a symbolic link.
   */
  isSymbolicLink ({
    filePath,
  }) {
    try {
      return this.Ctor.fs.lstatSync(filePath)
        .isSymbolicLink()
    } catch {
      return false
    }
  }

  /**
   * Tell whether a path is reached through a symbolic link.
   *
   * @param {{
   *   targetPath: string
   * }} params - Parameters.
   * @returns {boolean} Whether any step of the path is a symbolic link.
   * @public
   */
  isReachedThroughSymbolicLink ({
    targetPath,
  }) {
    return this.buildPathSteps({ targetPath })
      .some(it => this.isSymbolicLink({ filePath: it }))
  }
}
