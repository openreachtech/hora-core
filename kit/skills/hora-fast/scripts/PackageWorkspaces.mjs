import {
  basename,
  dirname,
  join,
  normalize,
} from 'node:path'

export default class PackageWorkspaces {
  /**
   * Constructor.
   *
   * @param {{
   *   workspaces: Array<string> | { packages?: Array<string> }
   *   readFile: (filePath: string) => string | null
   *   listDirectory: (directoryPath: string) => Array<string> | null
   * }} params - Parameters.
   */
  constructor ({
    workspaces,
    readFile,
    listDirectory,
  }) {
    this.workspaces = workspaces
    this.readFile = readFile
    this.listDirectory = listDirectory
  }

  /**
   * Factory method.
   *
   * @param {{
   *   workspaces: Array<string> | { packages?: Array<string> }
   *   readFile: (filePath: string) => string | null
   *   listDirectory: (directoryPath: string) => Array<string> | null
   * }} params - Parameters.
   * @returns {PackageWorkspaces} Instance of this class.
   */
  static create ({
    workspaces,
    readFile,
    listDirectory,
  }) {
    return new this({
      workspaces,
      readFile,
      listDirectory,
    })
  }

  /**
   * Select the workspaces an `npm run` names, by package name, by path, or by a parent directory.
   *
   * @param {{
   *   workspaceNames: Array<string>
   *   allWorkspaces: boolean
   * }} params - Parameters.
   * @returns {Array<{ directory: string, name: string, scripts: Record<string, string> }>} Workspaces.
   */
  select ({
    workspaceNames,
    allWorkspaces,
  }) {
    const workspaces = this.collect()

    if (allWorkspaces && workspaceNames.length === 0) {
      return workspaces
    }

    const paths = workspaceNames.map(it => normalize(it)
      .replace(/\/$/u, ''))

    return workspaces.filter(({ directory, name }) => workspaceNames.includes(name)
      || paths.includes(directory)
      || paths.includes(dirname(directory)))
  }

  /**
   * List the workspaces the `workspaces` field maps, each with a readable `package.json`.
   *
   * @returns {Array<{ directory: string, name: string, scripts: Record<string, string> }>} Workspaces.
   */
  collect () {
    const patterns = Array.isArray(this.workspaces)
      ? this.workspaces
      : this.workspaces?.packages ?? []

    const excluded = patterns.filter(it => it.startsWith('!'))
      .flatMap(it => this.expandPattern(it.slice(1)))
    const directories = patterns.filter(it => !it.startsWith('!'))
      .flatMap(it => this.expandPattern(it))
      .filter(it => !excluded.includes(it))

    return [...new Set(directories)]
      .map(directory => ({
        directory,
        manifest: this.readManifest(join(directory, 'package.json')),
      }))
      .filter(({ manifest }) => manifest !== null)
      .map(({ directory, manifest }) => ({
        directory,
        name: manifest.name ?? basename(directory),
        scripts: manifest.scripts ?? {},
      }))
  }

  /**
   * Expand a workspace pattern into directories, matching `*` within one path segment.
   *
   * @param {string} pattern - Pattern as the `workspaces` field writes it.
   * @returns {Array<string>} Directories, relative to the package.
   */
  expandPattern (pattern) {
    return normalize(pattern)
      .split('/')
      .filter(it => it !== '' && it !== '.')
      .reduce((directories, segment) => directories.flatMap(directory => this.expandSegment({
        directory,
        segment,
      })), ['.'])
  }

  /**
   * Expand one pattern segment under a directory.
   *
   * @param {{
   *   directory: string
   *   segment: string
   * }} params - Parameters.
   * @returns {Array<string>} Directories, relative to the package.
   */
  expandSegment ({
    directory,
    segment,
  }) {
    if (!segment.includes('*')) {
      return [join(directory, segment)]
    }

    const segmentPattern = this.constructor.toSegmentPattern(segment)

    return (this.listDirectory(directory) ?? [])
      .filter(it => segmentPattern.test(it))
      .map(it => join(directory, it))
  }

  /**
   * Read a `package.json` that may be missing or malformed.
   *
   * @param {string} filePath - File to read, relative to the package.
   * @returns {{ name?: string, scripts?: Record<string, string> } | null} Manifest, or null.
   */
  readManifest (filePath) {
    try {
      return JSON.parse(this.readFile(filePath) ?? 'null')
    } catch {
      return null
    }
  }

  /**
   * Turn one segment of a workspace pattern into a pattern for directory names.
   *
   * @param {string} segment - Segment holding `*`.
   * @returns {RegExp} Pattern.
   */
  static toSegmentPattern (segment) {
    const escaped = segment.replace(/[.+?^${}()|[\]\\]/gu, '\\$&')
      .replace(/\*+/gu, '[^/]*')

    return new RegExp(`^${escaped}$`, 'u')
  }
}
