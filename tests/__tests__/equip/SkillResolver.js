import fs from 'node:fs'
import path from 'node:path'

import SkillResolver from '../../../lib/equip/SkillResolver.js'

import ResolveProjectFixture from '../../tools/ResolveProjectFixture.js'

describe('SkillResolver', () => {
  describe('constructor', () => {
    describe('should keep property', () => {
      const args = {
        workingDirectoryPath: '/tmp/acme',
        installedPackages: [],
        equipRecordDirectory: {},
        origins: [],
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
          const resolver = new SkillResolver({
            ...args,
            workingDirectoryPath: input.workingDirectoryPath,
          })

          expect(resolver)
            .toHaveProperty('workingDirectoryPath', expected)
        })
      })

      describe('#installedPackages', () => {
        const alphaPackages = [
          {
            name: 'acme-package',
          },
        ]

        const cases = [
          {
            input: {
              installedPackages: alphaPackages,
            },
            expected: alphaPackages,
          },
          {
            input: {
              installedPackages: [],
            },
            expected: [],
          },
        ]

        test.each(cases)('installedPackages: $input.installedPackages', ({ input, expected }) => {
          const resolver = new SkillResolver({
            ...args,
            installedPackages: input.installedPackages,
          })

          expect(resolver)
            .toHaveProperty('installedPackages', expected)
        })
      })

      describe('#equipRecordDirectory', () => {
        const alphaDirectory = {
          name: 'acme-directory',
        }
        const betaDirectory = {
          name: 'sample-directory',
        }

        const cases = [
          {
            input: {
              equipRecordDirectory: alphaDirectory,
            },
            expected: alphaDirectory,
          },
          {
            input: {
              equipRecordDirectory: betaDirectory,
            },
            expected: betaDirectory,
          },
        ]

        test.each(cases)('equipRecordDirectory: $input.equipRecordDirectory', ({ input, expected }) => {
          const resolver = new SkillResolver({
            ...args,
            equipRecordDirectory: input.equipRecordDirectory,
          })

          expect(resolver)
            .toHaveProperty('equipRecordDirectory', expected)
        })
      })

      describe('#origins', () => {
        const alphaOrigins = [
          {
            name: 'acme-api',
          },
        ]

        const cases = [
          {
            input: {
              origins: alphaOrigins,
            },
            expected: alphaOrigins,
          },
          {
            input: {
              origins: [],
            },
            expected: [],
          },
        ]

        test.each(cases)('origins: $input.origins', ({ input, expected }) => {
          const resolver = new SkillResolver({
            ...args,
            origins: input.origins,
          })

          expect(resolver)
            .toHaveProperty('origins', expected)
        })
      })
    })
  })
})

describe('SkillResolver', () => {
  describe('.create()', () => {
    describe('should be an instance of own class', () => {
      const cases = [
        {
          input: {
            workingDirectoryPath: '/tmp/acme',
            installedPackages: [],
            equipRecordDirectory: {},
            origins: [],
          },
        },
        {
          input: {
            workingDirectoryPath: '/tmp/sample-app',
            installedPackages: [],
            equipRecordDirectory: {},
            origins: [
              {
                name: 'acme-api',
              },
            ],
          },
        },
      ]

      test.each(cases)('workingDirectoryPath: $input.workingDirectoryPath', ({ input }) => {
        const received = SkillResolver.create(input)

        expect(received)
          .toBeInstanceOf(SkillResolver)
      })
    })

    describe('should call constructor', () => {
      const cases = [
        {
          tally: {
            workingDirectoryPath: '/tmp/acme',
            installedPackages: [],
            equipRecordDirectory: {},
            origins: [],
          },
        },
        {
          tally: {
            workingDirectoryPath: '/tmp/sample-app',
            installedPackages: [],
            equipRecordDirectory: {},
            origins: [
              {
                name: 'acme-api',
              },
            ],
          },
        },
      ]

      test.each(cases)('workingDirectoryPath: $tally.workingDirectoryPath', ({ tally }) => {
        const SpyClass = constructorSpy.spyOn(SkillResolver)

        SpyClass.create(tally)

        expect(SpyClass.__spy__)
          .toHaveBeenCalledWith(tally)
      })
    })
  })
})

