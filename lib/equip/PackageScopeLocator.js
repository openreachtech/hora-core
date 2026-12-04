import fs from 'node:fs'
import path from 'node:path'

import STACK_FORMAT from './constants/STACK_FORMAT.js'

/**
 * The scope directories Node resolution searches from a project, nearest first.
 */
export default class PackageScopeLocator {
  /**
   * Constructor.
   *
   * @param {{
   *   scopePaths: Array<string>
   * }} params - Parameters.
   */
  constructor ({
    scopePaths,
  }) {
    this.scopePaths = scopePaths
  }

  /**
   * Factory method.
   *
   * @template {X extends typeof PackageScopeLocator ? X : never} T, X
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
    const directoryPath = this.path.resolve(workingDirectoryPath)
    const scopePaths = this.collectAncestorPaths({ directoryPath })
      .map(it => this.path.join(
        it,
        STACK_FORMAT.NODE_MODULES,
        STACK_FORMAT.PACKAGE_SCOPE
      ))

    return new this({
      scopePaths,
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
   * Collect a directory and every directory above it, up to the file system root.
   *
   * @param {{
   *   directoryPath: string
   * }} params - Parameters.
   * @returns {Array<string>} Absolute paths, nearest first.
   */
  static collectAncestorPaths ({
    directoryPath,
  }) {
    const parentPath = this.path.dirname(directoryPath)

    if (parentPath === directoryPath) {
      return [directoryPath]
    }

    return [
      directoryPath,
      ...this.collectAncestorPaths({ directoryPath: parentPath }),
    ]
  }

  /**
   * Read the entry names of a scope directory.
   *
   * @param {{
   *   scopePath: string
   * }} params - Parameters.
   * @returns {Array<string>} Entry names, empty when the directory cannot be read.
   */
  static readEntryNames ({
    scopePath,
  }) {
    try {
      return this.fs.readdirSync(scopePath)
    } catch {
      return []
    }
  }

  /**
   * Tell whether a directory holds a `package.json`, so it is a package.
   *
   * @param {{
   *   directoryPath: string
   * }} params - Parameters.
   * @returns {boolean} Whether `package.json` is a file.
   */
  static hasManifest ({
    directoryPath,
  }) {
    const manifestPath = this.path.join(
      directoryPath,
      'package.json'
    )

    try {
      return this.fs.statSync(manifestPath)
        .isFile()
    } catch {
      return false
    }
  }

  /**
   * get: Constructor of this instance.
   *
   * @returns {typeof PackageScopeLocator} Constructor of this instance.
   */
  get Ctor () {
    return /** @type {typeof PackageScopeLocator} */ (this.constructor)
  }

  /**
   * Collect the directory name of every package in any scope directory, each once.
   *
   * @returns {Array<string>} Directory names, sorted.
   * @public
   */
  collectDirectoryNames () {
    const directoryNames = this.scopePaths
      .flatMap(scopePath => this.Ctor.readEntryNames({ scopePath })
        .filter(it => this.Ctor.hasManifest({
          directoryPath: this.Ctor.path.join(scopePath, it),
        }))
      )

    return [...new Set(directoryNames)]
      .toSorted()
  }

  /**
   * Locate a package in the nearest scope directory that holds its `package.json`.
   *
   * @param {{
   *   directoryName: string
   * }} params - Parameters.
   * @returns {string} Absolute path of the package, in the nearest scope when none holds it.
   * @public
   */
  locateDirectoryPath ({
    directoryName,
  }) {
    const directoryPaths = this.scopePaths
      .map(it => this.Ctor.path.join(it, directoryName))

    return directoryPaths.find(it => this.Ctor.hasManifest({ directoryPath: it }))
      ?? directoryPaths[0]
  }
}
