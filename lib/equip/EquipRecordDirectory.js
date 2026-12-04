import fs from 'node:fs'
import path from 'node:path'

import JsonFile from './JsonFile.js'

import STACK_FORMAT from './constants/STACK_FORMAT.js'

/**
 * The records every installer leaves in `.hora/` of the consuming repository.
 */
export default class EquipRecordDirectory {
  /**
   * Constructor.
   *
   * @param {{
   *   recordHash: Record<string, unknown>
   * }} params - Parameters.
   */
  constructor ({
    recordHash,
  }) {
    this.recordHash = recordHash
  }

  /**
   * Factory method.
   *
   * @template {X extends typeof EquipRecordDirectory ? X : never} T, X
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
    const directoryPath = this.path.join(
      workingDirectoryPath,
      STACK_FORMAT.EQUIP_RECORD_DIRECTORY
    )
    const recordHash = this.loadRecordHash({ directoryPath })

    return new this({
      recordHash,
    })
  }

  /**
   * get: Node file system module.
   *
   * @returns {typeof fs} Node file system module.
   */
  static get fs () {
    return fs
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
   * Create the JSON file of a record.
   *
   * @param {{
   *   filePath: string
   * }} params - Parameters.
   * @returns {JsonFile} JSON file of the record.
   */
  static createJsonFile ({
    filePath,
  }) {
    return this.JsonFileCtor.create({
      filePath,
    })
  }

  /**
   * Load every record of a directory by record name.
   *
   * @param {{
   *   directoryPath: string
   * }} params - Parameters.
   * @returns {Record<string, unknown>} Record content by file name without `.json`.
   */
  static loadRecordHash ({
    directoryPath,
  }) {
    if (!this.fs.existsSync(directoryPath)) {
      return {}
    }

    const recordEntries = this.fs.readdirSync(directoryPath)
      .filter(it => it.endsWith('.json'))
      .map(it => this.loadRecordEntry({
        directoryPath,
        fileName: it,
      }))

    return Object.fromEntries(recordEntries)
  }

  /**
   * Load one record file as a record name and its content.
   *
   * @param {{
   *   directoryPath: string
   *   fileName: string
   * }} params - Parameters.
   * @returns {[string, unknown]} Record name without `.json`, and the content.
   */
  static loadRecordEntry ({
    directoryPath,
    fileName,
  }) {
    const recordName = this.path.basename(
      fileName,
      '.json'
    )
    const filePath = this.path.join(
      directoryPath,
      fileName
    )
    const { hash } = this.createJsonFile({ filePath })
      .loadContent()

    return [recordName, hash]
  }

  /**
   * Pick the strings of a list.
   *
   * @param {{
   *   value: unknown
   * }} params - Parameters.
   * @returns {Array<string>} Strings, empty when the value is not a list.
   */
  static pickStrings ({
    value,
  }) {
    if (!Array.isArray(value)) {
      return []
    }

    return value.filter(it => typeof it === 'string')
  }

  /**
   * Pick the names one installation lists.
   *
   * @param {{
   *   installation: unknown
   * }} params - Parameters.
   * @returns {Array<string>} Skill names and entry names.
   */
  static pickNames ({
    installation,
  }) {
    return [
      ...this.pickStrings({ value: installation?.skillNames }),
      ...this.pickStrings({ value: installation?.entryNames }),
    ]
  }

  /**
   * get: Constructor of this instance.
   *
   * @returns {typeof EquipRecordDirectory} Constructor of this instance.
   */
  get Ctor () {
    return /** @type {typeof EquipRecordDirectory} */ (this.constructor)
  }

  /**
   * Collect the names one record holds.
   *
   * @param {{
   *   recordName: string
   * }} params - Parameters.
   * @returns {Array<string>} Names every installation of the record wrote.
   */
  collectNames ({
    recordName,
  }) {
    return this.collectInstallationEntries({ recordName })
      .flatMap(([, installation]) => this.Ctor.pickNames({ installation }))
  }

  /**
   * Collect the installations one record holds.
   *
   * @param {{
   *   recordName: string
   * }} params - Parameters.
   * @returns {Array<[string, unknown]>} Installation directory and its installation.
   */
  collectInstallationEntries ({
    recordName,
  }) {
    const installationHash = this.recordHash[recordName]?.installations

    if (typeof installationHash !== 'object' || installationHash === null) {
      return []
    }

    return Object.entries(installationHash)
  }

  /**
   * Collect the paths a record names that are absent from the working directory.
   *
   * @param {{
   *   recordName: string
   *   workingDirectoryPath: string
   * }} params - Parameters.
   * @returns {Array<string>} Paths relative to the working directory, with forward slashes.
   * @public
   */
  collectMissingPaths ({
    recordName,
    workingDirectoryPath,
  }) {
    return this.collectInstallationEntries({ recordName })
      .flatMap(([installationPath, installation]) => this.Ctor.pickNames({ installation })
        .map(it => `${installationPath}/${it}`)
      )
      .filter(it => !this.Ctor.fs.existsSync(
        this.Ctor.path.resolve(
          workingDirectoryPath,
          it
        )
      ))
  }

  /**
   * Read the version of the package an installer last ran for.
   *
   * @param {{
   *   recordName: string
   * }} params - Parameters.
   * @returns {string | null} Recorded version, or null when the record names none.
   * @public
   */
  readRecordedVersion ({
    recordName,
  }) {
    const version = this.recordHash[recordName]?.version

    if (typeof version !== 'string') {
      return null
    }

    return version
  }

  /**
   * Collect the names every record holds.
   *
   * @returns {Array<string>} Names of every record.
   * @public
   */
  collectAllNames () {
    return Object.keys(this.recordHash)
      .flatMap(it => this.collectNames({ recordName: it }))
  }

  /**
   * Tell whether a record names at least one entry.
   *
   * @param {{
   *   recordName: string
   * }} params - Parameters.
   * @returns {boolean} Whether an installer recorded an installation.
   * @public
   */
  isEquipped ({
    recordName,
  }) {
    const names = this.collectNames({ recordName })

    return names.length > 0
  }
}
