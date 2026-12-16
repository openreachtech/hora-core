import InstalledPackage from '../../../lib/equip/InstalledPackage.js'
import SkillResolver from '../../../lib/equip/SkillResolver.js'
import StackResolveCommand from '../../../lib/equip/StackResolveCommand.js'

import ResolveProjectFixture from '../../tools/ResolveProjectFixture.js'

const buildLogger = () => ({
  log: () => {},
  error: () => {},
})

const buildCommand = ({
  workingDirectoryPath = '/tmp/acme-missing-project',
  logger = buildLogger(),
  horaCoreVersion = '0.19.0',
} = {}) => StackResolveCommand.create({
  workingDirectoryPath,
  resolvedFile: {},
  logger,
  horaCoreVersion,
})

describe('StackResolveCommand', () => {
  describe('constructor', () => {
    describe('should keep property', () => {
      const logger = buildLogger()
      const args = {
        workingDirectoryPath: '/tmp/acme',
        resolvedFile: {},
        logger,
        horaCoreVersion: '0.19.0',
      }

      describe('#workingDirectoryPath', () => {
        const cases = [
          {
            input: {
              workingDirectoryPath: '/tmp/acme',
            },
            expected: '/tmp/acme',
          },
          {
            input: {
              workingDirectoryPath: '/tmp/sample-app',
            },
            expected: '/tmp/sample-app',
          },
        ]

        test.each(cases)('workingDirectoryPath: $input.workingDirectoryPath', ({ input, expected }) => {
          const command = new StackResolveCommand({
            ...args,
            workingDirectoryPath: input.workingDirectoryPath,
          })

          expect(command)
            .toHaveProperty('workingDirectoryPath', expected)
        })
      })

      describe('#resolvedFile', () => {
        const alphaFile = {
          name: 'acme-file',
        }
        const betaFile = {
          name: 'sample-file',
        }

        const cases = [
          {
            input: {
              resolvedFile: alphaFile,
            },
            expected: alphaFile,
          },
          {
            input: {
              resolvedFile: betaFile,
            },
            expected: betaFile,
          },
        ]

        test.each(cases)('resolvedFile: $input.resolvedFile', ({ input, expected }) => {
          const command = new StackResolveCommand({
            ...args,
            resolvedFile: input.resolvedFile,
          })

          expect(command)
            .toHaveProperty('resolvedFile', expected)
        })
      })

      describe('#logger', () => {
        const cases = [
          {
            input: {
              logger,
            },
            expected: logger,
          },
          {
            input: {
              logger: console,
            },
            expected: console,
          },
        ]

        test.each(cases)('logger: $input.logger', ({ input, expected }) => {
          const command = new StackResolveCommand({
            ...args,
            logger: input.logger,
          })

          expect(command)
            .toHaveProperty('logger', expected)
        })
      })

      describe('#horaCoreVersion', () => {
        const cases = [
          {
            input: {
              horaCoreVersion: '0.19.0',
            },
            expected: '0.19.0',
          },
          {
            input: {
              horaCoreVersion: '1.2.3',
            },
            expected: '1.2.3',
          },
        ]

        test.each(cases)('horaCoreVersion: $input.horaCoreVersion', ({ input, expected }) => {
          const command = new StackResolveCommand({
            ...args,
            horaCoreVersion: input.horaCoreVersion,
          })

          expect(command)
            .toHaveProperty('horaCoreVersion', expected)
        })
      })
    })
  })
})

describe('StackResolveCommand', () => {
  describe('.create()', () => {
    const cases = [
      {
        input: {
          workingDirectoryPath: '/tmp/acme',
          resolvedFile: {},
          logger: console,
          horaCoreVersion: '0.19.0',
        },
      },
      {
        input: {
          workingDirectoryPath: '/tmp/sample-app',
          resolvedFile: {
            name: 'sample-file',
          },
          logger: console,
          horaCoreVersion: '1.2.3',
        },
      },
    ]

    describe('should be an instance of own class', () => {
      test.each(cases)('workingDirectoryPath: $input.workingDirectoryPath', ({ input }) => {
        const received = StackResolveCommand.create(input)

        expect(received)
          .toBeInstanceOf(StackResolveCommand)
      })
    })

    describe('should call constructor', () => {
      test.each(cases)('workingDirectoryPath: $input.workingDirectoryPath', ({ input }) => {
        const SpyClass = constructorSpy.spyOn(StackResolveCommand)

        SpyClass.create(input)

        expect(SpyClass.__spy__)
          .toHaveBeenCalledWith(input)
      })
    })
  })
})

