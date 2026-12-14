import fs from 'node:fs'
import path from 'node:path'
import { fileURLToPath } from 'node:url'

import CatalogTable from './CatalogTable.js'
import EquipRecordDirectory from './EquipRecordDirectory.js'
import InstalledPackage from './InstalledPackage.js'
import OriginResolver from './OriginResolver.js'
import ProjectPackageFile from './ProjectPackageFile.js'
import ShadowedSkillInspector from './ShadowedSkillInspector.js'
import SkillResolver from './SkillResolver.js'
import ResolvedStack from './ResolvedStack.js'
import StackFile from './StackFile.js'

import STACK_FORMAT from './constants/STACK_FORMAT.js'

/**
 * The `resolve` command, which writes `.hora/stack/resolved.json` from what is installed.
 */
export default class StackResolveCommand {
  /**
   * Constructor.
   *
   * @param {{
   *   workingDirectoryPath: string
   *   resolvedFile: import('./StackResolvedFile.js').default
   *   logger: Pick<Console, 'log' | 'error' | 'warn'>
   *   horaCoreVersion: string
   * }} params - Parameters.
   */
  constructor ({
    workingDirectoryPath,
    resolvedFile,
    logger,
    horaCoreVersion,
  }) {
    this.workingDirectoryPath = workingDirectoryPath
    this.resolvedFile = resolvedFile
    this.logger = logger
    this.horaCoreVersion = horaCoreVersion
  }

