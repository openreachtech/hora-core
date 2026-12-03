import fs from 'node:fs'
import path from 'node:path'

/**
 * Inspector of the symbolic links a path is reached through, below a base directory.
 *
 * A link is content of the consuming repository, so a command that writes below that
 * repository refuses to follow one.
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
   * Node file system module.
   *
   * @returns {typeof fs} Node file system module.
   */
  get fs () {
    return fs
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
    return path.relative(this.basePath, targetPath)
      .split(path.sep)
      .filter(it => it !== '')
      .reduce(
        (steps, segment) => [
          ...steps,
          path.join(
            steps.at(-1) ?? this.basePath,
            segment
          ),
        ],
        /** @type {Array<string>} */ ([])
      )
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
      return this.fs.lstatSync(filePath)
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
