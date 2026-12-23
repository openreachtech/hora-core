import fs from 'node:fs'
import path from 'node:path'

import STACK_FORMAT from './constants/STACK_FORMAT.js'

/**
 * Inspector of the record a package's installer leaves in the consuming repository.
 */
export default class EquipInspector {
  /**
   * Constructor.
   *
   * @param {{
   *   installedPackage: import('./InstalledPackage.js').default
   *   equipRecordDirectory: import('./EquipRecordDirectory.js').default
   *   hasInitScript: boolean
   * }} params - Parameters.
   */
  constructor ({
    installedPackage,
    equipRecordDirectory,
    hasInitScript,
  }) {
    this.installedPackage = installedPackage
    this.equipRecordDirectory = equipRecordDirectory
    this.hasInitScript = hasInitScript
  }

  /**
   * Factory method.
   *
   * @template {X extends typeof EquipInspector ? X : never} T, X
   * @param {{
   *   installedPackage: import('./InstalledPackage.js').default
   *   equipRecordDirectory: import('./EquipRecordDirectory.js').default
   *   hasInitScript?: boolean
   * }} params - Parameters for the factory method.
   * @returns {InstanceType<T>} Instance of this class.
   * @this {T}
   * @public
   */
  static create ({
    installedPackage,
    equipRecordDirectory,
    hasInitScript = false,
  }) {
    return new this({
      installedPackage,
      equipRecordDirectory,
      hasInitScript,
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
   * get: Constructor of this instance.
   *
   * @returns {typeof EquipInspector} Constructor of this instance.
   */
  get Ctor () {
    return /** @type {typeof EquipInspector} */ (this.constructor)
  }

  /**
   * Collect the problem of a package whose installer has not run for its installed version.
   *
   * @returns {Array<string>} Problems naming the command to run.
   * @public
   */
  collectProblems () {
    if (!this.installedPackage.isEquippable()) {
      return []
    }

    if (this.isRecorded()) {
      return this.collectStaleRecordProblems()
    }

    return [this.buildMissingRecordProblem()]
  }

  /**
   * Tell whether the installer has placed the package.
   *
   * @returns {boolean} Whether its record names an entry, or its add-on stands where it ships no skill.
   */
  isRecorded () {
    const recordName = this.installedPackage.buildRecordName()

    if (this.installedPackage.skillNames.length > 0) {
      return this.equipRecordDirectory.isEquipped({ recordName })
    }

    return this.equipRecordDirectory.readRecordedVersion({ recordName }) !== null
      || this.hasPlacedDefinition()
  }

  /**
   * Tell whether the definition of the add-on is in place, which installing the wings alone leaves unrecorded.
   *
   * @returns {boolean} Whether `.hora/addons/<add-on>.json` exists.
   */
  hasPlacedDefinition () {
    const { directoryName, workingDirectoryPath } = this.installedPackage
    const addonName = directoryName.replace(/^hora-addon-/u, '')
    const definitionPath = this.Ctor.path.join(
      workingDirectoryPath,
      ...STACK_FORMAT.ADDON_DEFINITIONS_SEGMENTS,
      `${addonName}.json`
    )

    return this.Ctor.fs.existsSync(definitionPath)
  }

  /**
   * Build the problem of an installer that has left no record.
   *
   * @returns {string} Problem naming the command to run.
   */
  buildMissingRecordProblem () {
    const { name } = this.installedPackage

    if (this.hasInitScript) {
      return `${name} is installed but not equipped. Run ${this.buildInitCommand()}.`
    }

    return `${name} is installed but not equipped. Add \`${this.buildInstallCommand()}\` to the project's install step and run it.`
  }

  /**
   * Build the command that runs the package's installer.
   *
   * @returns {string} Command.
   */
  buildInstallCommand () {
    const [binName] = this.installedPackage.collectBinNames()

    return `${binName} install`
  }

  /**
   * Build the text that names the init script and the installer it has to run.
   *
   * @returns {string} Text naming both commands.
   */
  buildInitCommand () {
    return `\`npm run ${STACK_FORMAT.INIT_SCRIPT_NAME}\`, which has to run \`${this.buildInstallCommand()}\``
  }

  /**
   * Collect the problem of a record written for another version, or naming a removed entry.
   *
   * @returns {Array<string>} Problems naming the command to run.
   */
  collectStaleRecordProblems () {
    const { name, version } = this.installedPackage
    const recordedVersion = this.equipRecordDirectory.readRecordedVersion({
      recordName: this.installedPackage.buildRecordName(),
    })

    if (recordedVersion === null || recordedVersion === version) {
      return this.collectMissingEntryProblems()
    }

    return [`${name} is ${version}, and its installer last ran for ${recordedVersion}. Run ${this.buildRerunCommand()}.`]
  }

  /**
   * Collect the problem of a record that names an entry the working directory lacks.
   *
   * @returns {Array<string>} Problem of the first missing entry, or nothing.
   */
  collectMissingEntryProblems () {
    const { name, workingDirectoryPath } = this.installedPackage

    return this.equipRecordDirectory.collectMissingPaths({
      recordName: this.installedPackage.buildRecordName(),
      workingDirectoryPath,
    })
      .slice(0, 1)
      .map(it => `${name} is recorded as equipped, but ${it} is missing. Run \`${this.buildInstallCommand()}\` again, with the same \`--dir\` if one was given.`)
  }

  /**
   * Build the text that names the command to run again.
   *
   * @returns {string} Text naming the command.
   */
  buildRerunCommand () {
    if (this.hasInitScript) {
      return this.buildInitCommand()
    }

    return `\`${this.buildInstallCommand()}\` again`
  }
}
