import fs from 'node:fs'
import path from 'node:path'

import InstalledPackage from '../../../lib/equip/InstalledPackage.js'
import PackageScopeLocator from '../../../lib/equip/PackageScopeLocator.js'
import StackResolveCommand from '../../../lib/equip/StackResolveCommand.js'
import StackResolvedFile from '../../../lib/equip/StackResolvedFile.js'

import ResolveProjectFixture from '../../tools/ResolveProjectFixture.js'

const memberRelativePath = 'packages/sample-app'

const samplePackageNames = [
  '@openreachtech/hora',
  '@openreachtech/hora-skills-sample-api',
  '@openreachtech/hora-skills-sample-core',
  '@openreachtech/hora-skills-sample-protocols',
  '@openreachtech/hora-skills-sample-web',
]

/**
 * Build a workspace whose packages sit in the root `node_modules`, equipped in one member.
 *
 * @returns {ResolveProjectFixture} Fixture of the workspace.
 */
const createWorkspaceFixture = () => {
  const fixture = ResolveProjectFixture.create()

  fixture.installSampleProject()
  fixture.writeJson({
    relativePath: `${memberRelativePath}/package.json`,
    hash: {
      name: 'sample-app',
      dependencies: {
        '@openreachtech/hora-skills-sample-api': '^0.7.0',
        '@openreachtech/hora-skills-sample-web': '^0.10.0',
      },
      devDependencies: {
        '@openreachtech/hora': '^0.19.0',
        '@openreachtech/hora-skills-sample-core': '^0.5.0',
      },
      peerDependencies: {
        '@openreachtech/hora-skills-sample-protocols': '^1.0.0',
      },
    },
  })
  fs.renameSync(
    fixture.buildPath({ relativePath: '.hora' }),
    fixture.buildPath({ relativePath: `${memberRelativePath}/.hora` })
  )
  fs.renameSync(
    fixture.buildPath({ relativePath: '.claude' }),
    fixture.buildPath({ relativePath: `${memberRelativePath}/.claude` })
  )

  return fixture
}

/**
 * Run resolve in the member of a workspace.
 *
 * @param {{
 *   fixture: ResolveProjectFixture
 *   CommandCtor?: typeof StackResolveCommand
 *   resolvedFile?: StackResolvedFile | { writeResolved: Function }
 *   logger?: Pick<Console, 'log' | 'error' | 'warn'>
 * }} params - Parameters.
 * @returns {number} Exit code.
 */
const runMemberResolve = ({
  fixture,
  CommandCtor = StackResolveCommand,
  resolvedFile = StackResolvedFile.create({
    workingDirectoryPath: fixture.buildPath({ relativePath: memberRelativePath }),
  }),
  logger = {
    log: () => {},
    error: () => {},
    warn: () => {},
  },
}) => CommandCtor.create({
  workingDirectoryPath: fixture.buildPath({ relativePath: memberRelativePath }),
  resolvedFile,
  logger,
  horaCoreVersion: '0.19.0',
})
  .resolveStack()

const readMemberResolved = ({ fixture }) => JSON.parse(fixture.readText({
  relativePath: `${memberRelativePath}/.hora/stack/resolved.json`,
}))

/**
 * Check a path, failing on the ones that hold a segment.
 *
 * @param {{
 *   deniedSegment: string
 *   targetPath: string
 *   error: Error
 * }} params - Parameters.
 * @returns {fs.Stats} Stats of the path.
 * @throws {Error} The given error, when the path holds the segment.
 */
const statOutside = ({
  deniedSegment,
  targetPath,
  error,
}) => {
  if (targetPath.includes(deniedSegment)) {
    throw error
  }

  return fs.statSync(targetPath)
}

