import {
  existsSync,
  readFileSync,
  readdirSync,
  statSync,
} from 'node:fs'
import {
  dirname,
  join,
  posix,
  relative,
} from 'node:path'

import PackageWorkspaces from './PackageWorkspaces.mjs'

export default class PackageLocator {
  /**
   * Constructor.
   *
   * @param {{
   *   cwd: string
   *   readFile: (filePath: string) => string | null
   *   exists: (filePath: string) => boolean
   *   listDirectory: (directoryPath: string, options: { includesLinks: boolean }) => Array<string> | null
   * }} params - Parameters.
   */
  constructor ({
    cwd,
    readFile,
    exists,
    listDirectory,
  }) {
    this.cwd = cwd
    this.readFile = readFile
    this.exists = exists
    this.listDirectory = listDirectory
  }

  /**
   * Factory method.
   *
   * @param {{
   *   cwd: string
   *   readFile: (filePath: string) => string | null
   *   exists: (filePath: string) => boolean
   *   listDirectory: (directoryPath: string, options: { includesLinks: boolean }) => Array<string> | null
   * }} params - Parameters.
   * @returns {PackageLocator} Instance of this class.
   */
  static create ({
    cwd,
    readFile,
    exists,
    listDirectory,
  }) {
    return new this({
      cwd,
      readFile,
      exists,
      listDirectory,
    })
  }

  /**
   * Factory method over the file system.
   *
   * @param {{
   *   cwd: string
   * }} params - Parameters.
   * @returns {PackageLocator} Instance of this class.
   */
  static createOnFileSystem ({
    cwd,
  }) {
    return this.create({
      cwd,
      readFile: filePath => this.readTextFile(filePath),
      exists: filePath => existsSync(filePath),
      listDirectory: (directoryPath, options) => this.listSubdirectories(directoryPath, options),
    })
  }

  /**
   * Factory method over a reader of paths relative to the working directory, such as a package `--prefix` names.
   *
   * @param {{
   *   cwd: string
   *   readFile: (filePath: string) => string | null
   *   listDirectory: (directoryPath: string, options: { includesLinks: boolean }) => Array<string> | null
   * }} params - Parameters.
   * @returns {PackageLocator} Instance of this class.
   */
  static createOverReader ({
    cwd,
    readFile,
    listDirectory,
  }) {
    const toRelative = absolutePath => posix.relative(cwd, absolutePath)

    return this.create({
      cwd,
      readFile: filePath => readFile(toRelative(filePath)),
      exists: filePath => readFile(toRelative(filePath)) !== null
        || listDirectory(toRelative(filePath), { includesLinks: false }) !== null,
      listDirectory: (directoryPath, options) => listDirectory(toRelative(directoryPath), options),
    })
  }

  /**
   * Find the package npm runs in from the working directory, and the workspace root above it, as npm 11 does.
   *
   * @param {{
   *   crossesWorkspaces?: boolean
   * }} [params] - Parameters, false for `--no-workspaces`, which keeps npm from looking above the package.
   * @returns {{
   *   rootPath: string
   *   directory: string
   *   workingDirectory: string
   *   unreadablePattern: string | null
   * }} Root, the package and working directories relative to it, and a root pattern that left the answer unknown.
   */
  locate ({
    crossesWorkspaces = true,
  } = {}) {
    const ancestors = this.listAncestors()
    const localIndex = ancestors.findIndex(it => this.exists(join(it, 'package.json'))
      || this.exists(join(it, 'node_modules')))

    if (localIndex === -1) {
      return {
        rootPath: this.cwd,
        directory: '.',
        workingDirectory: '.',
        unreadablePattern: null,
      }
    }

    const localPath = ancestors[localIndex]
    const holdingOf = it => this.readHolding({
      rootPath: it,
      packagePath: localPath,
    })
    const holderPath = crossesWorkspaces
      ? ancestors.slice(localIndex + 1)
        .find(it => holdingOf(it) !== null)
      : null
    const unreadablePattern = holderPath
      ? holdingOf(holderPath).unreadablePattern
      : null
    const packageRootPath = holderPath && unreadablePattern === null
      ? holderPath
      : localPath

    return {
      unreadablePattern,
      rootPath: packageRootPath,
      directory: this.constructor.toRelativeDirectory({
        from: packageRootPath,
        to: localPath,
      }),
      workingDirectory: this.constructor.toRelativeDirectory({
        from: packageRootPath,
        to: this.cwd,
      }),
    }
  }

