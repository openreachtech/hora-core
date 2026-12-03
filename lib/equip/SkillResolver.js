import fs from 'node:fs'
import path from 'node:path'

import STACK_FORMAT from './constants/STACK_FORMAT.js'

/**
 * The skills each row may match, bounded by the installed packages and origins.
 */
export default class SkillResolver {
  /**
   * Constructor.
   *
   * @param {{
   *   workingDirectoryPath: string
   *   installedPackages: Array<import('./InstalledPackage.js').default>
   *   equipRecordDirectory: import('./EquipRecordDirectory.js').default
   *   origins: Array<Record<string, any>>
   * }} params - Parameters.
   */
  constructor ({
    workingDirectoryPath,
    installedPackages,
    equipRecordDirectory,
    origins,
  }) {
    this.workingDirectoryPath = workingDirectoryPath
    this.installedPackages = installedPackages
    this.equipRecordDirectory = equipRecordDirectory
    this.origins = origins
  }

  /**
   * Factory method.
   *
   * @template {X extends typeof SkillResolver ? X : never} T, X
   * @param {{
   *   workingDirectoryPath: string
   *   installedPackages: Array<import('./InstalledPackage.js').default>
   *   equipRecordDirectory: import('./EquipRecordDirectory.js').default
   *   origins: Array<Record<string, any>>
   * }} params - Parameters for the factory method.
   * @returns {InstanceType<T>} Instance of this class.
   * @this {T}
   * @public
   */
  static create ({
    workingDirectoryPath,
    installedPackages,
    equipRecordDirectory,
    origins,
  }) {
    return new this({
      workingDirectoryPath,
      installedPackages,
      equipRecordDirectory,
      origins,
    })
  }

  /**
   * Sort names and drop the repeated ones.
   *
   * @param {{
   *   names: Array<string>
   * }} params - Parameters.
   * @returns {Array<string>} Distinct names in order.
   */
  static normalize ({
    names,
  }) {
    return [...new Set(names)]
      .toSorted()
  }

  /**
   * Constructor of this instance.
   *
   * @returns {typeof SkillResolver} Constructor of this instance.
   */
  get Ctor () {
    return /** @type {typeof SkillResolver} */ (this.constructor)
  }

  /**
   * Node file system module.
   *
   * @returns {typeof fs} Node file system module.
   */
  get fs () {
    return fs
  }

  /**
   * Build the skills in the shape of the resolved file.
   *
   * @returns {{
   *   anyRow: Array<string>
   *   byOrigin: Record<string, Array<string>>
   * }} Skills usable on every row, and by origin.
   * @public
   */
  buildSkills () {
    return {
      anyRow: this.Ctor.normalize({
        names: [
          ...this.installedPackages.flatMap(it => it.collectAnyRowSkillNames()),
          ...this.collectOwnSkillNames(),
        ],
      }),
      byOrigin: Object.fromEntries(
        this.origins.map(it => [
          it.name,
          this.Ctor.normalize({
            names: this.installedPackages.flatMap(other => other.collectOriginSkillNames({ originHash: it })),
          }),
        ])
      ),
    }
  }

  /**
   * Collect the skills of the project that no installer placed.
   *
   * @returns {Array<string>} Names of the skill directories under `.claude/skills/`.
   */
  collectOwnSkillNames () {
    const skillsPath = path.join(
      this.workingDirectoryPath,
      ...STACK_FORMAT.OWN_SKILLS_SEGMENTS
    )

    if (!this.fs.existsSync(skillsPath)) {
      return []
    }

    const installedNames = this.equipRecordDirectory.collectAllNames()

    return this.fs.readdirSync(skillsPath)
      .filter(it => !installedNames.includes(it))
      .filter(it => this.fs.existsSync(path.join(skillsPath, it, 'SKILL.md')))
  }
}
