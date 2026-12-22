import fs from 'node:fs'
import path from 'node:path'
import { fileURLToPath } from 'node:url'

import CommandLineArguments from './CommandLineArguments.js'
import HoraCoreInstaller from './HoraCoreInstaller.js'
import StackResolvedFile from './StackResolvedFile.js'
import StackResolveCommand from './StackResolveCommand.js'
import SymbolicLinkInspector from './SymbolicLinkInspector.js'

import CLI_COMMAND from './constants/CLI_COMMAND.js'

/**
 * The `hora-core` command.
 *
 * It mirrors the published `dist/` into the consuming repository's `.claude/`: every
 * directory of `dist/` is a payload, and each is carried into the directory of the same
 * name by an installer of its own.
 */
export default class HoraCoreCli {
  /**
   * Constructor.
   *
   * @param {{
   *   commandLineArguments: CommandLineArguments
   *   workingDirectoryPath: string
   *   logger: Console
   * }} params - Parameters.
   */
  constructor ({
    commandLineArguments,
    workingDirectoryPath,
    logger,
  }) {
    this.commandLineArguments = commandLineArguments
    this.workingDirectoryPath = workingDirectoryPath
    this.logger = logger
  }

  /**
   * Factory method.
   *
   * @template {X extends typeof HoraCoreCli ? X : never} T, X
   * @param {{
   *   args: Array<string>
   *   workingDirectoryPath?: string
   *   logger?: Console
   * }} params - Parameters for the factory method.
   * @returns {InstanceType<T>} Instance of this class.
   * @this {T}
   * @public
   */
  static create ({
    args,
    workingDirectoryPath = process.cwd(),
    logger = console,
  }) {
    const commandLineArguments = this.createCommandLineArguments({
      args,
    })

    return new this({
      commandLineArguments,
      workingDirectoryPath,
      logger,
    })
  }

  /**
   * Constructor of the command line arguments.
   *
   * @returns {typeof CommandLineArguments} Constructor of the command line arguments.
   */
  static get CommandLineArgumentsCtor () {
    return CommandLineArguments
  }

  /**
   * Constructor of the installer.
   *
   * @returns {typeof HoraCoreInstaller} Constructor of the installer.
   */
  static get HoraCoreInstallerCtor () {
    return HoraCoreInstaller
  }

  /**
   * Constructor of the command that resolves the stack.
   *
   * @returns {typeof StackResolveCommand} Constructor of the command.
   */
  static get StackResolveCommandCtor () {
    return StackResolveCommand
  }

  /**
   * Constructor of the file the stack is resolved into.
   *
   * @returns {typeof StackResolvedFile} Constructor of the file.
   */
  static get StackResolvedFileCtor () {
    return StackResolvedFile
  }

  /**
   * Directory the kit is installed into, relative to the consuming repository.
   *
   * @returns {Array<string>} Path segments of the default target directory.
   */
  static get defaultTargetDirectorySegments () {
    return [
      '.claude',
    ]
  }

  /**
   * Build the path of the kit shipped inside this package.
   *
   * @returns {string} Absolute path of `dist/`.
   */
  static buildDistributionDirectoryPath () {
    return fileURLToPath(
      new URL('../../dist/', import.meta.url)
    )
  }

  /**
   * Build the path of every step from a base directory down to a path below it.
   *
   * The steps are what a path is reached through, so verifying a path means verifying
   * each of them — a link at any one of them redirects everything below it.
   *
   * @param {{
   *   basePath: string
   *   targetPath: string
   * }} params - Parameters.
   * @returns {Array<string>} Path of every step, the target path last.
   */
  static buildPathSteps ({
    basePath,
    targetPath,
  }) {
    return SymbolicLinkInspector.create({ basePath })
      .buildPathSteps({ targetPath })
  }

  /**
   * Build the line a failure is reported as.
   *
   * A message names the path the failure happened on, and a path can carry an entry name
   * the consuming repository chose, so the characters a terminal acts on are dropped
   * before the line reaches one. Everything a path may legitimately hold is kept.
   *
   * @param {{
   *   error: unknown
   * }} params - Parameters.
   * @returns {string} Line reporting the failure.
   */
  static buildFailureMessage ({
    error,
  }) {
    const message = error instanceof Error
      ? error.message
      : String(error)

    return [
      ...message,
    ]
      .map(it => this.buildPrintableCharacter({ character: it }))
      .join('')
  }

