import fs from 'node:fs'
import path from 'node:path'

import JsonFile from './JsonFile.js'
import PackageDeclaration from './PackageDeclaration.js'
import VersionRange from './VersionRange.js'

import STACK_FORMAT from './constants/STACK_FORMAT.js'

/**
 * A package of the published scope found in the consuming repository's `node_modules/`.
 */
export default class InstalledPackage {
  /**
   * Constructor.
   *
   * @param {{
   *   workingDirectoryPath: string
   *   directoryName: string
   *   packageHash: unknown
   *   declaration: PackageDeclaration | null
   *   isDeclarationReadable: boolean
   *   skillNames: Array<string>
   * }} params - Parameters.
   */
  constructor ({
    workingDirectoryPath,
    directoryName,
    packageHash,
    declaration,
    isDeclarationReadable,
    skillNames,
  }) {
    this.workingDirectoryPath = workingDirectoryPath
    this.directoryName = directoryName
    this.packageHash = packageHash
    this.declaration = declaration
    this.isDeclarationReadable = isDeclarationReadable
    this.skillNames = skillNames
  }

  /**
   * Factory method.
   *
   * @template {X extends typeof InstalledPackage ? X : never} T, X
   * @param {{
   *   workingDirectoryPath: string
   *   directoryName: string
   * }} params - Parameters for the factory method.
   * @returns {InstanceType<T>} Instance of this class.
   * @this {T}
   * @public
   */
  static create ({
    workingDirectoryPath,
    directoryName,
  }) {
    const directoryPath = this.buildDirectoryPath({
      workingDirectoryPath,
      directoryName,
    })
    const declarationFile = JsonFile.create({
      filePath: path.join(directoryPath, 'dist', 'hora-package.json'),
    })
    const declarationResult = declarationFile.isPresent()
      ? declarationFile.loadContent()
      : null

    return new this({
      workingDirectoryPath,
      directoryName,
      packageHash: JsonFile.create({ filePath: path.join(directoryPath, 'package.json') })
        .loadContent()
        .hash,
      declaration: declarationResult?.isReadable
        ? PackageDeclaration.create({ hash: declarationResult.hash })
        : null,
      isDeclarationReadable: declarationResult?.isReadable
        ?? true,
      skillNames: this.readSkillNames({ directoryPath }),
    })
  }

  /**
   * Collect every package of the scope that ships a `dist/` directory.
   *
   * @param {{
   *   workingDirectoryPath: string
   * }} params - Parameters.
   * @returns {Array<InstalledPackage>} Packages sorted by name.
   * @public
   */
  static collectAll ({
    workingDirectoryPath,
  }) {
    const scopePath = path.join(
      workingDirectoryPath,
      STACK_FORMAT.NODE_MODULES,
      STACK_FORMAT.PACKAGE_SCOPE
    )

    if (!fs.existsSync(scopePath)) {
      return []
    }

    return fs.readdirSync(scopePath)
      .toSorted()
      .filter(it => this.hasDistribution({
        directoryPath: path.join(scopePath, it),
      }))
      .map(it => this.create({
        workingDirectoryPath,
        directoryName: it,
      }))
  }

  /**
   * Tell whether a package directory holds a `dist/` directory.
   *
   * @param {{
   *   directoryPath: string
   * }} params - Parameters.
   * @returns {boolean} Whether `dist/` is a directory.
   */
  static hasDistribution ({
    directoryPath,
  }) {
    try {
      return fs.statSync(path.join(directoryPath, 'dist'))
        .isDirectory()
    } catch {
      return false
    }
  }

  /**
   * Build the directory a package is installed in.
   *
   * @param {{
   *   workingDirectoryPath: string
   *   directoryName: string
   * }} params - Parameters.
   * @returns {string} Absolute path of the package.
   */
  static buildDirectoryPath ({
    workingDirectoryPath,
    directoryName,
  }) {
    return path.join(
      workingDirectoryPath,
      STACK_FORMAT.NODE_MODULES,
      STACK_FORMAT.PACKAGE_SCOPE,
      directoryName
    )
  }

  /**
   * Read the names of the skills a package distributes.
   *
   * @param {{
   *   directoryPath: string
   * }} params - Parameters.
   * @returns {Array<string>} Skill directory names, sorted.
   */
  static readSkillNames ({
    directoryPath,
  }) {
    const skillsPath = path.join(directoryPath, 'dist', 'skills')

    if (!fs.existsSync(skillsPath)) {
      return []
    }

    return fs.readdirSync(skillsPath, { withFileTypes: true })
      .filter(it => it.isDirectory())
      .map(it => it.name)
      .toSorted()
  }

