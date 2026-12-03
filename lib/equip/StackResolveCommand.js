import fs from 'node:fs'
import path from 'node:path'
import { fileURLToPath } from 'node:url'

import CatalogTable from './CatalogTable.js'
import EquipRecordDirectory from './EquipRecordDirectory.js'
import InstalledPackage from './InstalledPackage.js'
import OriginResolver from './OriginResolver.js'
import SkillResolver from './SkillResolver.js'
import ResolvedStack from './ResolvedStack.js'
import StackFile from './StackFile.js'

import STACK_FORMAT from './constants/STACK_FORMAT.js'

/**
 * The `resolve` command: writes `.hora/stack/resolved.json` from what is installed.
 *
 * Everything is worked out in memory first, so a check that fails stops the command before
 * the file is touched.
 */
export default class StackResolveCommand {
  /**
   * Constructor.
   *
   * @param {{
   *   workingDirectoryPath: string
   *   resolvedFile: import('./StackResolvedFile.js').default
   *   logger: Pick<Console, 'log' | 'error'>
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
   *   logger: Pick<Console, 'log' | 'error'>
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
   * Read the version of this package.
   *
   * @returns {string} Version in the `package.json` of this package.
   * @public
   */
  static readHoraCoreVersion () {
    const packageHash = JSON.parse(
      fs.readFileSync(
        fileURLToPath(new URL('../../package.json', import.meta.url)),
        'utf8'
      )
    )

    return packageHash.version
  }

  /**
   * Constructor of this instance.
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
    const installedPackages = InstalledPackage.collectAll({
      workingDirectoryPath: this.workingDirectoryPath,
    })
    const equipRecordDirectory = EquipRecordDirectory.create({
      workingDirectoryPath: this.workingDirectoryPath,
    })

    this.stopOnProblems({
      problems: installedPackages.flatMap(it => [
        ...it.collectProblems({ horaCoreVersion: this.horaCoreVersion }),
        ...it.collectEquipProblems({ equipRecordDirectory }),
      ]),
    })

    const originResolver = OriginResolver.create({
      workingDirectoryPath: this.workingDirectoryPath,
      installedPackages,
      catalogRows: CatalogTable.create({
        filePath: path.join(this.workingDirectoryPath, ...STACK_FORMAT.CATALOG_SEGMENTS),
      })
        .collectRows(),
    })

    this.stopOnProblems({ problems: originResolver.collectProblems() })

    const origins = originResolver.buildOrigins()
    const stackRead = StackFile.create({
      workingDirectoryPath: this.workingDirectoryPath,
    })
      .readStack()

    this.stopOnProblems({ problems: stackRead.problems })

    const resolvedStack = ResolvedStack.create({
      stackHash: stackRead.hash,
      origins,
    })

    this.stopOnProblems({ problems: resolvedStack.collectProblems() })

    const { isWritten } = this.resolvedFile.writeResolved({
      resolvedDocument: {
        schemaVersion: STACK_FORMAT.SCHEMA_VERSION,
        horaCore: this.horaCoreVersion,
        stack: resolvedStack.toHash(),
        packages: installedPackages.map(it => ({
          name: it.name,
          version: it.version,
          kind: it.kind,
        })),
        origins,
        skills: SkillResolver.create({
          workingDirectoryPath: this.workingDirectoryPath,
          installedPackages,
          equipRecordDirectory,
          origins,
        })
          .buildSkills(),
      },
    })

    this.logger.log(isWritten
      ? `Wrote ${STACK_FORMAT.RESOLVED_SEGMENTS.join('/')}`
      : `${STACK_FORMAT.RESOLVED_SEGMENTS.join('/')} is up to date`)

    return 0
  }

  /**
   * Stop with the reasons when there are any.
   *
   * The reasons join into one line, because a failure is printed with its line breaks
   * dropped.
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
