import path from 'node:path'

import JsonFile from './JsonFile.js'
import PackageDeclaration from './PackageDeclaration.js'

import STACK_FORMAT from './constants/STACK_FORMAT.js'

/**
 * The `hora.stack.json` of the consuming repository.
 *
 * It holds the rules of `docs/schemas/hora-stack.schema.json`, checked by hand because
 * this package has no runtime dependency to check a schema with.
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
    return new this({
      jsonFile: JsonFile.create({
        filePath: path.join(workingDirectoryPath, STACK_FORMAT.STACK_FILE_NAME),
      }),
    })
  }

  /**
   * Checks of every key the file may carry.
   *
   * @returns {Record<string, (value: unknown) => boolean>} Checks by key.
   */
  static get keyCheckHash () {
    return {
      schemaVersion: value => value === STACK_FORMAT.SCHEMA_VERSION,
      topology: value => STACK_FORMAT.TOPOLOGIES.includes(value),
      backend: value => PackageDeclaration.isName({ value }),
      frontends: value => this.isFrontendNames({ value }),
      defaultProtocol: value => PackageDeclaration.isProtocolId({ value }),
      layout: value => STACK_FORMAT.LAYOUTS.includes(value),
    }
  }

  /**
   * Tell whether a value is a non-empty list of distinct origin names.
   *
   * @param {{
   *   value: unknown
   * }} params - Parameters.
   * @returns {boolean} Whether the value is a valid list of frontends.
   */
  static isFrontendNames ({
    value,
  }) {
    const isNames = PackageDeclaration.isDistinctListOf({
      value,
      isMember: it => PackageDeclaration.isName({ value: it }),
    })

    return isNames
      && value.length > 0
  }

  /**
   * Constructor of this instance.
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
   *   hash: Record<string, any> | null
   *   problems: Array<string>
   * }} Content with no problem, or null content with the problems; null content and none without the file.
   * @public
   */
  readStack () {
    if (!this.jsonFile.isPresent()) {
      return {
        hash: null,
        problems: [],
      }
    }

    const { hash, isReadable } = this.jsonFile.loadContent()

    if (!isReadable) {
      return {
        hash: null,
        problems: [`${STACK_FORMAT.STACK_FILE_NAME} is not valid JSON`],
      }
    }

    const problems = this.collectProblems({ hash })

    return {
      hash: problems.length === 0
        ? /** @type {Record<string, any>} */ (hash)
        : null,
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
    if (!PackageDeclaration.isPlainObject({ value: hash })) {
      return [`${STACK_FORMAT.STACK_FILE_NAME} is not an object`]
    }

    const checkHash = this.Ctor.keyCheckHash

    return [
      ...Object.keys(checkHash)
        .filter(it => !Object.hasOwn(hash, it))
        .map(it => `lacks ${it}`),
      ...Object.entries(hash)
        .flatMap(([key, value]) => this.collectKeyProblems({ checkHash, key, value })),
    ]
      .map(it => `${STACK_FORMAT.STACK_FILE_NAME} ${it}`)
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
  collectKeyProblems ({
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
}
