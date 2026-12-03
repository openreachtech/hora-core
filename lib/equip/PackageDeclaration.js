import VersionRange from './VersionRange.js'

import STACK_FORMAT from './constants/STACK_FORMAT.js'

/**
 * The declaration a skill package ships as `dist/hora-package.json`.
 *
 * It holds the rules of `docs/schemas/hora-package.schema.json`, checked by hand because
 * this package has no runtime dependency to check a schema with.
 */
export default class PackageDeclaration {
  /**
   * Constructor.
   *
   * @param {{
   *   hash: unknown
   * }} params - Parameters.
   */
  constructor ({
    hash,
  }) {
    this.hash = hash
  }

  /**
   * Factory method.
   *
   * @template {X extends typeof PackageDeclaration ? X : never} T, X
   * @param {{
   *   hash: unknown
   * }} params - Parameters for the factory method.
   * @returns {InstanceType<T>} Instance of this class.
   * @this {T}
   * @public
   */
  static create ({
    hash,
  }) {
    return new this({
      hash,
    })
  }

  /**
   * Keys every kind may carry.
   *
   * @returns {Array<string>} Key names.
   */
  static get commonKeys () {
    return [
      'schemaVersion',
      'kind',
      'horaKit',
    ]
  }

  /**
   * Keys each kind must carry.
   *
   * @returns {Record<string, Array<string>>} Required keys by kind.
   */
  static get requiredKeyHash () {
    return {
      origin: ['name', 'role', 'language', 'template', 'horaKit'],
      protocol: ['protocols', 'skillProtocols'],
      language: ['language'],
      principles: ['skillLanguages'],
    }
  }

  /**
   * Checks of the keys each kind may carry beyond the common ones.
   *
   * @returns {Record<string, Record<string, (value: unknown) => boolean>>} Checks by kind and key.
   */
  static get kindCheckHash () {
    return {
      origin: {
        name: value => this.isName({ value }),
        displayName: value => this.isFilledString({ value }),
        role: value => STACK_FORMAT.ROLES.includes(value),
        language: value => this.isName({ value }),
        serves: value => this.isProtocolIds({ value }),
        consumes: value => this.isProtocolIds({ value }),
        defaultProtocol: value => this.isProtocolId({ value }),
        template: value => this.isTemplate({ value }),
        requires: value => this.isRequires({ value }),
      },
      protocol: {
        protocols: value => this.isProtocolIds({ value }) && value.length > 0,
        skillProtocols: value => this.isMapOf({
          value,
          isValue: it => this.isProtocolId({ value: it }),
        }),
      },
      language: {
        language: value => this.isName({ value }),
      },
      principles: {
        skillLanguages: value => this.isMapOf({
          value,
          isValue: it => it === STACK_FORMAT.ANY_LANGUAGE || this.isName({ value: it }),
        }),
      },
    }
  }

  /**
   * Tell whether a value is a plain object.
   *
   * @param {{
   *   value: unknown
   * }} params - Parameters.
   * @returns {boolean} Whether the value is a plain object.
   * @public
   */
  static isPlainObject ({
    value,
  }) {
    return typeof value === 'object'
      && value !== null
      && !Array.isArray(value)
  }

  /**
   * Tell whether a value is a non-empty string.
   *
   * @param {{
   *   value: unknown
   * }} params - Parameters.
   * @returns {boolean} Whether the value is a non-empty string.
   */
  static isFilledString ({
    value,
  }) {
    return typeof value === 'string'
      && value !== ''
  }

  /**
   * Tell whether a value is an origin, language or skill name.
   *
   * @param {{
   *   value: unknown
   * }} params - Parameters.
   * @returns {boolean} Whether the value is a name.
   */
  static isName ({
    value,
  }) {
    return typeof value === 'string'
      && STACK_FORMAT.NAME_PATTERN.test(value)
  }