describe('StackResolveCommand', () => {
  describe('#get:Ctor', () => {
    class AlphaStackResolveCommand extends StackResolveCommand {}

    class BetaStackResolveCommand extends StackResolveCommand {}

    describe('should be constructor of instance', () => {
      const cases = [
        {
          input: {
            CommandCtor: StackResolveCommand,
          },
          expected: StackResolveCommand,
        },
        {
          input: {
            CommandCtor: AlphaStackResolveCommand,
          },
          expected: AlphaStackResolveCommand,
        },
        {
          input: {
            CommandCtor: BetaStackResolveCommand,
          },
          expected: BetaStackResolveCommand,
        },
      ]

      test.each(cases)('CommandCtor: $input.CommandCtor.name', ({ input, expected }) => {
        const command = input.CommandCtor.create({
          workingDirectoryPath: '/tmp/acme',
          resolvedFile: {},
          logger: console,
          horaCoreVersion: '0.19.0',
        })

        const received = command.Ctor

        expect(received)
          .toBe(expected)
      })
    })
  })
})

describe('StackResolveCommand', () => {
  describe('#collectPackageProblems()', () => {
    const buildPackage = ({ name }) => ({
      name,
      collectProblems: ({ horaCoreVersion }) => [`${name} needs more than ${horaCoreVersion}`],
      collectEquipProblems: ({ equipRecordDirectory }) => [`${name} is not equipped in ${equipRecordDirectory.label}`],
    })

    describe('should collect what is wrong with each installed package', () => {
      const cases = [
        {
          input: {
            installedPackages: [],
            horaCoreVersion: '0.19.0',
          },
          expected: [],
        },
        {
          input: {
            installedPackages: [
              buildPackage({ name: 'acme-api-package' }),
              buildPackage({ name: 'acme-web-package' }),
            ],
            horaCoreVersion: '0.19.0',
          },
          expected: [
            'acme-api-package needs more than 0.19.0',
            'acme-api-package is not equipped in acme-records',
            'acme-web-package needs more than 0.19.0',
            'acme-web-package is not equipped in acme-records',
          ],
        },
      ]

      test.each(cases)('installedPackages: $input.installedPackages.length packages', ({ input, expected }) => {
        const command = buildCommand({ horaCoreVersion: input.horaCoreVersion })

        const received = command.collectPackageProblems({
          installedPackages: input.installedPackages,
          equipRecordDirectory: {
            label: 'acme-records',
          },
        })

        expect(received)
          .toEqual(expected)
      })
    })

    describe('should hand whether the project has the init script to each package', () => {
      const cases = [
        {
          input: {
            hasInitScript: true,
          },
          expected: ['acme-api-package names the init script: true'],
        },
        {
          input: {
            hasInitScript: false,
          },
          expected: ['acme-api-package names the init script: false'],
        },
      ]

      test.each(cases)('hasInitScript: $input.hasInitScript', ({ input, expected }) => {
        const command = buildCommand({ horaCoreVersion: '0.19.0' })

        const received = command.collectPackageProblems({
          installedPackages: [
            {
              collectProblems: () => [],
              collectEquipProblems: ({ hasInitScript }) => [`acme-api-package names the init script: ${hasInitScript}`],
            },
          ],
          equipRecordDirectory: {
            label: 'acme-records',
          },
          hasInitScript: input.hasInitScript,
        })

        expect(received)
          .toEqual(expected)
      })
    })
  })
})

