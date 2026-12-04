import fs from 'node:fs'
import path from 'node:path'

import JsonFile from './JsonFile.js'
import PackageDeclaration from './PackageDeclaration.js'
import ValueValidator from './ValueValidator.js'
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
    const packageHash = this.readPackageHash({ directoryPath })
    const {
      declaration,
      isDeclarationReadable,
    } = this.readDeclaration({ directoryPath })
    const skillNames = this.readSkillNames({ directoryPath })

    return new this({
      workingDirectoryPath,
      directoryName,
      packageHash,
      declaration,
      isDeclarationReadable,
      skillNames,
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
   * get: Constructor of the package declaration.
   *
   * @returns {typeof PackageDeclaration} Constructor of the package declaration.
   */
  static get PackageDeclarationCtor () {
    return PackageDeclaration
  }

  /**
   * get: Constructor of the value validator.
   *
   * @returns {typeof ValueValidator} Constructor of the value validator.
   */
  static get ValueValidatorCtor () {
    return ValueValidator
  }

  /**
   * get: Constructor of the version range.
   *
   * @returns {typeof VersionRange} Constructor of the version range.
   */
  static get VersionRangeCtor () {
    return VersionRange
  }

  /**
   * get: Record names that differ from the package's own name.
   *
   * @returns {Record<string, string>} Record name by package name.
   */
  static get recordNameHash () {
    return {
      [`${STACK_FORMAT.PACKAGE_SCOPE}/hora`]: 'equip-core',
    }
  }

  /**
   * get: Pickers of the skills a package offers to one origin, by declared kind.
   *
   * @returns {Record<string, (params: {
   *   installedPackage: InstalledPackage
   *   originHash: Record<string, *>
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
   * get: Pickers of the skills a package offers to every row, by declared kind.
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
   * Create the file of a path.
   *
   * @param {{
   *   filePath: string
   * }} params - Parameters.
   * @returns {JsonFile} File of the path.
   */
  static createJsonFile ({
    filePath,
  }) {
    return this.JsonFileCtor.create({ filePath })
  }

  /**
   * Create the declaration of a content.
   *
   * @param {{
   *   hash: unknown
   * }} params - Parameters.
   * @returns {PackageDeclaration} Declaration of the content.
   */
  static createPackageDeclaration ({
    hash,
  }) {
    return this.PackageDeclarationCtor.create({ hash })
  }

  /**
   * Create the validator of one value.
   *
   * @param {{
   *   value: unknown
   * }} params - Parameters.
   * @returns {ValueValidator} Validator of the value.
   */
  static createValueValidator ({
    value,
  }) {
    return this.ValueValidatorCtor.create({ value })
  }

  /**
   * Create the range read from a text.
   *
   * @param {{
   *   text: string
   * }} params - Parameters.
   * @returns {VersionRange} Range of the text.
   */
  static createVersionRange ({
    text,
  }) {
    return this.VersionRangeCtor.create({ text })
  }

  /**
   * Collect every package of the scope, with or without a `dist/` directory.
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
    const scopePath = this.buildScopePath({ workingDirectoryPath })

    if (!this.fs.existsSync(scopePath)) {
      return []
    }

    return this.fs.readdirSync(scopePath)
      .toSorted()
      .filter(it => this.hasManifest({
        workingDirectoryPath,
        directoryName: it,
      }))
      .map(it => this.create({
        workingDirectoryPath,
        directoryName: it,
      }))
  }

  /**
   * Build the directory of the scope the packages are installed in.
   *
   * @param {{
   *   workingDirectoryPath: string
   * }} params - Parameters.
   * @returns {string} Absolute path of the scope.
   */
  static buildScopePath ({
    workingDirectoryPath,
  }) {
    return this.path.join(
      workingDirectoryPath,
      STACK_FORMAT.NODE_MODULES,
      STACK_FORMAT.PACKAGE_SCOPE
    )
  }

  /**
   * Tell whether an entry of the scope holds a `package.json`, so it is a package.
   *
   * @param {{
   *   workingDirectoryPath: string
   *   directoryName: string
   * }} params - Parameters.
   * @returns {boolean} Whether `package.json` is a file.
   */
  static hasManifest ({
    workingDirectoryPath,
    directoryName,
  }) {
    const directoryPath = this.buildDirectoryPath({
      workingDirectoryPath,
      directoryName,
    })
    const manifestPath = this.path.join(
      directoryPath,
      'package.json'
    )

    try {
      return this.fs.statSync(manifestPath)
        .isFile()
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
    const scopePath = this.buildScopePath({ workingDirectoryPath })

    return this.path.join(
      scopePath,
      directoryName
    )
  }

  /**
   * Read the content of the package's own `package.json`.
   *
   * @param {{
   *   directoryPath: string
   * }} params - Parameters.
   * @returns {unknown} Content, or null when unreadable.
   */
  static readPackageHash ({
    directoryPath,
  }) {
    const packageFile = this.createJsonFile({
      filePath: this.path.join(
        directoryPath,
        'package.json'
      ),
    })
    const { hash } = packageFile.loadContent()

    return hash
  }

  /**
   * Read the declaration a package ships, when it ships one.
   *
   * @param {{
   *   directoryPath: string
   * }} params - Parameters.
   * @returns {{
   *   declaration: PackageDeclaration | null
   *   isDeclarationReadable: boolean
   * }} Declaration, and whether the file could be read.
   */
  static readDeclaration ({
    directoryPath,
  }) {
    const declarationFile = this.createJsonFile({
      filePath: this.path.join(
        directoryPath,
        'dist',
        'hora-package.json'
      ),
    })

    if (declarationFile.isPresent()) {
      return this.loadDeclaration({ declarationFile })
    }

    return {
      declaration: null,
      isDeclarationReadable: true,
    }
  }

  /**
   * Load the declaration from its file.
   *
   * @param {{
   *   declarationFile: JsonFile
   * }} params - Parameters.
   * @returns {{
   *   declaration: PackageDeclaration | null
   *   isDeclarationReadable: boolean
   * }} Declaration, and whether the file could be read.
   */
  static loadDeclaration ({
    declarationFile,
  }) {
    const { hash, isReadable } = declarationFile.loadContent()

    if (isReadable) {
      const declaration = this.createPackageDeclaration({ hash })

      return {
        declaration,
        isDeclarationReadable: true,
      }
    }

    return {
      declaration: null,
      isDeclarationReadable: false,
    }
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
    const skillsPath = this.path.join(
      directoryPath,
      'dist',
      'skills'
    )

    if (!this.fs.existsSync(skillsPath)) {
      return []
    }

    const entries = this.fs.readdirSync(
      skillsPath,
      { withFileTypes: true }
    )

    return entries
      .filter(it => it.isDirectory())
      .map(it => it.name)
      .toSorted()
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
    if (isTarget) {
      return skillNames
    }

    return []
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
   * get: Constructor of this instance.
   *
   * @returns {typeof InstalledPackage} Constructor of this instance.
   */
  get Ctor () {
    return /** @type {typeof InstalledPackage} */ (this.constructor)
  }

  /**
   * get: Full name of the package.
   *
   * @returns {string} Scoped package name.
   */
  get name () {
    return `${STACK_FORMAT.PACKAGE_SCOPE}/${this.directoryName}`
  }

  /**
   * get: Version in the package's own `package.json`.
   *
   * @returns {unknown} Version, or null when unreadable.
   */
  get version () {
    return this.packageHash?.version
      ?? null
  }

  /**
   * get: Kind the package declares.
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
    const validator = this.Ctor.createValueValidator({ value: bin })

    if (typeof bin === 'string') {
      return [this.directoryName]
    }

    if (validator.isPlainObject()) {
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
    const validator = this.Ctor.createValueValidator({ value: this.version })

    if (validator.isFilledString()) {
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

    const versionRange = this.Ctor.createVersionRange({ text: range })

    if (versionRange.isReadable()) {
      return this.collectUnmetRangeProblems({
        versionRange,
        horaCoreVersion,
      })
    }

    return [`has a horaKit range that cannot be read: ${range}`]
  }

  /**
   * Collect the problem of a readable range that excludes the running hora-core.
   *
   * @param {{
   *   versionRange: VersionRange
   *   horaCoreVersion: string
   * }} params - Parameters.
   * @returns {Array<string>} Problems.
   */
  collectUnmetRangeProblems ({
    versionRange,
    horaCoreVersion,
  }) {
    if (versionRange.includesVersion({ version: horaCoreVersion })) {
      return []
    }

    return [`requires hora-core ${this.declaration.horaKitRange}, and this is ${horaCoreVersion}`]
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
    if (this.isEquippable()) {
      return this.collectRecordProblems({ equipRecordDirectory })
    }

    return []
  }

  /**
   * Collect the problem of an installer that has left no record, or a stale one.
   *
   * @param {{
   *   equipRecordDirectory: import('./EquipRecordDirectory.js').default
   * }} params - Parameters.
   * @returns {Array<string>} Problems naming the command to run.
   */
  collectRecordProblems ({
    equipRecordDirectory,
  }) {
    const recordName = this.buildRecordName()
    const [binName] = this.collectBinNames()

    if (equipRecordDirectory.isEquipped({ recordName })) {
      return this.collectStaleRecordProblems({
        equipRecordDirectory,
        recordName,
        binName,
      })
    }

    return [`${this.name} is installed but not equipped. Add \`${binName} install\` to the project's install step and run it.`]
  }

  /**
   * Collect the problem of a record written for another version, or naming a removed entry.
   *
   * @param {{
   *   equipRecordDirectory: import('./EquipRecordDirectory.js').default
   *   recordName: string
   *   binName: string
   * }} params - Parameters.
   * @returns {Array<string>} Problems naming the command to run.
   */
  collectStaleRecordProblems ({
    equipRecordDirectory,
    recordName,
    binName,
  }) {
    const recordedVersion = equipRecordDirectory.readRecordedVersion({ recordName })

    if (recordedVersion === null || recordedVersion === this.version) {
      return equipRecordDirectory.collectMissingPaths({ recordName, workingDirectoryPath: this.workingDirectoryPath })
        .slice(0, 1)
        .map(it => `${this.name} is recorded as equipped, but ${it} is missing. Run \`${binName} install\` again, with the same \`--dir\` if one was given.`)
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
    const absolutePath = this.Ctor.path.join(
      this.workingDirectoryPath,
      relativePath
    )

    if (this.Ctor.fs.existsSync(absolutePath)) {
      return relativePath
    }

    return null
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
   *   originHash: Record<string, *>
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
