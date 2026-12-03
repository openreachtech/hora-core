import fs from 'node:fs'
import path from 'node:path'

import STACK_FORMAT from './constants/STACK_FORMAT.js'

/**
 * The skills each row and origin may use, bounded by the installed packages.
 */
export default class SkillResolver {
  /**
   * Constructor.
   *
   * @param {{
   *   workingDirectoryPath: string
   *   installedPackages: Array<import('./InstalledPackage.js').default>
   *   equipRecordDirectory: import('./EquipRecordDirectory.js').default
   *   origins: Array<Record<string, *>>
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
   *   origins: Array<Record<string, *>>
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
   * get: Constructor of this instance.
   *
   * @returns {typeof SkillResolver} Constructor of this instance.
   */
  get Ctor () {
    return /** @type {typeof SkillResolver} */ (this.constructor)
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
    const packageSkillNames = this.installedPackages.flatMap(it => it.collectAnyRowSkillNames())
    const ownSkillNames = this.collectOwnSkillNames()
    const anyRow = this.Ctor.normalize({
      names: [...packageSkillNames, ...ownSkillNames],
    })
    const originEntries = this.origins.map(it => this.buildOriginEntry({ originHash: it }))
    const byOrigin = Object.fromEntries(originEntries)

    return {
      anyRow,
      byOrigin,
    }
  }

  /**
   * Build the name of an origin and the skills it may use.
   *
   * @param {{
   *   originHash: Record<string, *>
   * }} params - Parameters.
   * @returns {[string, Array<string>]} Name of the origin and its skill names.
   */
  buildOriginEntry ({
    originHash,
  }) {
    const names = this.installedPackages.flatMap(it => it.collectOriginSkillNames({ originHash }))
    const skillNames = this.Ctor.normalize({ names })

    return [
      originHash.name,
      skillNames,
    ]
  }

  /**
   * Collect the skills of the project that no installer placed.
   *
   * @returns {Array<string>} Names of the skill directories under `.claude/skills/`.
   */
  collectOwnSkillNames () {
    const skillsPath = this.Ctor.path.join(
      this.workingDirectoryPath,
      ...STACK_FORMAT.OWN_SKILLS_SEGMENTS
    )

    if (!this.Ctor.fs.existsSync(skillsPath)) {
      return []
    }

    const installedNames = this.equipRecordDirectory.collectAllNames()

    return this.Ctor.fs.readdirSync(skillsPath)
      .filter(it => !installedNames.includes(it))
      .filter(it => this.hasSkillFile({ skillsPath, directoryName: it }))
  }

  /**
   * Tell whether a skill directory holds its `SKILL.md`.
   *
   * @param {{
   *   skillsPath: string
   *   directoryName: string
   * }} params - Parameters.
   * @returns {boolean} Whether the file exists.
   */
  hasSkillFile ({
    skillsPath,
    directoryName,
  }) {
    const skillFilePath = this.Ctor.path.join(
      skillsPath,
      directoryName,
      'SKILL.md'
    )

    return this.Ctor.fs.existsSync(skillFilePath)
  }
}