  /**
   * Record names that differ from the package's own name.
   *
   * @returns {Record<string, string>} Record name by package name.
   */
  static get recordNameHash () {
    return {
      [`${STACK_FORMAT.PACKAGE_SCOPE}/hora`]: 'equip-core',
    }
  }

  /**
   * Pickers of the skills a package offers to one origin, by declared kind.
   *
   * @returns {Record<string, (params: {
   *   installedPackage: InstalledPackage
   *   originHash: Record<string, any>
   * }) => Array<string>>} Pickers by kind.
   */
  static get originSkillPickerHash () {
    return {
      origin: ({ installedPackage, originHash }) => this.pickWhen({
        isTarget: installedPackage.name === originHash.package,
        skillNames: installedPackage.skillNames,
      }),
      language: ({ installedPackage, originHash }) => this.pickWhen({
        isTarget: installedPackage.declaration.hash.language === originHash.language,
        skillNames: installedPackage.skillNames,
      }),
      protocol: ({ installedPackage, originHash }) => this.pickMarked({
        markHash: installedPackage.declaration.hash.skillProtocols,
        isMarked: it => [...originHash.serves, ...originHash.consumes].includes(it),
      }),
      principles: ({ installedPackage, originHash }) => this.pickMarked({
        markHash: installedPackage.declaration.hash.skillLanguages,
        isMarked: it => it === originHash.language,
      }),
    }
  }

  /**
   * Pickers of the skills a package offers to every row, by declared kind.
   *
   * @returns {Record<string, (params: {
   *   installedPackage: InstalledPackage
   * }) => Array<string>>} Pickers by kind.
   */
  static get anyRowSkillPickerHash () {
    return {
      origin: () => [],
      language: () => [],
      protocol: () => [],
      principles: ({ installedPackage }) => this.pickMarked({
        markHash: installedPackage.declaration.hash.skillLanguages,
        isMarked: it => it === STACK_FORMAT.ANY_LANGUAGE,
      }),
    }
  }

  /**
   * Pick every skill when a condition holds.
   *
   * @param {{
   *   isTarget: boolean
   *   skillNames: Array<string>
   * }} params - Parameters.
   * @returns {Array<string>} Every skill name, or none.
   */
  static pickWhen ({
    isTarget,
    skillNames,
  }) {
    if (!isTarget) {
      return []
    }

    return skillNames
  }

  /**
   * Pick the skills whose mark passes a check.
   *
   * @param {{
   *   markHash: Record<string, string>
   *   isMarked: (mark: string) => boolean
   * }} params - Parameters.
   * @returns {Array<string>} Skill names.
   */
  static pickMarked ({
    markHash,
    isMarked,
  }) {
    return Object.entries(markHash)
      .filter(([, mark]) => isMarked(mark))
      .map(([skillName]) => skillName)
  }

