import ValueValidator from './ValueValidator.js'
import VersionRange from './VersionRange.js'

import STACK_FORMAT from './constants/STACK_FORMAT.js'

/**
 * The declaration a skill package ships as `dist/hora-package.json`.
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
   * get: Constructor of the value validator.
   *
   * @returns {typeof ValueValidator} Constructor of the value validator.
   */
  static get ValueValidatorCtor () {
    return ValueValidator
  }

  /**
   * get: Constructor of the version range.
   *
   * @returns {typeof VersionRange} Constructor of the version range.
   */
  static get VersionRangeCtor () {
    return VersionRange
  }

  /**
   * get: Keys every kind may carry.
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
   * get: Keys the `requires` object of an origin may carry.
   *
   * @returns {Array<string>} Key names.
   */
  static get requiresKeys () {
    return [
      'datastores',
      'jobs',
    ]
  }

  /**
   * get: Keys each kind must carry.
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
   * get: Checks of the keys each kind may carry beyond the common ones.
   *
   * @returns {Record<string, Record<string, (validator: ValueValidator) => boolean>>} Checks by kind and key.
   */
  static get kindCheckHash () {
    return {
      origin: {
        name: validator => validator.isName(),
        displayName: validator => validator.isFilledString(),
        role: validator => validator.isOneOf({ candidates: STACK_FORMAT.ROLES }),
        language: validator => validator.isName(),
        serves: validator => validator.isProtocolIds(),
        consumes: validator => validator.isProtocolIds(),
        defaultProtocol: validator => validator.isProtocolId(),
        template: validator => this.isTemplate({ validator }),
        requires: validator => this.isRequires({ validator }),
      },
      protocol: {
        protocols: validator => validator.isProtocolIds()
          && validator.hasItems(),
        skillProtocols: validator => validator.isProtocolIdMap(),
      },
      language: {
        language: validator => validator.isName(),
      },
      principles: {
        skillLanguages: validator => validator.isLanguageMap(),
      },
    }
  }

  /**
   * Create the validator of one value.
   *
   * @param {{
   *   value: unknown
   * }} params - Parameters.
   * @returns {ValueValidator} Validator of the value.
   */
  static createValueValidator ({
    value,
  }) {
    return this.ValueValidatorCtor.create({ value })
  }

  /**
   * Create the range read from a text.
   *
   * @param {{
   *   text: string
   * }} params - Parameters.
   * @returns {VersionRange} Range of the text.
   */
  static createVersionRange ({
    text,
  }) {
    return this.VersionRangeCtor.create({ text })
  }

  /**
   * Tell whether a value is a template, or null for an origin that adopts a repository.
   *
   * @param {{
   *   validator: ValueValidator
   * }} params - Parameters.
   * @returns {boolean} Whether the value is a valid template.
   */
  static isTemplate ({
    validator,
  }) {
    if (validator.isEqualTo({ expected: null })) {
      return true
    }

    return validator.isPlainObject()
      && this.isTemplateHash({ hash: validator.value })
  }

  /**
   * Tell whether an object is a template of a repository and the tags it may be cut from.
   *
   * @param {{
   *   hash: Record<string, unknown>
   * }} params - Parameters.
   * @returns {boolean} Whether the object holds a readable repository and tag range.
   */
  static isTemplateHash ({
    hash,
  }) {
    const keyText = Object.keys(hash)
      .toSorted()
      .join()
    const repositoryValidator = this.createValueValidator({ value: hash.repository })
    const tagsValidator = this.createValueValidator({ value: hash.tags })

    return keyText === 'repository,tags'
      && repositoryValidator.isRepository()
      && tagsValidator.isFilledString()
      && this.isReadableRange({ text: hash.tags })
  }

  /**
   * Tell whether a text is a version range that can be read.
   *
   * @param {{
   *   text: string
   * }} params - Parameters.
   * @returns {boolean} Whether the range can be read.
   */
  static isReadableRange ({
    text,
  }) {
    const versionRange = this.createVersionRange({ text })

    return versionRange.isReadable()
  }

  /**
   * Tell whether a value is the `requires` object of an origin.
   *
   * @param {{
   *   validator: ValueValidator
   * }} params - Parameters.
   * @returns {boolean} Whether the value is a valid `requires` object.
   */
  static isRequires ({
    validator,
  }) {
    return validator.isPlainObject()
      && this.isRequiresHash({ hash: validator.value })
  }

  /**
   * Tell whether an object holds only the known keys of `requires`, each with a valid value.
   *
   * @param {{
   *   hash: Record<string, unknown>
   * }} params - Parameters.
   * @returns {boolean} Whether the object is a valid `requires` object.
   */
  static isRequiresHash ({
    hash,
  }) {
    const { datastores = [], jobs = 'none' } = hash
    const hasOnlyKnownKeys = Object.keys(hash)
      .every(it => this.requiresKeys.includes(it))
    const datastoresValidator = this.createValueValidator({ value: datastores })
    const jobsValidator = this.createValueValidator({ value: jobs })

    return hasOnlyKnownKeys
      && datastoresValidator.isNames()
      && jobsValidator.isName()
  }

  /**
   * get: Constructor of this instance.
   *
   * @returns {typeof PackageDeclaration} Constructor of this instance.
   */
  get Ctor () {
    return /** @type {typeof PackageDeclaration} */ (this.constructor)
  }

  /**
   * get: The declared kind.
   *
   * @returns {string | null} Kind, or null when the declaration is not an object.
   */
  get kind () {
    return this.hash?.kind
      ?? null
  }

  /**
   * get: The declared range of hora-core versions.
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
    const validator = this.Ctor.createValueValidator({ value: this.hash })

    if (validator.isPlainObject()) {
      return this.collectObjectProblems()
    }

    return ['is not an object']
  }

  /**
   * Collect what an object declaration breaks of the schema rules.
   *
   * @returns {Array<string>} Problems, empty when the declaration holds every rule.
   */
  collectObjectProblems () {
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
      .flatMap(([key, value]) => this.collectKeyProblem({
        checkHash,
        key,
        value,
      }))
      .concat(this.collectHoraKitProblems())
  }

  /**
   * Collect what one key breaks.
   *
   * @param {{
   *   checkHash: Record<string, (validator: ValueValidator) => boolean>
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
    const validator = this.Ctor.createValueValidator({ value })

    return validator.collectKeyProblem({
      checkHash,
      key,
    })
  }

  /**
   * Collect the problem of an empty `horaKit`.
   *
   * @returns {Array<string>} Problems.
   */
  collectHoraKitProblems () {
    const hasHoraKit = 'horaKit' in this.hash
    const validator = this.Ctor.createValueValidator({ value: this.hash.horaKit })

    if (!hasHoraKit) {
      return []
    }

    if (validator.isFilledString()) {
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

    const candidates = this.collectDefaultProtocolCandidates()

    if (candidates.includes(defaultProtocol)) {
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
  decideDefaultProtocol () {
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
    const candidateHash = {
      backend: serves,
      frontend: consumes,
      fullstack: [...serves, ...consumes],
    }

    return candidateHash[this.hash.role]
      ?? []
  }
}