  /**
   * Tell whether a value is a protocol ID such as `graphql@1`.
   *
   * @param {{
   *   value: unknown
   * }} params - Parameters.
   * @returns {boolean} Whether the value is a protocol ID.
   */
  static isProtocolId ({
    value,
  }) {
    return typeof value === 'string'
      && STACK_FORMAT.PROTOCOL_ID_PATTERN.test(value)
  }

  /**
   * Tell whether a value is a list of distinct items passing a check.
   *
   * @param {{
   *   value: unknown
   *   isMember: (item: unknown) => boolean
   * }} params - Parameters.
   * @returns {boolean} Whether the value is a list of distinct valid items.
   */
  static isDistinctListOf ({
    value,
    isMember,
  }) {
    return Array.isArray(value)
      && value.every(it => isMember(it))
      && new Set(value).size === value.length
  }

  /**
   * Tell whether a value is a list of distinct protocol IDs.
   *
   * @param {{
   *   value: unknown
   * }} params - Parameters.
   * @returns {boolean} Whether the value is a list of distinct protocol IDs.
   */
  static isProtocolIds ({
    value,
  }) {
    return this.isDistinctListOf({
      value,
      isMember: it => this.isProtocolId({ value: it }),
    })
  }

  /**
   * Tell whether a value is an object from skill names to values passing a check.
   *
   * @param {{
   *   value: unknown
   *   isValue: (entry: unknown) => boolean
   * }} params - Parameters.
   * @returns {boolean} Whether every key is a name and every value passes.
   */
  static isMapOf ({
    value,
    isValue,
  }) {
    return this.isPlainObject({ value })
      && Object.entries(value)
        .every(([key, entry]) => this.isName({ value: key }) && isValue(entry))
  }

  /**
   * Tell whether a value is a template, or null for an origin that adopts a repository.
   *
   * @param {{
   *   value: unknown
   * }} params - Parameters.
   * @returns {boolean} Whether the value is a valid template.
   */
  static isTemplate ({
    value,
  }) {
    if (value === null) {
      return true
    }

    if (!this.isPlainObject({ value })) {
      return false
    }

    const keys = Object.keys(value)
      .toSorted()
      .join()

    return keys === 'repository,tags'
      && this.isRepository({ value: value.repository })
      && this.isFilledString({ value: value.tags })
      && VersionRange.create({ text: value.tags })
        .isReadable()
  }

  /**
   * Tell whether a value is a repository written as `owner/name`.
   *
   * @param {{
   *   value: unknown
   * }} params - Parameters.
   * @returns {boolean} Whether the value is a repository.
   */
  static isRepository ({
    value,
  }) {
    return typeof value === 'string'
      && STACK_FORMAT.REPOSITORY_PATTERN.test(value)
  }

  /**
   * Tell whether a value is the `requires` object of an origin.
   *
   * @param {{
   *   value: unknown
   * }} params - Parameters.
   * @returns {boolean} Whether the value is a valid `requires` object.
   */
  static isRequires ({
    value,
  }) {
    if (!this.isPlainObject({ value })) {
      return false
    }

    const { datastores = [], jobs = 'none' } = value
    const isKnownKeys = Object.keys(value)
      .every(it => ['datastores', 'jobs'].includes(it))
    const isDatastoresValid = this.isDistinctListOf({
      value: datastores,
      isMember: it => this.isName({ value: it }),
    })

    return isKnownKeys
      && isDatastoresValid
      && this.isName({ value: jobs })
  }

  /**
   * Constructor of this instance.
   *
   * @returns {typeof PackageDeclaration} Constructor of this instance.
   */
  get Ctor () {
    return /** @type {typeof PackageDeclaration} */ (this.constructor)
  }

  /**
   * The declared kind.
   *
   * @returns {string | null} Kind, or null when the declaration is not an object.
   */
  get kind () {
    return this.hash?.kind
      ?? null
  }

  /**
   * The declared range of hora-core versions.
   *
   * @returns {string | null} Range, or null when none is declared.
   */
  get horaKitRange () {
    return this.hash?.horaKit
      ?? null
  }

