import fs from 'node:fs'
import path from 'node:path'

import JsonFile from './JsonFile.js'

import STACK_FORMAT from './constants/STACK_FORMAT.js'

/**
 * The records every installer leaves in `.hora/` of the consuming repository.
 *
 * hora-core records `entryNames` and a skill package records `skillNames`, each under an
 * installation directory, so both keys are read as names an installer wrote.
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
    const directoryPath = path.join(
      workingDirectoryPath,
      STACK_FORMAT.EQUIP_RECORD_DIRECTORY
    )

    return new this({
      recordHash: this.loadRecordHash({ directoryPath }),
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
    if (!fs.existsSync(directoryPath)) {
      return {}
    }

    return Object.fromEntries(
      fs.readdirSync(directoryPath)
        .filter(it => it.endsWith('.json'))
        .map(it => [
          path.basename(it, '.json'),
          JsonFile.create({ filePath: path.join(directoryPath, it) })
            .loadContent()
            .hash,
        ])
    )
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
   * Constructor of this instance.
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
    const installationHash = this.recordHash[recordName]?.installations

    if (typeof installationHash !== 'object' || installationHash === null) {
      return []
    }

    return Object.values(installationHash)
      .flatMap(it => [
        ...this.Ctor.pickStrings({ value: it?.skillNames }),
        ...this.Ctor.pickStrings({ value: it?.entryNames }),
      ])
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
    return this.collectNames({ recordName }).length > 0
  }
}
