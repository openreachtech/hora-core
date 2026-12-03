/**
 * A version range written with comparators, such as `>=1.0.0 <2.0.0`.
 *
 * Only the grammar a package declaration uses is read: comparators joined by spaces, and
 * alternatives joined by `||`. A caret, a tilde, a wildcard or a pre-release is a range
 * this class cannot read, and a range it cannot read matches nothing.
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
    return new this({
      alternatives: this.parseAlternatives({ text }),
    })
  }

  /**
   * Pattern of one comparator.
   *
   * @returns {RegExp} Pattern with the named groups `operator` and `version`.
   */
  static get comparatorPattern () {
    return /^(?<operator>>=|<=|>|<|=)?(?<version>\d+\.\d+\.\d+)$/u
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

    return {
      operator: matched.groups.operator ?? '=',
      numbers: this.parseNumbers({ version: matched.groups.version }),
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
    if (!/^\d+\.\d+\.\d+$/u.test(version)) {
      return null
    }

    return version.split('.')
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
    const differingIndex = left.findIndex((it, index) => it !== right[index])

    if (differingIndex === -1) {
      return 0
    }

    return left[differingIndex] - right[differingIndex]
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
    const numbers = this.constructor.parseNumbers({ version })

    if (this.alternatives === null || numbers === null) {
      return false
    }

    return this.alternatives
      .some(it => it.every(comparator => this.isSatisfiedBy({ comparator, numbers })))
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
    const difference = /** @type {typeof VersionRange} */ (this.constructor)
      .compareNumbers({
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