  /**
   * Express a directory relative to another, with `.` for the same one.
   *
   * @param {{
   *   from: string
   *   to: string
   * }} params - Parameters.
   * @returns {string} Relative directory.
   */
  static toRelativeDirectory ({
    from,
    to,
  }) {
    const relativePath = relative(from, to)

    return relativePath === ''
      ? '.'
      : relativePath
  }

  /**
   * List the working directory and each directory above it, nearest first.
   *
   * @returns {Array<string>} Directories.
   */
  listAncestors () {
    return this.constructor.listAncestorsOf(this.cwd)
  }

  /**
   * List a directory and each directory above it, nearest first.
   *
   * @param {string} directory - Directory.
   * @returns {Array<string>} Directories.
   */
  static listAncestorsOf (directory) {
    const parent = dirname(directory)

    return parent === directory
      ? [directory]
      : [directory, ...this.listAncestorsOf(parent)]
  }

  /**
   * Check whether the `workspaces` field of a directory maps a package, or holds a pattern that leaves it unknown.
   *
   * @param {{
   *   rootPath: string
   *   packagePath: string
   * }} params - Parameters.
   * @returns {{ unreadablePattern: string | null } | null} The holding, or null when the directory holds no such package.
   */
  readHolding ({
    rootPath,
    packagePath,
  }) {
    const reader = PackageWorkspaces.create({
      workspaces: [],
      rootPath,
      readFile: filePath => this.readFile(join(rootPath, filePath)),
      listDirectory: (directoryPath, options) => this.listDirectory(join(rootPath, directoryPath), options),
    })
    const manifest = reader.readManifest('package.json')

    if (!manifest?.workspaces) {
      return null
    }

    const workspaces = PackageWorkspaces.create({
      workspaces: manifest.workspaces,
      rootPath,
      readFile: reader.readFile,
      listDirectory: reader.listDirectory,
    })
    const unreadablePattern = workspaces.findUnreadablePattern()

    if (unreadablePattern !== null) {
      return { unreadablePattern }
    }

    return workspaces.collect()
      .some(it => join(rootPath, it.directory) === packagePath)
      ? { unreadablePattern: null }
      : null
  }

  /**
   * List the subdirectories of a directory that may not exist.
   *
   * @param {string} directoryPath - Directory to list.
   * @param {{
   *   includesLinks: boolean
   * }} options - Whether symlinks to directories count.
   * @returns {Array<string> | null} Their names, or null when unreadable.
   */
  static listSubdirectories (directoryPath, {
    includesLinks,
  }) {
    try {
      return readdirSync(directoryPath, { withFileTypes: true })
        .filter(it => it.isDirectory() || (includesLinks && this.isLinkToDirectory({
          entry: it,
          directoryPath,
        })))
        .map(it => it.name)
    } catch {
      return null
    }
  }

  /**
   * Check whether a directory entry is a symlink to a directory.
   *
   * @param {{
   *   entry: import('node:fs').Dirent
   *   directoryPath: string
   * }} params - Parameters.
   * @returns {boolean} true when it is.
   */
  static isLinkToDirectory ({
    entry,
    directoryPath,
  }) {
    return entry.isSymbolicLink()
      && this.isDirectory(join(directoryPath, entry.name))
  }

  /**
   * Check whether a path leads to a directory, following symlinks.
   *
   * @param {string} directoryPath - Path.
   * @returns {boolean} true when it does.
   */
  static isDirectory (directoryPath) {
    try {
      return statSync(directoryPath)
        .isDirectory()
    } catch {
      return false
    }
  }

  /**
   * Read a text file that may not exist.
   *
   * @param {string} filePath - File to read.
   * @returns {string | null} Its content, or null when unreadable.
   */
  static readTextFile (filePath) {
    try {
      return readFileSync(filePath, 'utf8')
    } catch {
      return null
    }
  }
}
