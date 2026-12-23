/**
 * A version range of comparators such as `>=1.0.0 <2.0.0`, which matches nothing when unreadable.
 */
export default class VersionRange {
  /**
   * Constructor.
   *
   * @param {{
   *   alternatives: Array<Array<VersionComparator>> | null
   * }} params - Parameters.
   */
  constructor ({
    alternatives,
  }) {
    this.alternatives = alternatives
  }

  /**
   * Factory method.
   *
   * @template {X extends typeof VersionRange ? X : never} T, X
   * @param {{
   *   text: string
   * }} params - Parameters for the factory method.
   * @returns {InstanceType<T>} Instance of this class.
   * @this {T}
   * @public
   */
  static create ({
    text,
  }) {
    const alternatives = this.parseAlternatives({ text })

    return new this({
      alternatives,
    })
  }

  /**
   * get: Pattern of a plain version, whose numbers lead with no zero and whose build metadata is optional.
   *
   * @returns {RegExp} Pattern of a plain version.
   */
  static get versionPattern () {
    return /^(?:0|[1-9]\d*)(?:\.(?:0|[1-9]\d*)){2}(?:\+[\dA-Za-z-]+(?:\.[\dA-Za-z-]+)*)?$/u
  }

  /**
   * get: Pattern of one comparator with the named groups `operator` and `version`.
   *
   * @returns {RegExp} Pattern of one comparator.
   */
  static get comparatorPattern () {
    return /^(?<operator>>=|<=|>|<|=)?(?<version>(?:0|[1-9]\d*)(?:\.(?:0|[1-9]\d*)){2}(?:\+[\dA-Za-z-]+(?:\.[\dA-Za-z-]+)*)?)$/u
  }

  /**
   * Parse the alternatives of a range.
   *
   * @param {{
   *   text: string
   * }} params - Parameters.
   * @returns {Array<Array<VersionComparator>> | null} Alternatives, or null when unreadable.
   */
  static parseAlternatives ({
    text,
  }) {
    const alternatives = text.split('||')
      .map(it => this.parseComparators({ text: it }))

    if (alternatives.includes(null)) {
      return null
    }

    return alternatives
  }

  /**
   * Parse the comparators of one alternative.
   *
   * @param {{
   *   text: string
   * }} params - Parameters.
   * @returns {Array<VersionComparator> | null} Comparators, or null when unreadable.
   */
  static parseComparators ({
    text,
  }) {
    const tokens = text.split(/\s+/u)
      .filter(it => it !== '')
    const comparators = tokens.map(it => this.parseComparator({ token: it }))

    if (tokens.length === 0 || comparators.includes(null)) {
      return null
    }

    return comparators
  }

  /**
   * Parse one comparator.
   *
   * @param {{
   *   token: string
   * }} params - Parameters.
   * @returns {VersionComparator | null} Comparator, or null when unreadable.
   */
  static parseComparator ({
    token,
  }) {
    const matched = token.match(this.comparatorPattern)

    if (!matched) {
      return null
    }

    const {
      operator = '=',
      version,
    } = matched.groups
    const numbers = this.parseNumbers({ version })

    return {
      operator,
      numbers,
    }
  }

  /**
   * Parse the three numbers of a version.
   *
   * @param {{
   *   version: string
   * }} params - Parameters.
   * @returns {Array<number> | null} Major, minor and patch, or null when not a plain version.
   * @public
   */
  static parseNumbers ({
    version,
  }) {
    if (!this.versionPattern.test(version)) {
      return null
    }

    const [plainVersion] = version.split('+')

    return plainVersion.split('.')
      .map(it => Number(it))
  }

  /**
   * Compare two versions.
   *
   * @param {{
   *   left: Array<number>
   *   right: Array<number>
   * }} params - Parameters.
   * @returns {number} Negative, zero or positive as left is below, equal to or above right.
   */
  static compareNumbers ({
    left,
    right,
  }) {
    const [leftMajor, leftMinor, leftPatch] = left
    const [rightMajor, rightMinor, rightPatch] = right
    const [firstDifference = 0] = [
      leftMajor - rightMajor,
      leftMinor - rightMinor,
      leftPatch - rightPatch,
    ]
      .filter(it => it !== 0)

    return firstDifference
  }

  /**
   * get: Constructor of this instance.
   *
   * @returns {typeof VersionRange} Constructor of this instance.
   */
  get Ctor () {
    return /** @type {typeof VersionRange} */ (this.constructor)
  }

  /**
   * Tell whether the range could be read.
   *
   * @returns {boolean} Whether the range is readable.
   * @public
   */
  isReadable () {
    return this.alternatives !== null
  }

  /**
   * Tell whether a version is inside the range.
   *
   * @param {{
   *   version: string
   * }} params - Parameters.
   * @returns {boolean} Whether the version satisfies one alternative.
   * @public
   */
  includesVersion ({
    version,
  }) {
    const numbers = this.Ctor.parseNumbers({ version })

    if (this.alternatives === null || numbers === null) {
      return false
    }

    return this.alternatives
      .some(it => it
        .every(comparator => this.isSatisfiedBy({ comparator, numbers })))
  }

  /**
   * Tell whether a version satisfies one comparator.
   *
   * @param {{
   *   comparator: VersionComparator
   *   numbers: Array<number>
   * }} params - Parameters.
   * @returns {boolean} Whether the comparator holds.
   */
  isSatisfiedBy ({
    comparator,
    numbers,
  }) {
    const difference = this.Ctor.compareNumbers({
      left: numbers,
      right: comparator.numbers,
    })

    return {
      '>=': difference >= 0,
      '<=': difference <= 0,
      '>': difference > 0,
      '<': difference < 0,
      '=': difference === 0,
    }[comparator.operator]
  }
}

/**
 * @typedef {{
 *   operator: string
 *   numbers: Array<number>
 * }} VersionComparator
 */