describe('SkillResolver', () => {
  describe('.get:fs', () => {
    describe('when called as is', () => {
      test('should be fixed value', () => {
        const received = SkillResolver.fs

        expect(received)
          .toBe(fs) // same reference
      })
    })
  })
})

describe('SkillResolver', () => {
  describe('.get:path', () => {
    describe('when called as is', () => {
      test('should be fixed value', () => {
        const received = SkillResolver.path

        expect(received)
          .toBe(path) // same reference
      })
    })
  })
})

describe('SkillResolver', () => {
  describe('.normalize()', () => {
    describe('should sort the names and drop the repeated ones', () => {
      const cases = [
        {
          input: {
            names: ['sample-b', 'sample-a', 'sample-b'],
          },
          expected: ['sample-a', 'sample-b'],
        },
        {
          input: {
            names: [],
          },
          expected: [],
        },
      ]

      test.each(cases)('names: $input.names', ({ input, expected }) => {
        const received = SkillResolver.normalize(input)

        expect(received)
          .toEqual(expected)
      })
    })
  })
})

describe('SkillResolver', () => {
  describe('#get:Ctor', () => {
    class AlphaSkillResolver extends SkillResolver {}

    class BetaSkillResolver extends SkillResolver {}

    describe('should be constructor of instance', () => {
      const cases = [
        {
          input: {
            ResolverCtor: SkillResolver,
          },
          expected: SkillResolver,
        },
        {
          input: {
            ResolverCtor: AlphaSkillResolver,
          },
          expected: AlphaSkillResolver,
        },
        {
          input: {
            ResolverCtor: BetaSkillResolver,
          },
          expected: BetaSkillResolver,
        },
      ]

      test.each(cases)('ResolverCtor: $input.ResolverCtor.name', ({ input, expected }) => {
        const resolver = input.ResolverCtor.create({
          workingDirectoryPath: '/tmp/acme',
          installedPackages: [],
          equipRecordDirectory: {},
          origins: [],
        })

        const received = resolver.Ctor

        expect(received)
          .toBe(expected)
      })
    })
  })
})

describe('SkillResolver', () => {
  describe('#buildSkills()', () => {
    const missingPath = '/tmp/acme-missing-project'
    const corePackage = {
      collectAnyRowSkillNames: () => ['sample-core', 'sample-any'],
      collectOriginSkillNames: () => ['sample-core-js'],
    }
    const protocolPackage = {
      collectAnyRowSkillNames: () => ['sample-any'],
      collectOriginSkillNames: ({ originHash }) => originHash.serves.map(it => `sample-${it}`),
    }

    describe('should build the skills usable on every row and by origin', () => {
      const cases = [
        {
          input: {
            installedPackages: [],
            origins: [],
          },
          expected: {
            anyRow: [],
            byOrigin: {},
          },
        },
        {
          input: {
            installedPackages: [
              corePackage,
              protocolPackage,
            ],
            origins: [
              {
                name: 'acme-api',
                serves: ['rest'],
              },
              {
                name: 'acme-web',
                serves: [],
              },
            ],
          },
          expected: {
            anyRow: ['sample-any', 'sample-core'],
            byOrigin: {
              'acme-api': ['sample-core-js', 'sample-rest'],
              'acme-web': ['sample-core-js'],
            },
          },
        },
      ]

      test.each(cases)('origins: $input.origins', ({ input, expected }) => {
        const resolver = SkillResolver.create({
          workingDirectoryPath: missingPath,
          installedPackages: input.installedPackages,
          equipRecordDirectory: {},
          origins: input.origins,
        })

        const received = resolver.buildSkills()

        expect(received)
          .toEqual(expected)
      })
    })

    describe('should add the skills the project wrote itself to anyRow', () => {
      test('should merge them with the skills of the packages', () => {
        const fixture = ResolveProjectFixture.create()

        fixture.writeText({
          relativePath: '.claude/skills/own-skill/SKILL.md',
          text: '# own\n',
        })

        const resolver = SkillResolver.create({
          workingDirectoryPath: fixture.rootPath,
          installedPackages: [corePackage],
          equipRecordDirectory: {
            collectAllNames: () => [],
          },
          origins: [],
        })

        const received = resolver.buildSkills()

        fixture.remove()

        expect(received.anyRow)
          .toEqual(['own-skill', 'sample-any', 'sample-core'])
      })
    })
  })
})

