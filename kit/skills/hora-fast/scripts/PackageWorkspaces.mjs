import {
  basename,
  dirname,
  join,
  posix,
} from 'node:path'

const NEGATION_PATTERN = /^!+/u
const WILDCARD_PATTERN = /[*?[]/u
const BRACE_LIST_PATTERN = /\{(?<alternatives>[^{}]*,[^{}]*)\}/u
const UNREADABLE_PATTERN = /\\|[?*+@!]\(|\{[^{}]*\.\.[^{}]*\}|\[[!^]?\]?[^\]/]*\[:/u
const SEGMENT_PART_PATTERN = /\[[^\]]+\]|\*+|\?|[^[*?]+|\[/gu

export default class PackageWorkspaces {
  /**
   * Constructor.
   *
   * @param {{
   *   workspaces: Array<string> | { packages?: Array<string> }
   *   rootPath?: string
   *   readFile: (filePath: string) => string | null
   *   listDirectory: (directoryPath: string, options: { includesLinks: boolean }) => Array<string> | null
   * }} params - Parameters.
   */
  constructor ({
    workspaces,
    rootPath = '/',
    readFile,
    listDirectory,
  }) {
    this.workspaces = workspaces
    this.rootPath = rootPath
    this.readFile = readFile
    this.listDirectory = listDirectory
  }

  /**
   * Factory method.
   *
   * @param {{
   *   workspaces: Array<string> | { packages?: Array<string> }
   *   rootPath?: string
   *   readFile: (filePath: string) => string | null
   *   listDirectory: (directoryPath: string, options: { includesLinks: boolean }) => Array<string> | null
   * }} params - Parameters.
   * @returns {PackageWorkspaces} Instance of this class.
   */
  static create ({
    workspaces,
    rootPath,
    readFile,
    listDirectory,
  }) {
    return new this({
      workspaces,
      rootPath,
      readFile,
      listDirectory,
    })
  }

  /**
   * Select the workspaces an `npm run` names, matching each filter as npm 11 does.
   *
   * @param {{
   *   workspaceNames: Array<string>
   *   allWorkspaces: boolean
   *   relativeFrom?: string
   *   currentDirectory?: string
   * }} params - Parameters, with where npm matches paths from and where it was started, both relative to the root.
   * @returns {Array<{ directory: string, name: string, scripts: Record<string, string> }>} Workspaces.
   */
  select ({
    workspaceNames,
    allWorkspaces,
    relativeFrom = '.',
    currentDirectory = relativeFrom,
  }) {
    const workspaces = this.collect()

    if (workspaceNames.length === 0) {
      return allWorkspaces
        ? workspaces
        : []
    }

    return workspaces.filter(workspace => workspaceNames.some(filter => this.constructor.matchesFilter({
      workspace,
      filter,
      relativeFrom,
      currentDirectory,
      rootPath: this.rootPath,
    })))
  }

  /**
   * Check whether one `--workspace` filter selects a workspace.
   *
   * @param {{
   *   workspace: { directory: string, name: string }
   *   filter: string
   *   relativeFrom: string
   *   currentDirectory?: string
   *   rootPath: string
   * }} params - Parameters.
   * @returns {boolean} true when it does.
   */
  static matchesFilter ({
    workspace,
    filter,
    relativeFrom,
    currentDirectory = relativeFrom,
    rootPath,
  }) {
    const fromPath = posix.join(rootPath, relativeFrom)
    const currentPath = posix.join(rootPath, currentDirectory)
    const workspacePath = posix.join(rootPath, workspace.directory)
    const filterPath = posix.resolve(fromPath, filter)
    const pathPrefix = filter.startsWith('./')
      ? './'
      : ''
    const relativePath = `${pathPrefix}${posix.relative(fromPath, workspacePath)}`

    return filter === workspace.name
      || filterPath === workspacePath
      || this.matchesPath({
        path: relativePath,
        pattern: `${posix.relative(rootPath, posix.resolve(currentPath, filter))}/*`,
      })
      || this.matchesPath({
        path: relativePath,
        pattern: `${filter}/*`,
      })
  }

  /**
   * Name the first pattern of the `workspaces` field this class cannot expand as npm does.
   *
   * @returns {string | null} The pattern, or null.
   */
  findUnreadablePattern () {
    return this.listDeclaredPatterns()
      .find(it => UNREADABLE_PATTERN.test(it))
      ?? null
  }

  /**
   * List the workspaces the `workspaces` field maps, each with a readable `package.json`.
   *
   * @returns {Array<{ directory: string, name: string, scripts: Record<string, string> }>} Workspaces.
   */
  collect () {
    const { patterns, negations } = this.readPatterns()
    const directories = patterns.flatMap(it => this.expandPattern(it))
      .filter(it => !it.split('/')
        .includes('node_modules'))
      .filter(directory => !negations.some(pattern => this.constructor.matchesPath({
        path: directory,
        pattern: pattern.replace(/\/+$/u, ''),
      })))

    return [...new Set(directories)]
      .map(directory => ({
        directory,
        manifest: this.readManifest(join(directory, 'package.json')),
      }))
      .filter(({ manifest }) => manifest !== null)
      .map(({ directory, manifest }) => ({
        directory,
        name: manifest.name || this.constructor.nameFromFolder(posix.join(this.rootPath, directory)),
        scripts: manifest.scripts ?? {},
      }))
  }

  /**
   * List the patterns of the `workspaces` field as written.
   *
   * @returns {Array<string>} Patterns.
   */
  listDeclaredPatterns () {
    if (Array.isArray(this.workspaces?.packages)) {
      return this.workspaces.packages
    }

    return Array.isArray(this.workspaces)
      ? this.workspaces
      : []
  }

  /**
   * Split the patterns into positive ones and the negations no later pattern cancels.
   *
   * @returns {{ patterns: Array<string>, negations: Array<string> }} Patterns.
   */
  readPatterns () {
    return this.listDeclaredPatterns()
      .reduce(({ patterns, negations }, declared) => {
        const bangCount = declared.match(NEGATION_PATTERN)?.[0].length ?? 0
        const pattern = declared.slice(bangCount)
          .replace(/^\.?\/+/u, '')

        return bangCount % 2 === 1
          ? {
            patterns,
            negations: [...negations, pattern],
          }
          : {
            patterns: [...patterns, pattern],
            negations: this.constructor.cancelNegations({
              negations,
              pattern,
            }),
          }
      }, {
        patterns: [],
        negations: [],
      })
  }

  /**
   * Drop the negations a later pattern matches, sparing the one after each drop as npm's splice loop does.
   *
   * @param {{
   *   negations: Array<string>
   *   pattern: string
   * }} params - Parameters.
   * @returns {Array<string>} Negations kept.
   */
  static cancelNegations ({
    negations,
    pattern,
  }) {
    return negations.reduce(({ kept, isSpared }, negation) => {
      const isCanceled = !isSpared && this.matchesPath({
        path: pattern,
        pattern: negation,
      })

      return {
        kept: isCanceled
          ? kept
          : [...kept, negation],
        isSpared: isCanceled,
      }
    }, {
      kept: [],
      isSpared: false,
    })
      .kept
  }

  /**
   * Expand a workspace pattern into directories.
   *
   * @param {string} pattern - Pattern as the `workspaces` field writes it.
   * @returns {Array<string>} Directories, relative to the package.
   */
  expandPattern (pattern) {
    return this.constructor.expandBraces(pattern)
      .flatMap(alternative => {
        const segments = alternative.split('/')
          .filter(it => it !== '' && it !== '.')

        return this.expandSegments({
          directory: '.',
          segments,
        })
          .filter(it => it !== '.' || segments.length === 0)
      })
  }

  /**
   * Expand the remaining pattern segments under a directory.
   *
   * @param {{
   *   directory: string
   *   segments: Array<string>
   * }} params - Parameters.
   * @returns {Array<string>} Directories, relative to the package.
   */
  expandSegments ({
    directory,
    segments,
  }) {
    if (segments.length === 0) {
      return [directory]
    }

    const [segment, ...rest] = segments

    if (segment === '**') {
      const directories = this.listChildren({
        directory,
        includesLinks: false,
      })
        .filter(it => !it.startsWith('.') && it !== 'node_modules')
      const links = this.listChildren({
        directory,
        includesLinks: true,
      })
        .filter(it => !it.startsWith('.') && !directories.includes(it))

      return [
        ...this.expandSegments({
          directory,
          segments: rest,
        }),
        ...directories.flatMap(it => this.expandSegments({
          directory: join(directory, it),
          segments,
        })),
        ...links.flatMap(it => this.expandSegments({
          directory: join(directory, it),
          segments: rest,
        })),
      ]
    }

    if (!WILDCARD_PATTERN.test(segment)) {
      return this.expandSegments({
        directory: join(directory, segment),
        segments: rest,
      })
    }

    return this.listChildren({
      directory,
      includesLinks: true,
    })
      .filter(name => this.constructor.matchesSegment({
        name,
        segment,
      }))
      .flatMap(it => this.expandSegments({
        directory: join(directory, it),
        segments: rest,
      }))
  }

  /**
   * List the subdirectory names of a directory, none when it cannot be read.
   *
   * @param {{
   *   directory: string
   *   includesLinks: boolean
   * }} params - Parameters.
   * @returns {Array<string>} Names.
   */
  listChildren ({
    directory,
    includesLinks,
  }) {
    return this.listDirectory(directory, { includesLinks }) ?? []
  }

  /**
   * Read a `package.json` that may be missing or malformed.
   *
   * @param {string} filePath - File to read, relative to the package.
   * @returns {{ name?: string, scripts?: Record<string, string> } | null} Manifest, or null.
   */
  readManifest (filePath) {
    try {
      return JSON.parse((this.readFile(filePath) ?? 'null').replace(/^\uFEFF/u, ''))
    } catch {
      return null
    }
  }

  /**
   * Name a workspace by its folder, keeping a scope folder as npm does.
   *
   * @param {string} directory - Workspace directory.
   * @returns {string} Name.
   */
  static nameFromFolder (directory) {
    const parent = basename(dirname(directory))

    return parent.startsWith('@')
      ? `${parent}/${basename(directory)}`
      : basename(directory)
  }

  /**
   * Expand the brace lists of a pattern, innermost first.
   *
   * @param {string} pattern - Pattern.
   * @returns {Array<string>} Patterns with no brace list.
   */
  static expandBraces (pattern) {
    const match = pattern.match(BRACE_LIST_PATTERN)

    if (!match) {
      return [pattern]
    }

    const head = pattern.slice(0, match.index)
    const tail = pattern.slice(match.index + match[0].length)

    return [
      ...new Set(match.groups.alternatives.split(',')
        .flatMap(it => this.expandBraces(`${head}${it}${tail}`))),
    ]
  }

  /**
   * Check whether a path matches a pattern, as minimatch does for the forms this class reads.
   *
   * @param {{
   *   path: string
   *   pattern: string
   * }} params - Parameters.
   * @returns {boolean} true when it matches.
   */
  static matchesPath ({
    path,
    pattern,
  }) {
    return this.expandBraces(pattern)
      .some(it => this.matchesSegments({
        names: path.split('/'),
        segments: it.split('/'),
      }))
  }

  /**
   * Match path segments against pattern segments, where `**` spans any number of them.
   *
   * @param {{
   *   names: Array<string>
   *   segments: Array<string>
   * }} params - Parameters.
   * @returns {boolean} true when they match.
   */
  static matchesSegments ({
    names,
    segments,
  }) {
    if (segments.length === 0) {
      return names.length === 0
    }

    const [segment, ...rest] = segments

    if (segment === '**') {
      const matchesNone = this.matchesSegments({
        names,
        segments: rest,
      })
      const canSpanName = names.length > 0 && !names[0].startsWith('.')

      return matchesNone
        || (canSpanName && this.matchesSegments({
          names: names.slice(1),
          segments,
        }))
    }

    return names.length > 0
      && this.matchesSegment({
        name: names[0],
        segment,
      })
      && this.matchesSegments({
        names: names.slice(1),
        segments: rest,
      })
  }

  /**
   * Match one name against one pattern segment, where a wildcard skips a leading dot.
   *
   * @param {{
   *   name: string
   *   segment: string
   * }} params - Parameters.
   * @returns {boolean} true when it matches.
   */
  static matchesSegment ({
    name,
    segment,
  }) {
    const hidesDotName = name.startsWith('.')
      && !segment.startsWith('.')
      && WILDCARD_PATTERN.test(segment)

    return !hidesDotName
      && this.toSegmentPattern(segment)
        .test(name)
  }

  /**
   * Turn one pattern segment into a pattern for a name.
   *
   * @param {string} segment - Segment.
   * @returns {RegExp} Pattern.
   */
  static toSegmentPattern (segment) {
    const source = [...segment.matchAll(SEGMENT_PART_PATTERN)]
      .map(([part]) => this.toPatternSource(part))
      .join('')

    return new RegExp(`^${source}$`, 'u')
  }

  /**
   * Turn one part of a pattern segment into regular expression source.
   *
   * @param {string} part - A character class, a wildcard, or literal text.
   * @returns {string} Source.
   */
  static toPatternSource (part) {
    if (part.startsWith('[') && part.length > 1) {
      return `[${part.slice(1, -1)
        .replace(/^!/u, '^')
        .replace(/\\/gu, '\\\\')}]`
    }

    if (part.startsWith('*')) {
      return '[^/]*'
    }

    if (part === '?') {
      return '[^/]'
    }

    return part.replace(/[.+^${}()|[\]\\]/gu, '\\$&')
  }
}