  /**
   * Build the character a terminal prints in place of one it would act on.
   *
   * @param {{
   *   character: string
   * }} params - Parameters.
   * @returns {string} The character itself, or the one standing for it.
   */
  static buildPrintableCharacter ({
    character,
  }) {
    const codePoint = character.codePointAt(0)

    if (codePoint >= 0x20 && !(codePoint >= 0x7f && codePoint <= 0x9f)) {
      return character
    }

    return '?'
  }

  /**
   * Usage text.
   *
   * @returns {string} Usage text.
   */
  static get usageText () {
    return [
      'Usage: hora-core <command> [options]',
      '',
      'Commands:',
      '  install    Install the kit, replacing what the previous run installed',
      '  list       Print the entries the kit installs, installing nothing',
      '  uninstall  Remove every entry this package installed, and any of your own',
      '             named like a kit entry (such as .claude/skills/hora-setup)',
      '  resolve    Write .hora/stack/resolved.json from the installed packages',
      '  help       Print this text',
      '',
      'Options:',
      '  --dir <path>  Directory to install into (default: .claude)',
      '',
      'Every directory of the published dist/ is carried into a directory of the same',
      'name below it, and whatever that directory already holds is left in place.',
    ]
      .join('\n')
  }

  /**
   * Create the command line arguments.
   *
   * @param {{
   *   args: Array<string>
   * }} params - Parameters.
   * @returns {CommandLineArguments} Command line arguments.
   */
  static createCommandLineArguments ({
    args,
  }) {
    return this.CommandLineArgumentsCtor.create({
      args,
    })
  }

  /**
   * Create the installer of one payload.
   *
   * @param {{
   *   workingDirectoryPath: string
   *   sourceDirectoryPath: string
   *   targetDirectoryPath: string
   * }} params - Parameters.
   * @returns {HoraCoreInstaller} Installer.
   */
  static createHoraCoreInstaller ({
    workingDirectoryPath,
    sourceDirectoryPath,
    targetDirectoryPath,
  }) {
    return this.HoraCoreInstallerCtor.create({
      workingDirectoryPath,
      sourceDirectoryPath,
      targetDirectoryPath,
    })
  }

  /**
   * Create the file `resolve` writes.
   *
   * @param {{
   *   workingDirectoryPath: string
   * }} params - Parameters.
   * @returns {StackResolvedFile} Resolved file.
   */
  static createStackResolvedFile ({
    workingDirectoryPath,
  }) {
    return this.StackResolvedFileCtor.create({
      workingDirectoryPath,
    })
  }

