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
   * Tell whether the installer left a record of the package.
   *
   * @returns {boolean} Whether the record names an entry, or a version where the package ships no skill.
   */
  isRecorded () {
    const recordName = this.installedPackage.buildRecordName()

    if (this.installedPackage.skillNames.length > 0) {
      return this.equipRecordDirectory.isEquipped({ recordName })
    }

    return this.equipRecordDirectory.readRecordedVersion({ recordName }) !== null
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
