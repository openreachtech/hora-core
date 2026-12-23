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
   * Tell whether an entry is a staging directory npm leaves behind when an install is interrupted.
   *
   * @param {{
   *   name: string
   * }} params - Parameters.
   * @returns {boolean} Whether the name starts with a dot, which no package name does.
   */
  static isStagingName ({
    name,
  }) {
    return name.startsWith('.')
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
   * Tell whether a file system error means the path is denied, which Node resolution reads as not found.
   *
   * @param {{
   *   error: unknown
   * }} params - Parameters.
   * @returns {boolean} Whether the path is denied.
   */
  static isDeniedError ({
    error,
  }) {
    return error?.code === 'EACCES'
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
   * Check the copy of a package one scope holds, reading a scope that denies the check as Node resolution does.
   *
   * @param {{
   *   scopePath: string
   *   directoryName: string
   * }} params - Parameters.
   * @returns {{
   *   scopePath: string
   *   directoryPath: string
   *   hasManifest: boolean
   *   isDenied: boolean
   * }} Check of the copy, holding no `package.json` when the scope denies it.
   * @throws {Error} When the file cannot be checked for another reason than a missing or denied path.
   */
  static checkCopy ({
    scopePath,
    directoryName,
  }) {
    const directoryPath = this.path.join(
      scopePath,
      directoryName
    )

    try {
      return {
        scopePath,
        directoryPath,
        hasManifest: this.hasManifest({ directoryPath }),
        isDenied: false,
      }
    } catch (error) {
      if (this.isDeniedError({ error })) {
        return {
          scopePath,
          directoryPath,
          hasManifest: false,
          isDenied: true,
        }
      }

      throw error
    }
  }

  /**
   * Check the copies of a package the scopes hold, nearest first, up to the first that holds its `package.json`.
   *
   * @param {{
   *   scopePaths: Array<string>
   *   directoryName: string
   * }} params - Parameters.
   * @returns {Array<{
   *   scopePath: string
   *   directoryPath: string
   *   hasManifest: boolean
   *   isDenied: boolean
   * }>} Checks of the copies reached, the last holding the package when a scope does.
   */
  static checkCopies ({
    scopePaths,
    directoryName,
  }) {
    if (scopePaths.length === 0) {
      return []
    }

    const [scopePath, ...upperScopePaths] = scopePaths
    const copy = this.checkCopy({
      scopePath,
      directoryName,
    })

    if (copy.hasManifest) {
      return [copy]
    }

    return [
      copy,
      ...this.checkCopies({
        scopePaths: upperScopePaths,
        directoryName,
      }),
    ]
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
   * Collect each package of the own scope, and each declared one a parent scope holds, looking past a parent scope that cannot be read.
   *
   * @returns {Array<string>} Directory names, each once, sorted.
   * @public
   */
  collectDirectoryNames () {
    const [ownScopePath, ...parentScopePaths] = this.scopePaths
    const ownNames = this.Ctor.readEntryNames({ scopePath: ownScopePath })
      .filter(it => !this.Ctor.isStagingName({ name: it }))
      .filter(it => this.Ctor.hasManifest({
        directoryPath: this.Ctor.path.join(ownScopePath, it),
      }))
    const hoistedNames = this.Ctor.readDeclaredDirectoryNames({ workingDirectoryPath: this.workingDirectoryPath })
      .filter(name => !ownNames.includes(name))
      .filter(name => this.Ctor.checkCopies({
        scopePaths: parentScopePaths,
        directoryName: name,
      })
        .some(it => it.hasManifest))

    return [...new Set([...ownNames, ...hoistedNames])]
      .toSorted()
  }

  /**
   * Locate a package in the nearest scope directory that holds its `package.json`, looking past a parent scope that cannot be read.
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
    const [ownScopePath, ...parentScopePaths] = this.scopePaths
    const ownDirectoryPath = this.Ctor.path.join(ownScopePath, directoryName)

    if (this.Ctor.hasManifest({ directoryPath: ownDirectoryPath })) {
      return ownDirectoryPath
    }

    const nearestCopy = this.Ctor.checkCopies({
      scopePaths: parentScopePaths,
      directoryName,
    })
      .find(it => it.hasManifest)

    return nearestCopy?.directoryPath
      ?? ownDirectoryPath
  }

  /**
   * Collect each parent scope a lookup of a declared package looks past, because it cannot be read.
   *
   * @returns {Array<string>} Absolute scope paths, each once.
   * @public
   */
  collectSkippedScopePaths () {
    const [ownScopePath, ...parentScopePaths] = this.scopePaths
    const deniedScopePaths = this.Ctor.readDeclaredDirectoryNames({ workingDirectoryPath: this.workingDirectoryPath })
      .filter(name => !this.Ctor.hasManifest({
        directoryPath: this.Ctor.path.join(ownScopePath, name),
      }))
      .flatMap(name => this.Ctor.checkCopies({
        scopePaths: parentScopePaths,
        directoryName: name,
      }))
      .filter(it => it.isDenied)
      .map(it => it.scopePath)

    return parentScopePaths
      .filter(it => deniedScopePaths.includes(it))
  }
}