  /**
   * Constructor of this instance.
   *
   * @returns {typeof HoraCoreCli} Constructor of this instance.
   */
  get Ctor () {
    return /** @type {typeof HoraCoreCli} */ (this.constructor)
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
   * Node path module.
   *
   * @returns {typeof path} Node path module.
   */
  get path () {
    return path
  }

  /**
   * Run the command, reporting whatever it raises.
   *
   * A command reaches the file system of a repository this package knows nothing about, so
   * a failure it cannot help is ordinary: a payload directory that is a file, a `.claude/`
   * that is read only, a disk with nothing left. None of them is worth a stack trace, so
   * the command reports what it raised and ends with a failing exit code.
   *
   * @returns {number} Exit code.
   * @public
   */
  run () {
    try {
      return this.dispatch()
    } catch (error) {
      return this.reportFailure({ error })
    }
  }

  /**
   * Dispatch to the command.
   *
   * @returns {number} Exit code.
   */
  dispatch () {
    const command = this.commandLineArguments.extractCommand()
      ?? CLI_COMMAND.HELP

    if (command === CLI_COMMAND.INSTALL) {
      return this.runInstall()
    }

    if (command === CLI_COMMAND.LIST) {
      return this.runSelection()
    }

    if (command === CLI_COMMAND.UNINSTALL) {
      return this.runUninstall()
    }

    if (command === CLI_COMMAND.RESOLVE) {
      return this.runResolve()
    }

    if (command === CLI_COMMAND.HELP) {
      return this.runHelp()
    }

    return this.reportUnknownCommand({
      command,
    })
  }

  /**
   * Install every payload.
   *
   * @returns {number} Exit code.
   */
  runInstall () {
    const verifiedExitCode = this.verifyPaths()

    if (verifiedExitCode !== 0) {
      return verifiedExitCode
    }

    this.buildHoraCoreInstallers()
      .map(it => ({
        targetDirectoryPath: it.targetDirectoryPath,
        installResult: it.install(),
      }))
      .forEach(it => {
        this.logger.log(`Removed ${it.installResult.removedEntryNames.length} entries from ${it.targetDirectoryPath}`)
        this.logger.log(`Installed ${it.installResult.installedEntryNames.length} entries into ${it.targetDirectoryPath}`)
      })

    return 0
  }

  /**
   * Build one installer per payload.
   *
   * @returns {Array<HoraCoreInstaller>} Installers, one per payload.
   */
  buildHoraCoreInstallers () {
    const distributionDirectoryPath = this.Ctor.buildDistributionDirectoryPath()
    const targetDirectoryPath = this.buildTargetDirectoryPath()

    return this.collectPayloadNames()
      .map(it => this.Ctor.createHoraCoreInstaller({
        workingDirectoryPath: this.workingDirectoryPath,
        sourceDirectoryPath: this.path.join(distributionDirectoryPath, it),
        targetDirectoryPath: this.path.join(targetDirectoryPath, it),
      }))
  }

  /**
   * Collect the payloads this package publishes.
   *
   * @returns {Array<string>} Names of the entries of `dist/`.
   */
  collectPayloadNames () {
    const directoryPath = this.Ctor.buildDistributionDirectoryPath()

    if (!this.fs.existsSync(directoryPath)) {
      return []
    }

    return this.fs.readdirSync(directoryPath)
      .toSorted()
  }

  /**
   * Build the directory the kit is installed into.
   *
   * @returns {string} Target directory path.
   */
  buildTargetDirectoryPath () {
    const specifiedPath = this.commandLineArguments.extractTargetDirectoryPath()

    if (specifiedPath) {
      return this.path.resolve(
        this.workingDirectoryPath,
        specifiedPath
      )
    }

    return this.path.join(
      this.workingDirectoryPath,
      ...this.Ctor.defaultTargetDirectorySegments
    )
  }

  /**
   * Build the directory an installation is verified from.
   *
   * A `--dir` is named by whoever runs the command, so it is taken as given and only what
   * lies below it is verified. Without one the installation is placed inside the consuming
   * repository, and everything below that repository is verified — the directory holding
   * the payloads included, because a repository can carry that one as a link too.
   *
   * @returns {string} Directory the verification starts from.
   */
  buildVerifiedBaseDirectoryPath () {
    const specifiedPath = this.commandLineArguments.extractTargetDirectoryPath()

    if (specifiedPath) {
      return this.buildTargetDirectoryPath()
    }

    return this.workingDirectoryPath
  }

  /**
   * Tell whether a path is a symbolic link.
   *
   * A path that does not exist is not one — an installation directory is commonly absent
   * until the first run creates it.
   *
   * @param {{
   *   filePath: string
   * }} params - Parameters.
   * @returns {boolean} Whether the path is a symbolic link.
   */
  isSymbolicLink ({
    filePath,
  }) {
    try {
      return this.fs.lstatSync(filePath)
        .isSymbolicLink()
    } catch {
      return false
    }
  }

  /**
   * Tell whether a path is reached through a symbolic link.
   *
   * @param {{
   *   basePath: string
   *   targetPath: string
   * }} params - Parameters.
   * @returns {boolean} Whether the path is reached through a symbolic link.
   */
  isReachedThroughSymbolicLink ({
    basePath,
    targetPath,
  }) {
    return this.Ctor.buildPathSteps({
      basePath,
      targetPath,
    })
      .some(it => this.isSymbolicLink({ filePath: it }))
  }

  /**
   * Collect the installation directories reached through a symbolic link.
   *
   * @returns {Array<string>} Installation directories reached through a symbolic link.
   */
  collectLinkedTargetDirectoryPaths () {
    const basePath = this.buildVerifiedBaseDirectoryPath()

    return this.buildHoraCoreInstallers()
      .map(it => it.targetDirectoryPath)
      .filter(it => this.isReachedThroughSymbolicLink({
        basePath,
        targetPath: it,
      }))
  }

  /**
   * Build the path of the record an installation writes.
   *
   * The record belongs to the consuming repository rather than to an installation
   * directory, so it sits below the working directory whatever `--dir` names.
   *
   * @returns {string} Path of the record.
   */
  buildManifestFilePath () {
    return this.path.join(
      this.workingDirectoryPath,
      ...this.Ctor.HoraCoreInstallerCtor.manifestPathSegments
    )
  }

  /**
   * Collect the record's path when it is reached through a symbolic link.
   *
   * Writing the record follows a link the way any write does, so a repository carrying
   * one there hands this package the file at its far end to overwrite.
   *
   * @returns {Array<string>} Path of the record, empty when it is reached through none.
   */
  collectLinkedManifestFilePaths () {
    const filePath = this.buildManifestFilePath()

    if (!this.isReachedThroughSymbolicLink({
      basePath: this.workingDirectoryPath,
      targetPath: filePath,
    })) {
      return []
    }

    return [
      filePath,
    ]
  }

  /**
   * Verify that nothing a command writes is reached through a symbolic link.
   *
   * A link is content of the repository rather than an instruction of whoever runs the
   * command, so following one would let the repository decide where entries are written
   * and, worse, where they are removed — and where the record is written, which overwrites
   * whatever the link stands for. Nothing is carried through one, and the whole command
   * ends rather than half of it running.
   *
   * @returns {number} Exit code, zero when every path is what it appears to be.
   */
  verifyPaths () {
    const linkedPaths = [
      ...this.collectLinkedTargetDirectoryPaths(),
      ...this.collectLinkedManifestFilePaths(),
    ]

    if (linkedPaths.length === 0) {
      return 0
    }

    linkedPaths.forEach(it => {
      this.logger.error(`${it} is reached through a symbolic link.`)
    })

    this.logger.error('Nothing was changed. An installation carries nothing through a link — replace it, or give --dir the directory it resolves to.')

    return 1
  }

  /**
   * Print the entries an install would write.
   *
   * @returns {number} Exit code.
   */
  runSelection () {
    const entryNames = this.buildHoraCoreInstallers()
      .flatMap(it => it.collectDistributedEntryNames())

    entryNames.forEach(it => {
      this.logger.log(it)
    })

    this.logger.log(`${entryNames.length} entries selected`)

    return 0
  }

  /**
   * Remove every entry this package installed.
   *
   * @returns {number} Exit code.
   */
  runUninstall () {
    const verifiedExitCode = this.verifyPaths()

    if (verifiedExitCode !== 0) {
      return verifiedExitCode
    }

    this.buildHoraCoreInstallers()
      .map(it => ({
        targetDirectoryPath: it.targetDirectoryPath,
        uninstallResult: it.uninstall(),
      }))
      .forEach(it => {
        this.logger.log(`Removed ${it.uninstallResult.removedEntryNames.length} entries from ${it.targetDirectoryPath}`)
      })

    return 0
  }

  /**
   * Resolve the stack into `.hora/stack/resolved.json`.
   *
   * @returns {number} Exit code.
   */
  runResolve () {
    const resolvedFile = this.Ctor.createStackResolvedFile({
      workingDirectoryPath: this.workingDirectoryPath,
    })
    const horaCoreVersion = this.Ctor.StackResolveCommandCtor.readHoraCoreVersion()
    const resolveCommand = this.Ctor.StackResolveCommandCtor.create({
      workingDirectoryPath: this.workingDirectoryPath,
      resolvedFile,
      logger: this.logger,
      horaCoreVersion,
    })

    return resolveCommand.resolveStack()
  }

  /**
   * Report a failure raised while a command ran.
   *
   * @param {{
   *   error: unknown
   * }} params - Parameters.
   * @returns {number} Exit code.
   */
  reportFailure ({
    error,
  }) {
    this.logger.error(this.Ctor.buildFailureMessage({ error }))

    return 1
  }

  /**
   * Print the usage text.
   *
   * @returns {number} Exit code.
   */
  runHelp () {
    this.logger.log(this.Ctor.usageText)

    return 0
  }

  /**
   * Report a command this CLI does not have.
   *
   * @param {{
   *   command: string
   * }} params - Parameters.
   * @returns {number} Exit code.
   */
  reportUnknownCommand ({
    command,
  }) {
    this.logger.error(`Unknown command: ${command}`)
    this.logger.error(this.Ctor.usageText)

    return 1
  }
}
