import {
  basename,
} from 'node:path'

const INHERITED_NODE_OPTIONS_PATTERN = /(?<!\\)\$(?:NODE_OPTIONS\b|\{NODE_OPTIONS(?:\}|:?-))/u
const NPM_INHERITED_NODE_OPTIONS_PATTERN = /(?<!\\)\$\{NODE_OPTIONS\??\}/u
const HEAP_FLAG_PATTERN = /--max[-_]old[-_]space[-_]size/u
const JEST_BINARY_PATTERN = /^(?:jest|(?:.*\/)?node_modules\/(?:\.bin\/jest|jest\/bin\/jest\.js))$/u
const IN_BAND_FLAGS = [
  '--runInBand',
  '--run-in-band',
  '-i',
]
const IN_BAND_CLUSTER_PATTERN = /^-[^-ctw=]*i/u
const OWN_LIMIT_FLAGS = [
  '--maxWorkers',
  '--max-workers',
  '-w',
  '--workerIdleMemoryLimit',
  '--worker-idle-memory-limit',
  ...IN_BAND_FLAGS,
]

export default class JestLaunch {
  /**
   * Constructor.
   *
   * @param {{
   *   jestArgs: Array<string>
   *   nodeFlags: Array<string>
   * }} params - Parameters.
   */
  constructor ({
    jestArgs,
    nodeFlags,
  }) {
    this.jestArgs = jestArgs
    this.nodeFlags = nodeFlags
  }

  /**
   * Factory method.
   *
   * @param {{
   *   jestArgs: Array<string>
   *   nodeFlags: Array<string>
   * }} params - Parameters.
   * @returns {JestLaunch} Instance of this class.
   */
  static create ({
    jestArgs,
    nodeFlags,
  }) {
    return new this({
      jestArgs,
      nodeFlags,
    })
  }

  /**
   * Read how a command starts jest, when it does so in a form this class reads.
   *
   * @param {Array<string>} words - Command words, program first.
   * @returns {JestLaunch | null} Launch, or null.
   */
  static fromWords (words) {
    if (JEST_BINARY_PATTERN.test(words[0])) {
      return this.create({
        jestArgs: words.slice(1),
        nodeFlags: [],
      })
    }

    if (basename(words[0]) === 'npx' && words[1] === 'jest') {
      return this.create({
        jestArgs: words.slice(2),
        nodeFlags: [],
      })
    }

    if (basename(words[0]) !== 'node') {
      return null
    }

    const scriptIndex = words.findIndex((it, index) => index > 0 && !it.startsWith('-'))

    if (scriptIndex === -1 || !JEST_BINARY_PATTERN.test(words[scriptIndex])) {
      return null
    }

    return this.create({
      jestArgs: words.slice(scriptIndex + 1),
      nodeFlags: words.slice(1, scriptIndex),
    })
  }

  /**
   * Find the flag that runs every test in the jest parent, which jest refuses beside a worker count.
   *
   * @returns {string | null} The flag, or null.
   */
  findInBandFlag () {
    return this.jestArgs
      .filter((it, index, args) => !it.endsWith('=false') && args[index + 1] !== 'false')
      .find(it => IN_BAND_FLAGS.includes(it.split('=')[0]) || IN_BAND_CLUSTER_PATTERN.test(it))
      ?? null
  }

  /**
   * Name the first thing that keeps the added flags or heap cap from a jest command.
   *
   * @param {{
   *   nodeOptionsAssignments: Array<string>
   *   endsInComment: boolean
   *   isLast: boolean
   * }} params - Parameters.
   * @returns {string | null} The blocker, or null.
   */
  findBlocker ({
    nodeOptionsAssignments,
    endsInComment,
    isLast,
  }) {
    const ownFlag = this.jestArgs.map(it => it.split('=')[0])
      .find(it => OWN_LIMIT_FLAGS.includes(it))
    const setsOwnHeap = this.nodeFlags.some(it => HEAP_FLAG_PATTERN.test(it))
      || nodeOptionsAssignments.some(it => this.constructor.setsHeapAfterInherited({
        value: it,
        inheritedPattern: INHERITED_NODE_OPTIONS_PATTERN,
      }))
    const replacesNodeOptions = nodeOptionsAssignments
      .some(it => !INHERITED_NODE_OPTIONS_PATTERN.test(it))

    if (ownFlag) {
      return `the test script passes ${ownFlag} to jest itself, which overrides the flags run-heavy.mjs adds`
    }

    if (setsOwnHeap) {
      return 'the test script sets --max-old-space-size itself, which overrides the heap cap run-heavy.mjs adds'
    }

    if (replacesNodeOptions) {
      return 'the test script replaces NODE_OPTIONS for jest, which drops the heap cap run-heavy.mjs adds'
    }

    if (!isLast) {
      return 'jest is not the test script\'s last command, so the flags npm appends would reach another command'
    }

    if (this.jestArgs.includes('--')) {
      return 'the test script passes -- to jest, so jest would read the flags npm appends as test paths'
    }

    if (endsInComment) {
      return 'the test script ends in a comment, which swallows the flags npm appends'
    }

    return null
  }

  /**
   * Check whether an npm `node-options` value replaces NODE_OPTIONS, or sets a heap cap after the one it keeps.
   *
   * @param {string | null} value - Value, null when unset.
   * @returns {boolean} true when it does.
   */
  static replacesNodeOptions (value) {
    return value !== null
      && value !== ''
      && (!NPM_INHERITED_NODE_OPTIONS_PATTERN.test(value) || this.setsHeapAfterInherited({
        value,
        inheritedPattern: NPM_INHERITED_NODE_OPTIONS_PATTERN,
      }))
  }

  /**
   * Check whether a NODE_OPTIONS value sets a heap cap after the inherited NODE_OPTIONS, which holds the cap added.
   *
   * @param {{
   *   value: string
   *   inheritedPattern: RegExp
   * }} params - Value, and how it names the inherited NODE_OPTIONS: shell `$NODE_OPTIONS`, or npm's `${NODE_OPTIONS}`.
   * @returns {boolean} true when the last heap cap comes after the last inherited NODE_OPTIONS.
   */
  static setsHeapAfterInherited ({
    value,
    inheritedPattern,
  }) {
    const lastIndexOf = pattern => [...value.matchAll(new RegExp(pattern.source, 'gu'))]
      .at(-1)
      ?.index
      ?? -1

    return lastIndexOf(HEAP_FLAG_PATTERN) > lastIndexOf(inheritedPattern)
  }
}
