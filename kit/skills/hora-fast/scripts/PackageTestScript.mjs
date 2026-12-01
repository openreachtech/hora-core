import {
  basename,
} from 'node:path'

const COMMAND_SEPARATOR = /&&|\|\||[;|\n]/u
const ASSIGNMENT_PATTERN = /^[A-Za-z_]\w*=/u
const INHERITED_NODE_OPTIONS_PATTERN = /\$\{?NODE_OPTIONS\b/u
const OWN_LIMIT_FLAGS = [
  '--maxWorkers',
  '--max-workers',
  '-w',
  '--workerIdleMemoryLimit',
  '--worker-idle-memory-limit',
  '--runInBand',
  '--run-in-band',
  '-i',
]
const SHELL_PROGRAMS = [
  'sh',
  'bash',
  'zsh',
]
const RUN_SUBCOMMANDS = [
  'run',
  'run-script',
]
const COMMAND_PREFIXES = [
  'exec',
  'command',
]
const MAX_DEPTH = 3
const NO_JEST = {
  runsJest: false,
  blocker: null,
}

export default class PackageTestScript {
  /**
   * Constructor.
   *
   * @param {{
   *   scripts: Record<string, string>
   *   readFile: (filePath: string) => string | null
   * }} params - Parameters.
   */
  constructor ({
    scripts,
    readFile,
  }) {
    this.scripts = scripts
    this.readFile = readFile
  }

  /**
   * Factory method.
   *
   * @param {{
   *   scripts: Record<string, string>
   *   readFile: (filePath: string) => string | null
   * }} params - Parameters.
   * @returns {PackageTestScript} Instance of this class.
   */
  static create ({
    scripts,
    readFile,
  }) {
    return new this({
      scripts,
      readFile,
    })
  }

  /**
   * Tell whether the test script runs jest, and what keeps the added limits from reaching it.
   *
   * @returns {{ runsJest: boolean, blocker: string | null }} Result.
   */
  inspect () {
    return this.inspectText({
      text: this.scripts.test ?? '',
      depth: 0,
    })
  }

  /**
   * Inspect a script or a shell file, one command at a time.
   *
   * @param {{
   *   text: string
   *   depth: number
   * }} params - Parameters.
   * @returns {{ runsJest: boolean, blocker: string | null }} Result.
   */
  inspectText ({
    text,
    depth,
  }) {
    const commands = this.splitCommands(text)
    const findings = commands.map((command, index) => this.inspectCommand({
      command,
      isLast: index === commands.length - 1,
      isNodeOptionsReplaced: this.replacesNodeOptionsBefore({
        commands,
        index,
      }),
      depth,
    }))

    return findings.find(it => it.blocker !== null)
      ?? findings.find(it => it.runsJest)
      ?? NO_JEST
  }

  /**
   * Split a script into commands, dropping comments.
   *
   * @param {string} text - Script text.
   * @returns {Array<{ raw: string, words: Array<string> }>} Commands.
   */
  splitCommands (text) {
    return text.split('\n')
      .map(line => line.replace(/(^|\s)#.*$/u, '$1'))
      .join('\n')
      .split(COMMAND_SEPARATOR)
      .map(it => it.trim())
      .filter(it => it !== '')
      .map(raw => ({
        raw,
        words: raw.split(/\s+/u)
          .map(word => word.replace(/^["']|["']$/gu, '')),
      }))
  }

  /**
   * Check whether an earlier command exported NODE_OPTIONS without the inherited value.
   *
   * @param {{
   *   commands: Array<{ raw: string, words: Array<string> }>
   *   index: number
   * }} params - Parameters.
   * @returns {boolean} true when the last such export drops it.
   */
  replacesNodeOptionsBefore ({
    commands,
    index,
  }) {
    const lastExport = commands.slice(0, index)
      .filter(it => it.words[0] === 'export')
      .filter(it => it.words.some(word => word.startsWith('NODE_OPTIONS=')))
      .at(-1)

    if (!lastExport) {
      return false
    }

    return !INHERITED_NODE_OPTIONS_PATTERN.test(lastExport.raw)
  }

  /**
   * Inspect one command: jest itself, a shell file, or another npm script.
   *
   * @param {{
   *   command: { raw: string, words: Array<string> }
   *   isLast: boolean
   *   isNodeOptionsReplaced: boolean
   *   depth: number
   * }} params - Parameters.
   * @returns {{ runsJest: boolean, blocker: string | null }} Result.
   */
  inspectCommand ({
    command,
    isLast,
    isNodeOptionsReplaced,
    depth,
  }) {
    const programIndex = command.words.findIndex(it => !ASSIGNMENT_PATTERN.test(it))

    if (programIndex === -1) {
      return NO_JEST
    }

    const words = this.dropPrefixes(command.words.slice(programIndex))

    if (words.length === 0) {
      return NO_JEST
    }

    const program = basename(words[0])

    if (program === 'jest' || (program === 'npx' && words[1] === 'jest')) {
      return this.inspectJest({
        jestArgs: words.slice(program === 'jest'
          ? 1
          : 2),
        assignments: command.words.slice(0, programIndex),
        raw: command.raw,
        isLast,
        isNodeOptionsReplaced,
      })
    }

    if (depth >= MAX_DEPTH) {
      return NO_JEST
    }

    return this.inspectIndirection({
      words,
      depth,
    })
  }

  /**
   * Drop the shell builtins that run the next word as the command.
   *
   * @param {Array<string>} words - Command words.
   * @returns {Array<string>} Words from the real program on.
   */
  dropPrefixes (words) {
    const programIndex = words.findIndex(it => !COMMAND_PREFIXES.includes(it))

    return programIndex === -1
      ? []
      : words.slice(programIndex)
  }

  /**
   * Inspect a jest command for what overrides the flags or the heap cap added to it.
   *
   * @param {{
   *   jestArgs: Array<string>
   *   assignments: Array<string>
   *   raw: string
   *   isLast: boolean
   *   isNodeOptionsReplaced: boolean
   * }} params - Parameters.
   * @returns {{ runsJest: boolean, blocker: string | null }} Result.
   */
  inspectJest ({
    jestArgs,
    assignments,
    raw,
    isLast,
    isNodeOptionsReplaced,
  }) {
    const ownFlag = jestArgs.map(it => it.split('=')[0])
      .find(it => OWN_LIMIT_FLAGS.includes(it))
    const setsNodeOptions = assignments.some(it => it.startsWith('NODE_OPTIONS='))
    const keepsInheritedNodeOptions = INHERITED_NODE_OPTIONS_PATTERN.test(raw)
    const replacesNodeOptions = isNodeOptionsReplaced
      || (setsNodeOptions && !keepsInheritedNodeOptions)

    if (ownFlag) {
      return {
        runsJest: true,
        blocker: `the test script passes ${ownFlag} to jest itself, which overrides the flags run-heavy.mjs adds`,
      }
    }

    if (replacesNodeOptions) {
      return {
        runsJest: true,
        blocker: 'the test script replaces NODE_OPTIONS for jest, which drops the heap cap run-heavy.mjs adds',
      }
    }

    if (!isLast) {
      return {
        runsJest: true,
        blocker: 'jest is not the test script\'s last command, so the flags npm appends would reach another command',
      }
    }

    return {
      runsJest: true,
      blocker: null,
    }
  }

  /**
   * Follow a shell file or another npm script, which the flags npm appends cannot pass through.
   *
   * @param {{
   *   words: Array<string>
   *   depth: number
   * }} params - Parameters.
   * @returns {{ runsJest: boolean, blocker: string | null }} Result.
   */
  inspectIndirection ({
    words,
    depth,
  }) {
    const shellFile = this.findShellFile(words)
    const scriptName = this.findNpmScriptName(words)
    const through = shellFile ?? (scriptName && `npm run ${scriptName}`)
    const text = shellFile
      ? this.readFile(shellFile.replace(/^\.\//u, ''))
      : this.scripts[scriptName]

    if (!through || typeof text !== 'string') {
      return NO_JEST
    }

    const isJestInside = this.inspectText({
      text,
      depth: depth + 1,
    })
      .runsJest

    if (!isJestInside) {
      return NO_JEST
    }

    return {
      runsJest: true,
      blocker: `npm test reaches jest through ${through}, where the flags run-heavy.mjs adds cannot follow`,
    }
  }

  /**
   * Find the shell file a command runs.
   *
   * @param {Array<string>} words - Command words, program first.
   * @returns {string | null} The file as the command names it, or null.
   */
  findShellFile (words) {
    if (SHELL_PROGRAMS.includes(basename(words[0]))) {
      return words.slice(1)
        .find(it => !it.startsWith('-'))
        ?? null
    }

    if (words[0].startsWith('./') || words[0].endsWith('.sh')) {
      return words[0]
    }

    return null
  }

  /**
   * Find the npm script a command runs with `npm run`.
   *
   * @param {Array<string>} words - Command words, program first.
   * @returns {string | null} The script name, or null.
   */
  findNpmScriptName (words) {
    if (basename(words[0]) !== 'npm' || !RUN_SUBCOMMANDS.includes(words[1])) {
      return null
    }

    return words.slice(2)
      .find(it => !it.startsWith('-'))
      ?? null
  }
}