describe('StackResolveCommand', () => {
  describe('#collectCatalogRows()', () => {
    describe('should collect the rows of docs/stack/README.md', () => {
      const cases = [
        {
          input: {
            texts: [],
          },
          expected: [],
        },
        {
          input: {
            texts: [
              [
                '| Origin | Role |',
                '|---|---|',
                '| `acme-api` | backend |',
                '',
              ].join('\n'),
            ],
          },
          expected: [
            {
              name: 'acme-api',
              cells: {
                Origin: 'acme-api',
                Role: 'backend',
              },
            },
          ],
        },
      ]

      test.each(cases)('texts: $input.texts', ({ input, expected }) => {
        const fixture = ResolveProjectFixture.create()

        input.texts.forEach(it => {
          fixture.writeText({
            relativePath: 'docs/stack/README.md',
            text: it,
          })
        })

        const command = buildCommand({ workingDirectoryPath: fixture.rootPath })

        const received = command.collectCatalogRows()

        fixture.remove()

        expect(received)
          .toEqual(expected)
      })
    })
  })
})

describe('StackResolveCommand', () => {
  describe('#buildResolvedDocument()', () => {
    describe('should gather the stack, the packages, the origins and the skills', () => {
      const cases = [
        {
          input: {
            installedPackages: [],
            origins: [],
            horaCoreVersion: '0.19.0',
          },
          expected: {
            schemaVersion: 1,
            horaCore: '0.19.0',
            stack: {
              backend: null,
            },
            packages: [],
            origins: [],
            skills: {
              anyRow: [],
              byOrigin: {},
            },
          },
        },
        {
          input: {
            installedPackages: [
              {
                name: 'acme-api-package',
                version: '0.7.0',
                kind: 'origin',
                directoryName: 'dropped',
              },
            ],
            origins: [
              {
                name: 'acme-api',
              },
            ],
            horaCoreVersion: '1.2.3',
          },
          expected: {
            schemaVersion: 1,
            horaCore: '1.2.3',
            stack: {
              backend: null,
            },
            packages: [
              {
                name: 'acme-api-package',
                version: '0.7.0',
                kind: 'origin',
              },
            ],
            origins: [
              {
                name: 'acme-api',
              },
            ],
            skills: {
              anyRow: [],
              byOrigin: {},
            },
          },
        },
      ]

      test.each(cases)('horaCoreVersion: $input.horaCoreVersion', ({ input, expected }) => {
        const equipRecordDirectory = {
          label: 'acme-records',
        }
        const createSpy = jest.spyOn(SkillResolver, 'create')
          .mockReturnValue({
            buildSkills: () => ({
              anyRow: [],
              byOrigin: {},
            }),
          })
        const command = buildCommand({
          workingDirectoryPath: '/tmp/acme',
          horaCoreVersion: input.horaCoreVersion,
        })

        const received = command.buildResolvedDocument({
          installedPackages: input.installedPackages,
          equipRecordDirectory,
          origins: input.origins,
          resolvedStack: {
            toHash: () => ({
              backend: null,
            }),
          },
        })

        expect(received)
          .toEqual(expected)
        expect(createSpy)
          .toHaveBeenCalledWith({
            workingDirectoryPath: '/tmp/acme',
            installedPackages: input.installedPackages,
            equipRecordDirectory,
            origins: input.origins,
          })
      })
    })
  })
})