describe('StackResolveCommand', () => {
  describe('#resolveStack()', () => {
    describe('in a workspace member whose packages are hoisted to the root', () => {
      test('should write the hoisted packages and their pages relative to the member', () => {
        const fixture = createWorkspaceFixture()

        const received = runMemberResolve({ fixture })
        const resolved = readMemberResolved({ fixture })

        fixture.remove()

        const apiPackagePath = '../../node_modules/@openreachtech/hora-skills-sample-api/dist/stack'

        expect(received)
          .toBe(0)
        expect(resolved.packages.map(it => it.name))
          .toEqual(samplePackageNames)
        expect(resolved.origins[0].pages)
          .toEqual({
            origin: `${apiPackagePath}/origins/acme-api.md`,
            middleware: `${apiPackagePath}/middleware.md`,
            artifacts: `${apiPackagePath}/artifacts.md`,
          })
      })
    })

    describe('in a workspace member beside a sibling that alone depends on a hoisted package', () => {
      test('should leave the sibling\'s package out, and not stop', () => {
        const fixture = createWorkspaceFixture()

        fixture.installPackage({
          directoryName: 'sample-extra',
          skillNames: ['sample-extra-skill'],
          isEquipped: false,
        })
        fixture.writeJson({
          relativePath: 'packages/sample-other/package.json',
          hash: {
            name: 'sample-other',
            dependencies: { '@openreachtech/sample-extra': '^1.0.0' },
          },
        })

        const received = runMemberResolve({ fixture })
        const resolved = readMemberResolved({ fixture })

        fixture.remove()

        expect(received)
          .toBe(0)
        expect(resolved.packages.map(it => it.name))
          .toEqual(samplePackageNames)
      })
    })

    describe('with a scope directory that cannot be read', () => {
      class PermissionError extends Error {
        code = 'EACCES'
      }

      class DeniedPackageScopeLocator extends PackageScopeLocator {
        static get fs () {
          return {
            ...fs,
            readdirSync: () => {
              throw new PermissionError('EACCES: permission denied, scandir')
            },
          }
        }
      }

      class DeniedInstalledPackage extends InstalledPackage {
        static get PackageScopeLocatorCtor () {
          return DeniedPackageScopeLocator
        }
      }

      class DeniedStackResolveCommand extends StackResolveCommand {
        static get InstalledPackageCtor () {
          return DeniedInstalledPackage
        }
      }

      test('should stop with the readdir error and write nothing', () => {
        const fixture = createWorkspaceFixture()
        const resolvedFile = {
          writeResolved: jest.fn(),
        }

        const receivedRun = () => runMemberResolve({
          fixture,
          CommandCtor: DeniedStackResolveCommand,
          resolvedFile,
        })

        expect(receivedRun)
          .toThrow('EACCES')
        expect(resolvedFile.writeResolved)
          .not.toHaveBeenCalled()

        fixture.remove()
      })
    })

    describe('with a declared hoisted package whose manifest check fails for another reason than a denied scope', () => {
      class InputOutputError extends Error {
        code = 'EIO'
      }

      class FailingPackageScopeLocator extends PackageScopeLocator {
        static get fs () {
          return {
            ...fs,
            statSync: () => {
              throw new InputOutputError('EIO: i/o error, stat')
            },
          }
        }
      }

      class FailingInstalledPackage extends InstalledPackage {
        static get PackageScopeLocatorCtor () {
          return FailingPackageScopeLocator
        }
      }

      class FailingStackResolveCommand extends StackResolveCommand {
        static get InstalledPackageCtor () {
          return FailingInstalledPackage
        }
      }

      test('should stop with the stat error and write nothing', () => {
        const fixture = createWorkspaceFixture()
        const resolvedFile = {
          writeResolved: jest.fn(),
        }

        const receivedRun = () => runMemberResolve({
          fixture,
          CommandCtor: FailingStackResolveCommand,
          resolvedFile,
        })

        expect(receivedRun)
          .toThrow('EIO')
        expect(resolvedFile.writeResolved)
          .not.toHaveBeenCalled()

        fixture.remove()
      })
    })

    describe('with a declared hoisted package behind a parent scope that cannot be read', () => {
      const parentScopeRelativePath = 'packages/node_modules/@openreachtech'

      class PermissionError extends Error {
        code = 'EACCES'
      }

      class DeniedPackageScopeLocator extends PackageScopeLocator {
        static get fs () {
          return {
            ...fs,
            statSync: targetPath => statOutside({
              deniedSegment: path.normalize(`/${parentScopeRelativePath}/`),
              targetPath,
              error: new PermissionError('EACCES: permission denied, stat'),
            }),
          }
        }
      }

      class DeniedInstalledPackage extends InstalledPackage {
        static get PackageScopeLocatorCtor () {
          return DeniedPackageScopeLocator
        }
      }

      class DeniedStackResolveCommand extends StackResolveCommand {
        static get InstalledPackageCtor () {
          return DeniedInstalledPackage
        }
      }

      test('should resolve the copy above it, warn naming the scope, and exit zero', () => {
        const fixture = createWorkspaceFixture()
        const parentScopePath = fixture.buildPath({ relativePath: parentScopeRelativePath })
        const logger = {
          log: () => {},
          error: () => {},
          warn: () => {},
        }
        const warnSpy = jest.spyOn(logger, 'warn')

        fixture.writeJson({
          relativePath: 'packages/node_modules/@openreachtech/hora-skills-sample-api/package.json',
          hash: {
            name: '@openreachtech/hora-skills-sample-api',
            version: '0.6.0',
          },
        })

        const received = runMemberResolve({
          fixture,
          CommandCtor: DeniedStackResolveCommand,
          logger,
        })
        const { packages } = readMemberResolved({ fixture })

        fixture.remove()

        expect(received)
          .toBe(0)
        expect(packages)
          .toContainEqual({
            name: '@openreachtech/hora-skills-sample-api',
            version: '0.7.0',
            kind: 'origin',
          })
        expect(warnSpy)
          .toHaveBeenCalledWith(`${parentScopePath} cannot be read, so resolve skips it as Node resolution does. A package installed only there is left out.`)
        expect(warnSpy)
          .toHaveBeenCalledTimes(1)
      })
    })

    describe('with a member package.json that cannot be read', () => {
      class PermissionError extends Error {
        code = 'EACCES'
      }

      class DeniedPackageScopeLocator extends PackageScopeLocator {
        static get fs () {
          return {
            ...fs,
            readFileSync: () => {
              throw new PermissionError('EACCES: permission denied, open')
            },
          }
        }
      }

      class DeniedInstalledPackage extends InstalledPackage {
        static get PackageScopeLocatorCtor () {
          return DeniedPackageScopeLocator
        }
      }

      class DeniedStackResolveCommand extends StackResolveCommand {
        static get InstalledPackageCtor () {
          return DeniedInstalledPackage
        }
      }

      test('should stop with the read error and write nothing', () => {
        const fixture = createWorkspaceFixture()
        const resolvedFile = {
          writeResolved: jest.fn(),
        }

        const receivedRun = () => runMemberResolve({
          fixture,
          CommandCtor: DeniedStackResolveCommand,
          resolvedFile,
        })

        expect(receivedRun)
          .toThrow('EACCES')
        expect(resolvedFile.writeResolved)
          .not.toHaveBeenCalled()

        fixture.remove()
      })

      test('should stop on invalid JSON and write nothing', () => {
        const fixture = createWorkspaceFixture()
        const resolvedFile = {
          writeResolved: jest.fn(),
        }

        fixture.writeText({
          relativePath: `${memberRelativePath}/package.json`,
          text: '{',
        })

        const receivedRun = () => runMemberResolve({
          fixture,
          resolvedFile,
        })

        expect(receivedRun)
          .toThrow('package.json')
        expect(resolvedFile.writeResolved)
          .not.toHaveBeenCalled()

        fixture.remove()
      })
    })
  })
})