describe('SkillResolver', () => {
  describe('#buildOriginEntry()', () => {
    const protocolPackage = {
      collectOriginSkillNames: ({ originHash }) => originHash.serves.map(it => `sample-${it}`),
    }

    describe('should pair the name of the origin with its sorted distinct skills', () => {
      const cases = [
        {
          input: {
            originHash: {
              name: 'acme-api',
              serves: ['rest', 'graphql'],
            },
          },
          expected: ['acme-api', ['sample-graphql', 'sample-rest']],
        },
        {
          input: {
            originHash: {
              name: 'acme-web',
              serves: [],
            },
          },
          expected: ['acme-web', []],
        },
      ]

      test.each(cases)('name: $input.originHash.name', ({ input, expected }) => {
        const resolver = SkillResolver.create({
          workingDirectoryPath: '/tmp/acme',
          installedPackages: [
            protocolPackage,
            protocolPackage,
          ],
          equipRecordDirectory: {},
          origins: [],
        })

        const received = resolver.buildOriginEntry(input)

        expect(received)
          .toEqual(expected)
      })
    })
  })
})

describe('SkillResolver', () => {
  describe('#collectOwnSkillNames()', () => {
    describe('should collect the skill directories no installer placed', () => {
      const cases = [
        {
          input: {
            fileNames: [],
            installedNames: [],
          },
          expected: [],
        },
        {
          input: {
            fileNames: [
              'own-skill/SKILL.md',
              'not-a-skill/README.md',
              'installed-skill/SKILL.md',
            ],
            installedNames: ['installed-skill'],
          },
          expected: ['own-skill'],
        },
      ]

      test.each(cases)('fileNames: $input.fileNames', ({ input, expected }) => {
        const fixture = ResolveProjectFixture.create()

        input.fileNames.forEach(it => {
          fixture.writeText({
            relativePath: `.claude/skills/${it}`,
            text: '# skill\n',
          })
        })

        const resolver = SkillResolver.create({
          workingDirectoryPath: fixture.rootPath,
          installedPackages: [],
          equipRecordDirectory: {
            collectAllNames: () => input.installedNames,
          },
          origins: [],
        })

        const received = resolver.collectOwnSkillNames()

        fixture.remove()

        expect(received)
          .toEqual(expected)
      })
    })
  })
})

describe('SkillResolver', () => {
  describe('#hasSkillFile()', () => {
    describe('should tell whether the directory holds its SKILL.md', () => {
      const cases = [
        {
          input: {
            fileName: 'own-skill/SKILL.md',
            directoryName: 'own-skill',
          },
          expected: true,
        },
        {
          input: {
            fileName: 'own-skill/README.md',
            directoryName: 'own-skill',
          },
          expected: false,
        },
      ]

      test.each(cases)('fileName: $input.fileName', ({ input, expected }) => {
        const fixture = ResolveProjectFixture.create()

        fixture.writeText({
          relativePath: `.claude/skills/${input.fileName}`,
          text: '# skill\n',
        })

        const resolver = SkillResolver.create({
          workingDirectoryPath: fixture.rootPath,
          installedPackages: [],
          equipRecordDirectory: {},
          origins: [],
        })

        const received = resolver.hasSkillFile({
          skillsPath: fixture.buildPath({ relativePath: '.claude/skills' }),
          directoryName: input.directoryName,
        })

        fixture.remove()

        expect(received)
          .toBe(expected)
      })
    })
  })
})
