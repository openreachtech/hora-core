import fs from 'node:fs'
import path from 'node:path'

import InstalledPackage from './InstalledPackage.js'

import STACK_FORMAT from './constants/STACK_FORMAT.js'

/**
 * The skills a project authors under `kit/skills/` that replace a skill an installed package ships.
 *
 * The project's own equip step copies `kit/skills/<name>/` into `.claude/skills/<name>/` after every
 * package has installed, so a project skill of a shipped skill's name wins without a word.
 */
export default class ShadowedSkillInspector {
  /**
   * Constructor.
   *
   * @param {{
   *   workingDirectoryPath: string
   *   installedPackages: Array<InstalledPackage>
   * }} params - Parameters.
   */
  constructor ({
    workingDirectoryPath,
    installedPackages,
  }) {
    this.workingDirectoryPath = workingDirectoryPath
    this.installedPackages = installedPackages
  }

  /**
   * Factory method.
   *
   * @template {X extends typeof ShadowedSkillInspector ? X : never} T, X
   * @param {{
   *   workingDirectoryPath: string
   *   installedPackages: Array<InstalledPackage>
   * }} params - Parameters for the factory method.
   * @returns {InstanceType<T>} Instance of this class.
   * @this {T}
   * @public
   */
  static create ({
    workingDirectoryPath,
    installedPackages,
  }) {
    return new this({
      workingDirectoryPath,
      installedPackages,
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
   * get: Constructor of the installed package.
   *
   * @returns {typeof InstalledPackage} Constructor of the installed package.
   */
  static get InstalledPackageCtor () {
    return InstalledPackage
  }

  /**
   * get: Constructor of this instance.
   *
   * @returns {typeof ShadowedSkillInspector} Constructor of this instance.
   */
  get Ctor () {
    return /** @type {typeof ShadowedSkillInspector} */ (this.constructor)
  }

  /**
   * Collect one warning per project skill that replaces a shipped skill.
   *
   * @returns {Array<string>} Warnings, in the order of the skill names.
   * @public
   */
  collectWarnings () {
    const ownSkillNames = this.collectOwnSkillNames()

    return this.installedPackages
      .flatMap(it => it.skillNames
        .filter(skillName => ownSkillNames.includes(skillName))
        .map(skillName => ({
          skillName,
          packageName: it.name,
        }))
      )
      .toSorted((left, right) => left.skillName.localeCompare(right.skillName))
      .map(it => this.buildWarning(it))
  }

  /**
   * Collect the names of the skill directories the project authors.
   *
   * @returns {Array<string>} Directory names under `kit/skills/`, empty when there is none or it cannot be read.
   */
  collectOwnSkillNames () {
    const sourcePath = this.Ctor.path.join(
      this.workingDirectoryPath,
      ...STACK_FORMAT.OWN_SKILL_SOURCE_SEGMENTS
    )

    return this.readEntries({ sourcePath })
      .filter(it => it.isDirectory())
      .map(it => it.name)
  }

  /**
   * Read the entries of a directory, which a warning must never fail on.
   *
   * @param {{
   *   sourcePath: string
   * }} params - Parameters.
   * @returns {Array<import('node:fs').Dirent>} Entries, empty when the path is absent, not a directory or unreadable.
   */
  readEntries ({
    sourcePath,
  }) {
    try {
      return this.Ctor.fs.readdirSync(
        sourcePath,
        { withFileTypes: true }
      )
    } catch {
      return []
    }
  }

  /**
   * Build the warning for one shadowed skill.
   *
   * @param {{
   *   skillName: string
   *   packageName: string
   * }} params - Parameters.
   * @returns {string} Warning naming the project path and the package.
   */
  buildWarning ({
    skillName,
    packageName,
  }) {
    const sourcePath = [
      ...STACK_FORMAT.OWN_SKILL_SOURCE_SEGMENTS,
      skillName,
    ]
      .join('/')

    return `${sourcePath} replaces the ${skillName} skill that ${packageName} ships, so the shipped skill never runs. Remove the project copy to use the shipped one.`
  }
}
