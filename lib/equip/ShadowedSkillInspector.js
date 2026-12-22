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
    return this.installedPackages
      .flatMap(it => it.skillNames
        .filter(skillName => this.hasOwnSkill({ skillName }))
        .map(skillName => ({
          skillName,
          packageName: it.name,
        }))
      )
      .toSorted((left, right) => left.skillName.localeCompare(right.skillName))
      .map(it => this.buildWarning(it))
  }

  /**
   * Tell whether the project authors a skill at the path of a name, as the file system resolves it.
   *
   * @param {{
   *   skillName: string
   * }} params - Parameters.
   * @returns {boolean} Whether the path is a directory or a link to one, false when it cannot be read.
   */
  hasOwnSkill ({
    skillName,
  }) {
    const sourcePath = this.Ctor.path.join(
      this.workingDirectoryPath,
      ...STACK_FORMAT.OWN_SKILL_SOURCE_SEGMENTS,
      skillName
    )

    try {
      return this.Ctor.fs.statSync(sourcePath)
        .isDirectory()
    } catch {
      return false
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
