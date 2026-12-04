import STACK_FORMAT from './constants/STACK_FORMAT.js'

/**
 * A value read from a JSON file, checked against the formats of the stack files.
 */
export default class ValueValidator {
  /**
   * Constructor.
   *
   * @param {{
   *   value: unknown
   * }} params - Parameters.
   */
  constructor ({
    value,
  }) {
    this.value = value
  }

  /**
   * Factory method.
   *
   * @template {X extends typeof ValueValidator ? X : never} T, X
   * @param {{
   *   value: unknown
   * }} params - Parameters for the factory method.
   * @returns {InstanceType<T>} Instance of this class.
   * @this {T}
   * @public
   */
  static create ({
    value,
  }) {
    return new this({
      value,
    })
  }

  /**
   * get: Constructor of this instance.
   *
   * @returns {typeof ValueValidator} Constructor of this instance.
   */
  get Ctor () {
    return /** @type {typeof ValueValidator} */ (this.constructor)
  }

  /**
   * Tell whether the value is a plain object.
   *
   * @returns {boolean} Whether the value is a plain object.
   * @public
   */
  isPlainObject () {
    return typeof this.value === 'object'
      && this.value !== null
      && !Array.isArray(this.value)
  }

  /**
   * Tell whether the value is a non-empty string.
   *
   * @returns {boolean} Whether the value is a non-empty string.
   * @public
   */
  isFilledString () {
    return typeof this.value === 'string'
      && this.value !== ''
  }

  /**
   * Tell whether the value is an origin, language or skill name.
   *
   * @returns {boolean} Whether the value is a name.
   * @public
   */
  isName () {
    return typeof this.value === 'string'
      && STACK_FORMAT.NAME_PATTERN.test(this.value)
  }

  /**
   * Tell whether the value is a protocol ID such as `graphql@1`.
   *
   * @returns {boolean} Whether the value is a protocol ID.
   * @public
   */
  isProtocolId () {
    return typeof this.value === 'string'
      && STACK_FORMAT.PROTOCOL_ID_PATTERN.test(this.value)
  }

  /**
   * Tell whether the value is a repository written as `owner/name`.
   *
   * @returns {boolean} Whether the value is a repository.
   * @public
   */
  isRepository () {
    return typeof this.value === 'string'
      && STACK_FORMAT.REPOSITORY_PATTERN.test(this.value)
  }

  /**
   * Tell whether the value equals the expected one.
   *
   * @param {{
   *   expected: unknown
   * }} params - Parameters.
   * @returns {boolean} Whether the value is the expected one.
   * @public
   */
  isEqualTo ({
    expected,
  }) {
    return this.value === expected
  }

  /**
   * Tell whether the value is one of the candidates.
   *
   * @param {{
   *   candidates: Array<unknown>
   * }} params - Parameters.
   * @returns {boolean} Whether the candidates include the value.
   * @public
   */
  isOneOf ({
    candidates,
  }) {
    return candidates.includes(this.value)
  }

  /**
   * Tell whether the value is a list with at least one item.
   *
   * @returns {boolean} Whether the value is a non-empty list.
   * @public
   */
  hasItems () {
    return Array.isArray(this.value)
      && this.value.length > 0
  }

  /**
   * Tell whether the value is a list of distinct names.
   *
   * @returns {boolean} Whether the value is a list of distinct names.
   * @public
   */
  isNames () {
    const isMember = it => this.Ctor.create({ value: it })
      .isName()

    return this.isDistinctListOf({ isMember })
  }

  /**
   * Tell whether the value is a list of distinct items passing a check.
   *
   * @param {{
   *   isMember: (item: unknown) => boolean
   * }} params - Parameters.
   * @returns {boolean} Whether the value is a list of distinct valid items.
   */
  isDistinctListOf ({
    isMember,
  }) {
    return Array.isArray(this.value)
      && this.value.every(it => isMember(it))
      && this.hasDistinctItems()
  }

  /**
   * Tell whether the items of the list are distinct.
   *
   * @returns {boolean} Whether no item repeats.
   */
  hasDistinctItems () {
    const distinctItems = new Set(this.value)

    return distinctItems.size === this.value.length
  }

  /**
   * Tell whether the value is a list of distinct protocol IDs.
   *
   * @returns {boolean} Whether the value is a list of distinct protocol IDs.
   * @public
   */
  isProtocolIds () {
    const isMember = it => this.Ctor.create({ value: it })
      .isProtocolId()

    return this.isDistinctListOf({ isMember })
  }

  /**
   * Tell whether the value is an object from skill names to protocol IDs.
   *
   * @returns {boolean} Whether every key is a name and every value is a protocol ID.
   * @public
   */
  isProtocolIdMap () {
    const isEntryValue = it => this.Ctor.create({ value: it })
      .isProtocolId()

    return this.isMapOf({ isEntryValue })
  }

  /**
   * Tell whether the value is an object from names to values passing a check.
   *
   * @param {{
   *   isEntryValue: (entryValue: unknown) => boolean
   * }} params - Parameters.
   * @returns {boolean} Whether every key is a name and every value passes.
   */
  isMapOf ({
    isEntryValue,
  }) {
    const isValidEntry = ([key, entryValue]) => {
      const keyValidator = this.Ctor.create({ value: key })

      return keyValidator.isName()
        && isEntryValue(entryValue)
    }

    return this.isPlainObject()
      && Object.entries(this.value)
        .every(it => isValidEntry(it))
  }

  /**
   * Tell whether the value is an object from skill names to languages, or `any`.
   *
   * @returns {boolean} Whether every key is a name and every value is a language or `any`.
   * @public
   */
  isLanguageMap () {
    const isEntryValue = it => this.Ctor.create({ value: it })
      .isLanguageOrAny()

    return this.isMapOf({ isEntryValue })
  }

  /**
   * Tell whether the value is a language name or the `any` mark.
   *
   * @returns {boolean} Whether the value is a language or `any`.
   */
  isLanguageOrAny () {
    return this.value === STACK_FORMAT.ANY_LANGUAGE
      || this.isName()
  }

  /**
   * Collect what the value breaks, as the value of one key of a checked object.
   *
   * @param {{
   *   checkHash: Record<string, (validator: ValueValidator) => boolean>
   *   key: string
   * }} params - Parameters.
   * @returns {Array<string>} Problems.
   * @public
   */
  collectKeyProblem ({
    checkHash,
    key,
  }) {
    if (!Object.hasOwn(checkHash, key)) {
      return [`has the unknown key ${key}`]
    }

    if (checkHash[key](this)) {
      return []
    }

    return [`has an invalid ${key}`]
  }
}