  /**
   * Collect what the declaration breaks of the schema rules.
   *
   * @returns {Array<string>} Problems, empty when the declaration holds every rule.
   * @public
   */
  collectProblems () {
    if (!this.Ctor.isPlainObject({ value: this.hash })) {
      return ['is not an object']
    }

    if (this.hash.schemaVersion !== STACK_FORMAT.SCHEMA_VERSION) {
      return [`has schemaVersion ${this.hash.schemaVersion}, and ${STACK_FORMAT.SCHEMA_VERSION} is the one read`]
    }

    if (!STACK_FORMAT.PACKAGE_KINDS.includes(this.kind)) {
      return [`has the unknown kind ${this.kind}`]
    }

    const keyProblems = [
      ...this.collectMissingKeyProblems(),
      ...this.collectKeyProblems(),
    ]

    if (keyProblems.length > 0) {
      return keyProblems
    }

    return this.collectDefaultProtocolProblems()
  }

  /**
   * Collect the keys the kind requires and the declaration lacks.
   *
   * @returns {Array<string>} Problems.
   */
  collectMissingKeyProblems () {
    return this.Ctor.requiredKeyHash[this.kind]
      .filter(it => !(it in this.hash))
      .map(it => `lacks ${it}`)
  }

  /**
   * Collect the keys that are unknown or hold an invalid value.
   *
   * @returns {Array<string>} Problems.
   */
  collectKeyProblems () {
    const checkHash = this.Ctor.kindCheckHash[this.kind]

    return Object.entries(this.hash)
      .filter(([key]) => !this.Ctor.commonKeys.includes(key))
      .flatMap(([key, value]) => this.collectKeyProblem({ checkHash, key, value }))
      .concat(this.collectHoraKitProblems())
  }

  /**
   * Collect what one key breaks.
   *
   * @param {{
   *   checkHash: Record<string, (value: unknown) => boolean>
   *   key: string
   *   value: unknown
   * }} params - Parameters.
   * @returns {Array<string>} Problems.
   */
  collectKeyProblem ({
    checkHash,
    key,
    value,
  }) {
    if (!Object.hasOwn(checkHash, key)) {
      return [`has the unknown key ${key}`]
    }

    if (checkHash[key](value)) {
      return []
    }

    return [`has an invalid ${key}`]
  }

  /**
   * Collect the problem of an empty `horaKit`.
   *
   * @returns {Array<string>} Problems.
   */
  collectHoraKitProblems () {
    if (!('horaKit' in this.hash) || this.Ctor.isFilledString({ value: this.hash.horaKit })) {
      return []
    }

    return ['has an invalid horaKit']
  }

  /**
   * Collect the problem of a default protocol the origin does not serve or consume.
   *
   * @returns {Array<string>} Problems.
   */
  collectDefaultProtocolProblems () {
    const { defaultProtocol = null } = this.hash

    if (this.kind !== 'origin' || defaultProtocol === null) {
      return []
    }

    if (this.collectDefaultProtocolCandidates()
      .includes(defaultProtocol)) {
      return []
    }

    return [`has the defaultProtocol ${defaultProtocol}, which its ${this.hash.role} role does not offer`]
  }

  /**
   * Extract the protocol a project without `hora.stack.json` gets from this origin.
   *
   * @returns {string | null} Declared default, else the first protocol its role offers, else null.
   * @public
   */
  extractDefaultProtocol () {
    const [firstCandidate = null] = this.collectDefaultProtocolCandidates()

    return this.hash.defaultProtocol
      ?? firstCandidate
  }

  /**
   * Collect the protocols the origin's role allows as its default.
   *
   * @returns {Array<unknown>} Protocol IDs.
   */
  collectDefaultProtocolCandidates () {
    const { serves = [], consumes = [] } = this.hash

    return {
      backend: serves,
      frontend: consumes,
      fullstack: [...serves, ...consumes],
    }[this.hash.role] ?? []
  }
}