describe('StackResolveCommand', () => {
  describe('#warnOfSkippedScopes()', () => {
    describe('should warn of each parent scope a lookup looks past, in order', () => {
      const cases = [
        {
          override: {
            skippedScopePaths: [
              '/tmp/acme/packages/node_modules/@openreachtech',
              '/tmp/acme/node_modules/@openreachtech',
            ],
          },
          expected: [
            ['/tmp/acme/packages/node_modules/@openreachtech cannot be read, so resolve skips it as Node resolution does. A package installed only there is left out.'],
            ['/tmp/acme/node_modules/@openreachtech cannot be read, so resolve skips it as Node resolution does. A package installed only there is left out.'],
          ],
        },
        {
          override: {
            skippedScopePaths: [
              '/tmp/node_modules/@openreachtech',
              '/node_modules/@openreachtech',
            ],
          },
          expected: [
            ['/tmp/node_modules/@openreachtech cannot be read, so resolve skips it as Node resolution does. A package installed only there is left out.'],
            ['/node_modules/@openreachtech cannot be read, so resolve skips it as Node resolution does. A package installed only there is left out.'],
          ],
        },
      ]

      test.each(cases)('skippedScopePaths: $override.skippedScopePaths', ({ override, expected }) => {
        const logger = {
          log: () => {},
          error: () => {},
          warn: () => {},
        }
        const warnSpy = jest.spyOn(logger, 'warn')
        const command = buildCommand({ logger })

        jest.spyOn(InstalledPackage, 'collectSkippedScopePaths')
          .mockReturnValue(override.skippedScopePaths)

        command.warnOfSkippedScopes()

        const [firstCall, secondCall] = expected

        expect(warnSpy)
          .toHaveBeenNthCalledWith(1, ...firstCall)
        expect(warnSpy)
          .toHaveBeenNthCalledWith(2, ...secondCall)
        expect(warnSpy)
          .toHaveBeenCalledTimes(2)
      })
    })

    describe('without a parent scope a lookup looks past', () => {
      test('should not warn', () => {
        const logger = {
          log: () => {},
          error: () => {},
          warn: () => {},
        }
        const warnSpy = jest.spyOn(logger, 'warn')
        const command = buildCommand({ logger })

        jest.spyOn(InstalledPackage, 'collectSkippedScopePaths')
          .mockReturnValue([])

        command.warnOfSkippedScopes()

        expect(warnSpy)
          .not.toHaveBeenCalled()
      })
    })
  })
})

describe('StackResolveCommand', () => {
  describe('#buildSkippedScopeWarning()', () => {
    describe('should name the scope resolve skips', () => {
      const cases = [
        {
          input: {
            scopePath: '/tmp/acme/packages/node_modules/@openreachtech',
          },
          expected: '/tmp/acme/packages/node_modules/@openreachtech cannot be read, so resolve skips it as Node resolution does. A package installed only there is left out.',
        },
        {
          input: {
            scopePath: '/node_modules/@openreachtech',
          },
          expected: '/node_modules/@openreachtech cannot be read, so resolve skips it as Node resolution does. A package installed only there is left out.',
        },
      ]

      test.each(cases)('scopePath: $input.scopePath', ({ input, expected }) => {
        const command = buildCommand()

        const received = command.buildSkippedScopeWarning(input)

        expect(received)
          .toBe(expected)
      })
    })
  })
})

describe('StackResolveCommand', () => {
  describe('#buildResultMessage()', () => {
    describe('should tell what the command did to the file', () => {
      const cases = [
        {
          input: {
            isWritten: true,
          },
          expected: 'Wrote .hora/stack/resolved.json',
        },
        {
          input: {
            isWritten: false,
          },
          expected: '.hora/stack/resolved.json is up to date',
        },
      ]

      test.each(cases)('isWritten: $input.isWritten', ({ input, expected }) => {
        const command = buildCommand()

        const received = command.buildResultMessage(input)

        expect(received)
          .toBe(expected)
      })
    })
  })
})

describe('StackResolveCommand', () => {
  describe('#stopOnProblems()', () => {
    describe('when there is no problem', () => {
      test('should return without throwing', () => {
        const command = buildCommand()

        const received = command.stopOnProblems({ problems: [] })

        expect(received)
          .toBeUndefined()
      })
    })

    describe('when there are problems', () => {
      const cases = [
        {
          input: {
            problems: ['acme-api is missing'],
          },
          expected: 'acme-api is missing.',
        },
        {
          input: {
            problems: ['acme-api is missing', 'acme-web is missing'],
          },
          expected: 'acme-api is missing. acme-web is missing.',
        },
      ]

      test.each(cases)('problems: $input.problems', ({ input, expected }) => {
        const command = buildCommand()
        const stopCall = () => command.stopOnProblems(input)

        expect(stopCall)
          .toThrow(expected)
      })
    })
  })
})