  /**
   * Factory method.
   *
   * @template {X extends typeof StackResolveCommand ? X : never} T, X
   * @param {{
   *   workingDirectoryPath: string
   *   resolvedFile: import('./StackResolvedFile.js').default
   *   logger: Pick<Console, 'log' | 'error' | 'warn'>
   *   horaCoreVersion: string
   * }} params - Parameters for the factory method.
   * @returns {InstanceType<T>} Instance of this class.
   * @this {T}
   * @public
   */
  static create ({
    workingDirectoryPath,
    resolvedFile,
    logger,
    horaCoreVersion,
  }) {
    return new this({
      workingDirectoryPath,
      resolvedFile,
      logger,
      horaCoreVersion,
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
   * get: Function that turns a file URL into a path.
   *
   * @returns {typeof fileURLToPath} Function that turns a file URL into a path.
   */
  static get fileURLToPath () {
    return fileURLToPath
  }

  /**
   * get: Constructor of the catalog table.
   *
   * @returns {typeof CatalogTable} Constructor of the catalog table.
   */
  static get CatalogTableCtor () {
    return CatalogTable
  }

  /**
   * get: Constructor of the equip record directory.
   *
   * @returns {typeof EquipRecordDirectory} Constructor of the equip record directory.
   */
  static get EquipRecordDirectoryCtor () {
    return EquipRecordDirectory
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
   * get: Constructor of the origin resolver.
   *
   * @returns {typeof OriginResolver} Constructor of the origin resolver.
   */
  static get OriginResolverCtor () {
    return OriginResolver
  }

  /**
   * get: Constructor of the project package file.
   *
   * @returns {typeof ProjectPackageFile} Constructor of the project package file.
   */
  static get ProjectPackageFileCtor () {
    return ProjectPackageFile
  }

  /**
   * get: Constructor of the resolved stack.
   *
   * @returns {typeof ResolvedStack} Constructor of the resolved stack.
   */
  static get ResolvedStackCtor () {
    return ResolvedStack
  }

  /**
   * get: Constructor of the shadowed skill inspector.
   *
   * @returns {typeof ShadowedSkillInspector} Constructor of the shadowed skill inspector.
   */
  static get ShadowedSkillInspectorCtor () {
    return ShadowedSkillInspector
  }

  /**
   * get: Constructor of the skill resolver.
   *
   * @returns {typeof SkillResolver} Constructor of the skill resolver.
   */
  static get SkillResolverCtor () {
    return SkillResolver
  }

  /**
   * get: Constructor of the stack file.
   *
   * @returns {typeof StackFile} Constructor of the stack file.
   */
  static get StackFileCtor () {
    return StackFile
  }

  /**
   * Create the table of the catalog page.
   *
   * @param {{
   *   filePath: string
   * }} params - Parameters.
   * @returns {CatalogTable} Catalog table.
   */
  static createCatalogTable ({
    filePath,
  }) {
    return this.CatalogTableCtor.create({
      filePath,
    })
  }

  /**
   * Create the directory of the records the installers keep.
   *
   * @param {{
   *   workingDirectoryPath: string
   * }} params - Parameters.
   * @returns {EquipRecordDirectory} Equip record directory.
   */
  static createEquipRecordDirectory ({
    workingDirectoryPath,
  }) {
    return this.EquipRecordDirectoryCtor.create({
      workingDirectoryPath,
    })
  }

  /**
   * Create the `package.json` of the consuming repository.
   *
   * @param {{
   *   workingDirectoryPath: string
   * }} params - Parameters.
   * @returns {ProjectPackageFile} Project package file.
   */
  static createProjectPackageFile ({
    workingDirectoryPath,
  }) {
    return this.ProjectPackageFileCtor.create({
      workingDirectoryPath,
    })
  }

  /**
   * Create the resolver of the origins.
   *
   * @param {{
   *   workingDirectoryPath: string
   *   installedPackages: Array<InstalledPackage>
   *   catalogRows: Array<{ name: string, cells: Record<string, string> }>
   * }} params - Parameters.
   * @returns {OriginResolver} Origin resolver.
   */
  static createOriginResolver ({
    workingDirectoryPath,
    installedPackages,
    catalogRows,
  }) {
    return this.OriginResolverCtor.create({
      workingDirectoryPath,
      installedPackages,
      catalogRows,
    })
  }

  /**
   * Create the stack in use.
   *
   * @param {{
   *   stackHash: Record<string, *> | null
   *   origins: Array<Record<string, *>>
   * }} params - Parameters.
   * @returns {ResolvedStack} Resolved stack.
   */
  static createResolvedStack ({
    stackHash,
    origins,
  }) {
    return this.ResolvedStackCtor.create({
      stackHash,
      origins,
    })
  }

  /**
   * Create the inspector of the project skills that replace a shipped skill.
   *
   * @param {{
   *   workingDirectoryPath: string
   *   installedPackages: Array<InstalledPackage>
   * }} params - Parameters.
   * @returns {ShadowedSkillInspector} Shadowed skill inspector.
   */
  static createShadowedSkillInspector ({
    workingDirectoryPath,
    installedPackages,
  }) {
    return this.ShadowedSkillInspectorCtor.create({
      workingDirectoryPath,
      installedPackages,
    })
  }

  /**
   * Create the resolver of the skills.
   *
   * @param {{
   *   workingDirectoryPath: string
   *   installedPackages: Array<InstalledPackage>
   *   equipRecordDirectory: EquipRecordDirectory
   *   origins: Array<Record<string, *>>
   * }} params - Parameters.
   * @returns {SkillResolver} Skill resolver.
   */
  static createSkillResolver ({
    workingDirectoryPath,
    installedPackages,
    equipRecordDirectory,
    origins,
  }) {
    return this.SkillResolverCtor.create({
      workingDirectoryPath,
      installedPackages,
      equipRecordDirectory,
      origins,
    })
  }

  /**
   * Create the reader of `hora.stack.json`.
   *
   * @param {{
   *   workingDirectoryPath: string
   * }} params - Parameters.
   * @returns {StackFile} Stack file.
   */
  static createStackFile ({
    workingDirectoryPath,
  }) {
    return this.StackFileCtor.create({
      workingDirectoryPath,
    })
  }

  /**
   * Read the version of this package.
   *
   * @returns {string} Version in the `package.json` of this package.
   * @public
   */
  static readHoraCoreVersion () {
    const packageUrl = new URL(
      '../../package.json',
      import.meta.url
    )
    const packagePath = this.fileURLToPath(packageUrl)
    const packageText = this.fs.readFileSync(
      packagePath,
      'utf8'
    )
    const packageHash = JSON.parse(packageText)

    return packageHash.version
  }

  /**
   * get: Constructor of this instance.
   *
   * @returns {typeof StackResolveCommand} Constructor of this instance.
   */
  get Ctor () {
    return /** @type {typeof StackResolveCommand} */ (this.constructor)
  }

  /**
   * Resolve the stack and write the file.
   *
   * @returns {number} Exit code, zero when the stack was resolved.
   * @throws {Error} With the reasons, when a check fails. The previous file stays in place.
   * @public
   */
  resolveStack () {
    const { workingDirectoryPath } = this
    const installedPackages = this.Ctor.InstalledPackageCtor.collectAll({ workingDirectoryPath })

    this.warnOfSkippedScopes()

    const equipRecordDirectory = this.Ctor.createEquipRecordDirectory({ workingDirectoryPath })
    const hasInitScript = this.Ctor.createProjectPackageFile({ workingDirectoryPath })
      .hasInitScript()
    const packageProblems = this.collectPackageProblems({ installedPackages, equipRecordDirectory, hasInitScript })

    this.stopOnProblems({ problems: packageProblems })

    const catalogRows = this.collectCatalogRows()
    const originResolver = this.Ctor.createOriginResolver({
      workingDirectoryPath,
      installedPackages,
      catalogRows,
    })

    this.stopOnProblems({ problems: originResolver.collectProblems() })

    const origins = originResolver.buildOrigins()
    const stackRead = this.Ctor.createStackFile({ workingDirectoryPath })
      .readStack()

    this.stopOnProblems({ problems: stackRead.problems })

    const resolvedStack = this.Ctor.createResolvedStack({
      stackHash: stackRead.hash,
      origins,
    })

    this.stopOnProblems({ problems: resolvedStack.collectProblems() })

    const resolvedDocument = this.buildResolvedDocument({
      installedPackages,
      equipRecordDirectory,
      origins,
      resolvedStack,
    })
    const { isWritten } = this.resolvedFile.writeResolved({ resolvedDocument })

    this.warnOfShadowedSkills({ installedPackages })

    this.logger.log(this.buildResultMessage({ isWritten }))

    return 0
  }

  /**
   * Collect what is wrong with the installed packages.
   *
   * @param {{
   *   installedPackages: Array<InstalledPackage>
   *   equipRecordDirectory: EquipRecordDirectory
   *   hasInitScript?: boolean
   * }} params - Parameters.
   * @returns {Array<string>} Problems, each naming the package.
   */
  collectPackageProblems ({
    installedPackages,
    equipRecordDirectory,
    hasInitScript = false,
  }) {
    return installedPackages.flatMap(it => [
      ...it.collectProblems({ horaCoreVersion: this.horaCoreVersion }),
      ...it.collectEquipProblems({ equipRecordDirectory, hasInitScript }),
    ])
  }

  /**
   * Collect the rows of the catalog page.
   *
   * @returns {Array<{ name: string, cells: Record<string, string> }>} Rows, none without the page.
   */
  collectCatalogRows () {
    const filePath = this.Ctor.path.join(
      this.workingDirectoryPath,
      ...STACK_FORMAT.CATALOG_SEGMENTS
    )

    return this.Ctor.createCatalogTable({ filePath })
      .collectRows()
  }

  /**
   * Build the document the resolved file holds.
   *
   * @param {{
   *   installedPackages: Array<InstalledPackage>
   *   equipRecordDirectory: EquipRecordDirectory
   *   origins: Array<Record<string, *>>
   *   resolvedStack: ResolvedStack
   * }} params - Parameters.
   * @returns {Record<string, *>} Document of the resolved file.
   */
  buildResolvedDocument ({
    installedPackages,
    equipRecordDirectory,
    origins,
    resolvedStack,
  }) {
    const stack = resolvedStack.toHash()
    const packages = installedPackages.map(it => ({
      name: it.name,
      version: it.version,
      kind: it.kind,
    }))
    const skills = this.Ctor.createSkillResolver({
      workingDirectoryPath: this.workingDirectoryPath,
      installedPackages,
      equipRecordDirectory,
      origins,
    })
      .buildSkills()

    return {
      schemaVersion: STACK_FORMAT.SCHEMA_VERSION,
      horaCore: this.horaCoreVersion,
      stack,
      packages,
      origins,
      skills,
    }
  }

  /**
   * Warn of every parent scope a lookup looks past because it cannot be read, without stopping.
   *
   * @returns {void}
   */
  warnOfSkippedScopes () {
    this.Ctor.InstalledPackageCtor.collectSkippedScopePaths({
      workingDirectoryPath: this.workingDirectoryPath,
    })
      .forEach(it => {
        this.logger.warn(this.buildSkippedScopeWarning({ scopePath: it }))
      })
  }

  /**
   * Build the warning for one parent scope a lookup looks past.
   *
   * @param {{
   *   scopePath: string
   * }} params - Parameters.
   * @returns {string} Warning naming the scope.
   */
  buildSkippedScopeWarning ({
    scopePath,
  }) {
    return `${scopePath} cannot be read, so resolve skips it as Node resolution does. A package installed only there is left out.`
  }

  /**
   * Warn of every project skill that replaces a shipped one, without stopping.
   *
   * @param {{
   *   installedPackages: Array<InstalledPackage>
   * }} params - Parameters.
   * @returns {void}
   */
  warnOfShadowedSkills ({
    installedPackages,
  }) {
    this.Ctor.createShadowedSkillInspector({
      workingDirectoryPath: this.workingDirectoryPath,
      installedPackages,
    })
      .collectWarnings()
      .forEach(it => {
        this.logger.warn(it)
      })
  }

  /**
   * Build the line that tells what the command did to the file.
   *
   * @param {{
   *   isWritten: boolean
   * }} params - Parameters.
   * @returns {string} Line to log.
   */
  buildResultMessage ({
    isWritten,
  }) {
    const relativePath = STACK_FORMAT.RESOLVED_SEGMENTS.join('/')

    if (isWritten) {
      return `Wrote ${relativePath}`
    }

    return `${relativePath} is up to date`
  }

  /**
   * Stop with the reasons joined into one line when there are any.
   *
   * @param {{
   *   problems: Array<string>
   * }} params - Parameters.
   * @returns {void}
   * @throws {Error} When there is a problem.
   */
  stopOnProblems ({
    problems,
  }) {
    if (problems.length === 0) {
      return
    }

    throw new Error(`${problems.join('. ')}.`)
  }
}
