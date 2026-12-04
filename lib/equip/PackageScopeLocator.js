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
   *   workingDirectoryPath: string
   *   scopePaths: Array<string>
   * }} params - Parameters.
   */
  constructor ({
    workingDirectoryPath,
    scopePaths,
  }) {
    this.workingDirectoryPath = workingDirectoryPath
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
      workingDirectoryPath: directoryPath,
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
   * get: Fields of `package.json` that name the packages a project depends on.
   *
   * @returns {Array<string>} Field names.
   */
  static get dependencyFieldNames () {
    return [
      'dependencies',
      'devDependencies',
      'optionalDependencies',
      'peerDependencies',
    ]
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
   * @returns {Array<string>} Entry names, empty when the path is missing or no directory.
   * @throws {Error} When the directory exists but cannot be read.
   */
  static readEntryNames ({
    scopePath,
  }) {
    try {
      return this.fs.readdirSync(scopePath)
    } catch (error) {
      if (this.isMissingError({ error })) {
        return []
      }

      throw error
    }
  }

  /**
   * Tell whether a file system error means the path is missing or no directory.
   *
   * @param {{
   *   error: unknown
   * }} params - Parameters.
   * @returns {boolean} Whether the path is missing.
   */
  static isMissingError ({
    error,
  }) {
    return ['ENOENT', 'ENOTDIR'].includes(error?.code)
  }

  /**
   * Read the directory names of the scope's packages a project's `package.json` depends on.
   *
   * @param {{
   *   workingDirectoryPath: string
   * }} params - Parameters.
   * @returns {Array<string>} Directory names, empty when the file is missing.
   */
  static readDeclaredDirectoryNames ({
    workingDirectoryPath,
  }) {
    const hash = this.readManifestHash({ workingDirectoryPath })
    const scopePrefix = `${STACK_FORMAT.PACKAGE_SCOPE}/`

    return this.dependencyFieldNames
      .flatMap(it => Object.keys(hash?.[it] ?? {}))
      .filter(it => it.startsWith(scopePrefix))
      .map(it => it.slice(scopePrefix.length))
  }

  /**
   * Read the content of a project's own `package.json`.
   *
   * @param {{
   *   workingDirectoryPath: string
   * }} params - Parameters.
   * @returns {unknown} Content, or null when the file is missing.
   * @throws {Error} When the file exists but cannot be read or parsed.
   */
  static readManifestHash ({
    workingDirectoryPath,
  }) {
    const manifestPath = this.path.join(
      workingDirectoryPath,
      'package.json'
    )

    try {
      const text = this.fs.readFileSync(manifestPath, 'utf8')

      return JSON.parse(text.replace(/^\uFEFF/u, ''))
    } catch (error) {
      if (this.isMissingError({ error })) {
        return null
      }

      throw new Error(`${manifestPath} cannot be read: ${error.message}`, { cause: error })
    }
  }

  /**
   * Tell whether a directory holds a `package.json`, so it is a package.
   *
   * @param {{
   *   directoryPath: string
   * }} params - Parameters.
   * @returns {boolean} Whether `package.json` is a file.
   * @throws {Error} When the file exists but cannot be checked.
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
    } catch (error) {
      if (this.isMissingError({ error })) {
        return false
      }

      throw error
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
   * Collect each package of the own scope, and each declared one a parent scope holds.
   *
   * @returns {Array<string>} Directory names, each once, sorted.
   * @public
   */
  collectDirectoryNames () {
    const [ownScopePath, ...parentScopePaths] = this.scopePaths
    const ownNames = this.Ctor.readEntryNames({ scopePath: ownScopePath })
      .filter(it => this.Ctor.hasManifest({
        directoryPath: this.Ctor.path.join(ownScopePath, it),
      }))
    const hoistedNames = this.Ctor.readDeclaredDirectoryNames({ workingDirectoryPath: this.workingDirectoryPath })
      .filter(name => !ownNames.includes(name))
      .filter(name => parentScopePaths.some(it => this.Ctor.hasManifest({
        directoryPath: this.Ctor.path.join(it, name),
      })))

    return [...new Set([...ownNames, ...hoistedNames])]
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