  /**
   * Constructor of this instance.
   *
   * @returns {typeof InstalledPackage} Constructor of this instance.
   */
  get Ctor () {
    return /** @type {typeof InstalledPackage} */ (this.constructor)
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
   * Full name of the package.
   *
   * @returns {string} Scoped package name.
   */
  get name () {
    return `${STACK_FORMAT.PACKAGE_SCOPE}/${this.directoryName}`
  }

  /**
   * Version in the package's own `package.json`.
   *
   * @returns {unknown} Version, or null when unreadable.
   */
  get version () {
    return this.packageHash?.version
      ?? null
  }

  /**
   * Kind the package declares.
   *
   * @returns {string | null} Kind, or null without a declaration.
   */
  get kind () {
    return this.declaration?.kind
      ?? null
  }

  /**
   * Build the name this package's installer records itself under in `.hora/`.
   *
   * @returns {string} Record name.
   */
  buildRecordName () {
    return this.Ctor.recordNameHash[this.name]
      ?? this.directoryName
  }

  /**
   * Collect the command names the package puts in `bin`.
   *
   * @returns {Array<string>} Command names.
   */
  collectBinNames () {
    const bin = this.packageHash?.bin

    if (typeof bin === 'string') {
      return [this.directoryName]
    }

    if (PackageDeclaration.isPlainObject({ value: bin })) {
      return Object.keys(bin)
    }

    return []
  }

  /**
   * Tell whether the package carries skills an installer places.
   *
   * @returns {boolean} Whether it has skills and a command to place them with.
   * @public
   */
  isEquippable () {
    return this.skillNames.length > 0
      && this.collectBinNames().length > 0
  }

  /**
   * Collect what is wrong with the package's version and declaration.
   *
   * @param {{
   *   horaCoreVersion: string
   * }} params - Parameters.
   * @returns {Array<string>} Problems, each naming the package.
   * @public
   */
  collectProblems ({
    horaCoreVersion,
  }) {
    return [
      ...this.collectVersionProblems(),
      ...this.collectDeclarationProblems({ horaCoreVersion }),
    ]
      .map(it => `${this.name} ${it}`)
  }

  /**
   * Collect the problem of an unreadable version.
   *
   * @returns {Array<string>} Problems.
   */
  collectVersionProblems () {
    if (typeof this.version === 'string' && this.version !== '') {
      return []
    }

    return ['has no readable version in its package.json']
  }

  /**
   * Collect what is wrong with the declaration.
   *
   * @param {{
   *   horaCoreVersion: string
   * }} params - Parameters.
   * @returns {Array<string>} Problems.
   */
  collectDeclarationProblems ({
    horaCoreVersion,
  }) {
    if (!this.isDeclarationReadable) {
      return ['has a dist/hora-package.json that is not valid JSON']
    }

    if (this.declaration === null) {
      return []
    }

    const problems = this.declaration.collectProblems()
      .map(it => `has a dist/hora-package.json that ${it}`)

    if (problems.length > 0) {
      return problems
    }

    return this.collectRangeProblems({ horaCoreVersion })
  }

  /**
   * Collect the problem of a `horaKit` range the running hora-core does not meet.
   *
   * @param {{
   *   horaCoreVersion: string
   * }} params - Parameters.
   * @returns {Array<string>} Problems.
   */
  collectRangeProblems ({
    horaCoreVersion,
  }) {
    const range = this.declaration.horaKitRange

    if (range === null) {
      return []
    }

    const versionRange = VersionRange.create({ text: range })

    if (!versionRange.isReadable()) {
      return [`has a horaKit range that cannot be read: ${range}`]
    }

    if (!versionRange.includesVersion({ version: horaCoreVersion })) {
      return [`requires hora-core ${range}, and this is ${horaCoreVersion}`]
    }

    return []
  }

  /**
   * Collect the problem of a package whose installer has not run for its installed version.
   *
   * @param {{
   *   equipRecordDirectory: import('./EquipRecordDirectory.js').default
   * }} params - Parameters.
   * @returns {Array<string>} Problems naming the command to run.
   * @public
   */
  collectEquipProblems ({
    equipRecordDirectory,
  }) {
    if (!this.isEquippable()) {
      return []
    }

    const recordName = this.buildRecordName()
    const [binName] = this.collectBinNames()

    if (!equipRecordDirectory.isEquipped({ recordName })) {
      return [`${this.name} is installed but not equipped. Add \`${binName} install\` to the project's install step and run it.`]
    }

    const recordedVersion = equipRecordDirectory.readRecordedVersion({ recordName })

    if (recordedVersion === null || recordedVersion === this.version) {
      return []
    }

    return [`${this.name} is ${this.version}, and its installer last ran for ${recordedVersion}. Run \`${binName} install\` again.`]
  }

  /**
   * Build the project-relative path of a page the package ships.
   *
   * @param {{
   *   pagePath: string
   * }} params - Parameters.
   * @returns {string | null} Path with forward slashes, or null when the package lacks the page.
   * @public
   */
  buildPagePath ({
    pagePath,
  }) {
    const relativePath = [
      STACK_FORMAT.NODE_MODULES,
      STACK_FORMAT.PACKAGE_SCOPE,
      this.directoryName,
      'dist',
      'stack',
      pagePath,
    ]
      .join('/')

    if (!this.fs.existsSync(path.join(this.workingDirectoryPath, relativePath))) {
      return null
    }

    return relativePath
  }

  /**
   * Collect the skills the package offers to every row.
   *
   * @returns {Array<string>} Skill names.
   * @public
   */
  collectAnyRowSkillNames () {
    if (this.declaration === null) {
      return this.skillNames
    }

    return this.Ctor.anyRowSkillPickerHash[this.kind]({
      installedPackage: this,
    })
  }

  /**
   * Collect the skills the package offers to one origin.
   *
   * @param {{
   *   originHash: Record<string, any>
   * }} params - Parameters.
   * @returns {Array<string>} Skill names.
   * @public
   */
  collectOriginSkillNames ({
    originHash,
  }) {
    if (this.declaration === null) {
      return []
    }

    return this.Ctor.originSkillPickerHash[this.kind]({
      installedPackage: this,
      originHash,
    })
  }
}
