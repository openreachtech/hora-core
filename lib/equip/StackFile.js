import path from 'node:path'

import JsonFile from './JsonFile.js'
import ValueValidator from './ValueValidator.js'

import STACK_FORMAT from './constants/STACK_FORMAT.js'

/**
 * The `hora.stack.json` of the consuming repository.
 */
export default class StackFile {
  /**
   * Constructor.
   *
   * @param {{
   *   jsonFile: JsonFile
   * }} params - Parameters.
   */
  constructor ({
    jsonFile,
  }) {
    this.jsonFile = jsonFile
  }

  /**
   * Factory method.
   *
   * @template {X extends typeof StackFile ? X : never} T, X
   * @param {{
   *   workingDirectoryPath: string
   * }} params - Parameters for the factory method.
   * @returns {InstanceType<T>} Instance of this class.
   * @this {T}
   * @public
   */
  static create ({
    workingDirectoryPath,
  }) {
    const filePath = this.path.join(
      workingDirectoryPath,
      STACK_FORMAT.STACK_FILE_NAME
    )
    const jsonFile = this.createJsonFile({ filePath })

    return new this({
      jsonFile,
    })
  }

  /**
   * get: Node path module.
   *
   * @returns {typeof path} Node path module.
   */
  static get path () {
    return path
  }

  /**
   * get: Constructor of the JSON file.
   *
   * @returns {typeof JsonFile} Constructor of the JSON file.
   */
  static get JsonFileCtor () {
    return JsonFile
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
   * get: Checks of every key the file may carry.
   *
   * @returns {Record<string, (validator: ValueValidator) => boolean>} Checks by key.
   */
  static get keyCheckHash () {
    return {
      schemaVersion: validator => validator.isEqualTo({ expected: STACK_FORMAT.SCHEMA_VERSION }),
      topology: validator => validator.isOneOf({ candidates: STACK_FORMAT.TOPOLOGIES }),
      backend: validator => validator.isName(),
      frontends: validator => validator.isNames()
        && validator.hasItems(),
      defaultProtocol: validator => validator.isProtocolId(),
      layout: validator => validator.isOneOf({ candidates: STACK_FORMAT.LAYOUTS }),
    }
  }

  /**
   * Create the file of a path.
   *
   * @param {{
   *   filePath: string
   * }} params - Parameters.
   * @returns {JsonFile} File of the path.
   */
  static createJsonFile ({
    filePath,
  }) {
    return this.JsonFileCtor.create({ filePath })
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
   * get: Constructor of this instance.
   *
   * @returns {typeof StackFile} Constructor of this instance.
   */
  get Ctor () {
    return /** @type {typeof StackFile} */ (this.constructor)
  }

  /**
   * Read the file and check it against the schema rules.
   *
   * @returns {{
   *   hash: Record<string, *> | null
   *   problems: Array<string>
   * }} Content with no problem, else null content with the problems.
   * @public
   */
  readStack () {
    if (this.jsonFile.isPresent()) {
      return this.readPresentStack()
    }

    return {
      hash: null,
      problems: [],
    }
  }

  /**
   * Read the file that exists and check it against the schema rules.
   *
   * @returns {{
   *   hash: Record<string, *> | null
   *   problems: Array<string>
   * }} Content with no problem, else null content with the problems.
   */
  readPresentStack () {
    const { hash, isReadable } = this.jsonFile.loadContent()

    if (isReadable) {
      return this.checkStack({ hash })
    }

    return {
      hash: null,
      problems: [`${STACK_FORMAT.STACK_FILE_NAME} is not valid JSON`],
    }
  }

  /**
   * Check the content of the file against the schema rules.
   *
   * @param {{
   *   hash: unknown
   * }} params - Parameters.
   * @returns {{
   *   hash: Record<string, *> | null
   *   problems: Array<string>
   * }} Content with no problem, else null content with the problems.
   */
  checkStack ({
    hash,
  }) {
    const problems = this.collectProblems({ hash })

    if (problems.length === 0) {
      return {
        hash: /** @type {Record<string, *>} */ (hash),
        problems,
      }
    }

    return {
      hash: null,
      problems,
    }
  }

  /**
   * Collect what the content breaks of the schema rules.
   *
   * @param {{
   *   hash: unknown
   * }} params - Parameters.
   * @returns {Array<string>} Problems, empty when the content holds every rule.
   */
  collectProblems ({
    hash,
  }) {
    const validator = this.Ctor.createValueValidator({ value: hash })

    if (validator.isPlainObject()) {
      return this.collectObjectProblems({ hash })
    }

    return [`${STACK_FORMAT.STACK_FILE_NAME} is not an object`]
  }

  /**
   * Collect what an object breaks of the schema rules.
   *
   * @param {{
   *   hash: Record<string, unknown>
   * }} params - Parameters.
   * @returns {Array<string>} Problems, empty when the object holds every rule.
   */
  collectObjectProblems ({
    hash,
  }) {
    const checkHash = this.Ctor.keyCheckHash

    return [
      ...Object.keys(checkHash)
        .filter(it => !Object.hasOwn(hash, it))
        .map(it => `lacks ${it}`),
      ...Object.entries(hash)
        .flatMap(([key, value]) => this.collectKeyProblem({
          checkHash,
          key,
          value,
        })),
    ]
      .map(it => `${STACK_FORMAT.STACK_FILE_NAME} ${it}`)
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
}
