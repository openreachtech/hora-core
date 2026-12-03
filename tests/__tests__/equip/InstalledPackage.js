import fs from 'node:fs'
import path from 'node:path'

import InstalledPackage from '../../../lib/equip/InstalledPackage.js'
import JsonFile from '../../../lib/equip/JsonFile.js'
import PackageDeclaration from '../../../lib/equip/PackageDeclaration.js'
import ValueValidator from '../../../lib/equip/ValueValidator.js'
import VersionRange from '../../../lib/equip/VersionRange.js'

import ResolveProjectFixture from '../../tools/ResolveProjectFixture.js'

describe('InstalledPackage', () => {
  describe('constructor', () => {
    const params = {
      workingDirectoryPath: '/tmp/alpha-0001',
      directoryName: 'hora-alpha',
      packageHash: { version: '1.0.0' },
      declaration: null,
      isDeclarationReadable: true,
      skillNames: ['alpha-skill'],
    }

    describe('should keep property', () => {
      describe.each(Object.keys(params))('#%s', key => {
        test('should be the given value', () => {
          const installedPackage = new InstalledPackage(params)

          expect(installedPackage)
            .toHaveProperty(key, params[key])
        })
      })
    })
  })
})

describe('InstalledPackage', () => {
  describe('.create()', () => {
    const fixture = ResolveProjectFixture.create()

    beforeAll(() => {
      fixture.installPackage({ directoryName: 'hora-alpha' })
      fixture.installPackage({ directoryName: 'hora-beta' })
    })

    afterAll(() => {
      fixture.remove()
    })

    describe('should be an instance of own class', () => {
      const cases = [
        {
          input: { directoryName: 'hora-alpha' },
        },
        {
          input: { directoryName: 'hora-missing' },
        },
      ]

      test.each(cases)('directoryName: $input.directoryName', ({ input }) => {
        const received = InstalledPackage.create({
          workingDirectoryPath: fixture.rootPath,
          directoryName: input.directoryName,
        })

        expect(received)
          .toBeInstanceOf(InstalledPackage)
      })
    })

    describe('should call constructor', () => {
      const cases = [
        {
          input: { directoryName: 'hora-alpha' },
          tally: {
            packageHash: {
              name: '@openreachtech/hora-alpha',
              version: '1.0.0',
              bin: { 'hora-alpha': 'lib/equip/cli.js' },
            },
          },
        },
        {
          input: { directoryName: 'hora-missing' },
          tally: {
            packageHash: null,
          },
        },
      ]

      test.each(cases)('directoryName: $input.directoryName', ({ input, tally }) => {
        const SpyClass = constructorSpy.spyOn(InstalledPackage)

        SpyClass.create({
          workingDirectoryPath: fixture.rootPath,
          directoryName: input.directoryName,
        })

        expect(SpyClass.__spy__)
          .toHaveBeenCalledWith(expect.objectContaining({
            workingDirectoryPath: fixture.rootPath,
            directoryName: input.directoryName,
            declaration: null,
            isDeclarationReadable: true,
            skillNames: [],
            ...tally,
          }))
      })
    })
  })
})

describe('InstalledPackage', () => {
  describe('.get:fs', () => {
    describe('when called as is', () => {
      test('should be fixed value', () => {
        const received = InstalledPackage.fs

        expect(received)
          .toBe(fs) // same reference
      })
    })
  })
})

describe('InstalledPackage', () => {
  describe('.get:path', () => {
    describe('when called as is', () => {
      test('should be fixed value', () => {
        const received = InstalledPackage.path

        expect(received)
          .toBe(path) // same reference
      })
    })
  })
})

describe('InstalledPackage', () => {
  describe('.get:JsonFileCtor', () => {
    describe('when called as is', () => {
      test('should be fixed value', () => {
        const received = InstalledPackage.JsonFileCtor

        expect(received)
          .toBe(JsonFile) // same reference
      })
    })
  })
})

describe('InstalledPackage', () => {
  describe('.get:PackageDeclarationCtor', () => {
    describe('when called as is', () => {
      test('should be fixed value', () => {
        const received = InstalledPackage.PackageDeclarationCtor

        expect(received)
          .toBe(PackageDeclaration) // same reference
      })
    })
  })
})

describe('InstalledPackage', () => {
  describe('.get:ValueValidatorCtor', () => {
    describe('when called as is', () => {
      test('should be fixed value', () => {
        const received = InstalledPackage.ValueValidatorCtor

        expect(received)
          .toBe(ValueValidator) // same reference
      })
    })
  })
})

describe('InstalledPackage', () => {
  describe('.get:VersionRangeCtor', () => {
    describe('when called as is', () => {
      test('should be fixed value', () => {
        const received = InstalledPackage.VersionRangeCtor

        expect(received)
          .toBe(VersionRange) // same reference
      })
    })
  })
})

describe('InstalledPackage', () => {
  describe('.get:recordNameHash', () => {
    describe('when called as is', () => {
      test('should be fixed value', () => {
        const received = InstalledPackage.recordNameHash

        expect(received)
          .toEqual({
            '@openreachtech/hora': 'equip-core',
          })
      })
    })
  })
})

describe('InstalledPackage', () => {
  describe('.get:originSkillPickerHash', () => {
    describe('when called as is', () => {
      test('should hold a picker for every kind', () => {
        const received = InstalledPackage.originSkillPickerHash

        expect(received)
          .toEqual({
            origin: expect.any(Function),
            language: expect.any(Function),
            protocol: expect.any(Function),
            principles: expect.any(Function),
          })
      })
    })
  })
})

describe('InstalledPackage', () => {
  describe('.get:anyRowSkillPickerHash', () => {
    describe('when called as is', () => {
      test('should hold a picker for every kind', () => {
        const received = InstalledPackage.anyRowSkillPickerHash

        expect(received)
          .toEqual({
            origin: expect.any(Function),
            language: expect.any(Function),
            protocol: expect.any(Function),
            principles: expect.any(Function),
          })
      })
    })
  })
})

describe('InstalledPackage', () => {
  describe('.createJsonFile()', () => {
    describe('should create the file of the path', () => {
      test('should equal the file made by its constructor', () => {
        const input = { filePath: '/tmp/alpha-0001/package.json' }

        const received = InstalledPackage.createJsonFile(input)

        expect(received)
          .toStrictEqual(JsonFile.create(input))
      })
    })
  })
})

describe('InstalledPackage', () => {
  describe('.createPackageDeclaration()', () => {
    describe('should create the declaration of the content', () => {
      test('should equal the declaration made by its constructor', () => {
        const input = { hash: { kind: 'language' } }

        const received = InstalledPackage.createPackageDeclaration(input)

        expect(received)
          .toStrictEqual(PackageDeclaration.create(input))
      })
    })
  })
})

describe('InstalledPackage', () => {
  describe('.createValueValidator()', () => {
    describe('should create the validator of the value', () => {
      test('should equal the validator made by its constructor', () => {
        const input = { value: 'alpha-0001' }

        const received = InstalledPackage.createValueValidator(input)

        expect(received)
          .toStrictEqual(ValueValidator.create(input))
      })
    })
  })
})

describe('InstalledPackage', () => {
  describe('.createVersionRange()', () => {
    describe('should create the range of the text', () => {
      test('should equal the range made by its constructor', () => {
        const input = { text: '>=0.1.0 <1.0.0' }

        const received = InstalledPackage.createVersionRange(input)

        expect(received)
          .toStrictEqual(VersionRange.create(input))
      })
    })
  })
})

describe('InstalledPackage', () => {
  describe('.collectAll()', () => {
    const fixture = ResolveProjectFixture.create()

    beforeAll(() => {
      fixture.installPackage({ directoryName: 'hora-beta' })
      fixture.installPackage({ directoryName: 'hora-alpha' })
      fixture.writeJson({
        relativePath: 'node_modules/@openreachtech/hora-nodist/package.json',
        hash: { version: '1.0.0' },
      })
    })

    afterAll(() => {
      fixture.remove()
    })

    describe('should list the packages with a dist directory, sorted by name', () => {
      test('should be the names of the installed packages', () => {
        const received = InstalledPackage.collectAll({ workingDirectoryPath: fixture.rootPath })
          .map(it => it.name)

        expect(received)
          .toEqual([
            '@openreachtech/hora-alpha',
            '@openreachtech/hora-beta',
          ])
      })
    })

    describe('should be empty without the scope directory', () => {
      test('should be an empty list', () => {
        const received = InstalledPackage.collectAll({ workingDirectoryPath: '/tmp/missing-0001' })

        expect(received)
          .toEqual([])
      })
    })
  })
})

describe('InstalledPackage', () => {
  describe('.buildScopePath()', () => {
    describe('should be the scope directory of the working directory', () => {
      const cases = [
        {
          input: { workingDirectoryPath: '/tmp/alpha-0001' },
          expected: '/tmp/alpha-0001/node_modules/@openreachtech',
        },
        {
          input: { workingDirectoryPath: '/tmp/beta-0002' },
          expected: '/tmp/beta-0002/node_modules/@openreachtech',
        },
      ]

      test.each(cases)('workingDirectoryPath: $input.workingDirectoryPath', ({ input, expected }) => {
        const received = InstalledPackage.buildScopePath(input)

        expect(received)
          .toBe(expected)
      })
    })
  })
})

describe('InstalledPackage', () => {
  describe('.hasDistribution()', () => {
    const fixture = ResolveProjectFixture.create()

    beforeAll(() => {
      fixture.installPackage({ directoryName: 'hora-alpha' })
      fixture.writeJson({
        relativePath: 'node_modules/@openreachtech/hora-nodist/package.json',
        hash: { version: '1.0.0' },
      })
    })

    afterAll(() => {
      fixture.remove()
    })

    describe('should tell whether the package holds a dist directory', () => {
      const cases = [
        {
          input: { directoryName: 'hora-alpha' },
          expected: true,
        },
        {
          input: { directoryName: 'hora-nodist' },
          expected: false,
        },
        {
          input: { directoryName: 'hora-missing' },
          expected: false,
        },
      ]

      test.each(cases)('directoryName: $input.directoryName', ({ input, expected }) => {
        const received = InstalledPackage.hasDistribution({
          workingDirectoryPath: fixture.rootPath,
          directoryName: input.directoryName,
        })

        expect(received)
          .toBe(expected)
      })
    })
  })
})

describe('InstalledPackage', () => {
  describe('.buildDirectoryPath()', () => {
    describe('should be the directory of the package', () => {
      const cases = [
        {
          input: {
            workingDirectoryPath: '/tmp/alpha-0001',
            directoryName: 'hora-alpha',
          },
          expected: '/tmp/alpha-0001/node_modules/@openreachtech/hora-alpha',
        },
        {
          input: {
            workingDirectoryPath: '/tmp/beta-0002',
            directoryName: 'hora',
          },
          expected: '/tmp/beta-0002/node_modules/@openreachtech/hora',
        },
      ]

      test.each(cases)('directoryName: $input.directoryName', ({ input, expected }) => {
        const received = InstalledPackage.buildDirectoryPath(input)

        expect(received)
          .toBe(expected)
      })
    })
  })
})

describe('InstalledPackage', () => {
  describe('.readPackageHash()', () => {
    const fixture = ResolveProjectFixture.create()

    beforeAll(() => {
      fixture.installPackage({ directoryName: 'hora-alpha' })
    })

    afterAll(() => {
      fixture.remove()
    })

    describe('should read the package.json, else null', () => {
      const cases = [
        {
          input: { directoryName: 'hora-alpha' },
          expected: {
            name: '@openreachtech/hora-alpha',
            version: '1.0.0',
            bin: { 'hora-alpha': 'lib/equip/cli.js' },
          },
        },
        {
          input: { directoryName: 'hora-missing' },
          expected: null,
        },
      ]

      test.each(cases)('directoryName: $input.directoryName', ({ input, expected }) => {
        const received = InstalledPackage.readPackageHash({
          directoryPath: `${fixture.rootPath}/node_modules/@openreachtech/${input.directoryName}`,
        })

        expect(received)
          .toEqual(expected)
      })
    })
  })
})

describe('InstalledPackage', () => {
  describe('.readDeclaration()', () => {
    const declarationHash = {
      schemaVersion: 1,
      kind: 'language',
      horaKit: '>=0.1.0 <1.0.0',
      language: 'js-ts',
    }
    const fixture = ResolveProjectFixture.create()

    beforeAll(() => {
      fixture.installPackage({
        directoryName: 'hora-alpha',
        declarationHash,
      })
      fixture.installPackage({ directoryName: 'hora-beta' })
      fixture.installPackage({ directoryName: 'hora-gamma' })
      fixture.writeText({
        relativePath: 'node_modules/@openreachtech/hora-gamma/dist/hora-package.json',
        text: '{ broken',
      })
    })

    afterAll(() => {
      fixture.remove()
    })

    describe('should read the declaration a package ships', () => {
      const cases = [
        {
          input: { directoryName: 'hora-alpha' },
          expected: {
            declaration: PackageDeclaration.create({ hash: declarationHash }),
            isDeclarationReadable: true,
          },
        },
        {
          input: { directoryName: 'hora-beta' },
          expected: {
            declaration: null,
            isDeclarationReadable: true,
          },
        },
        {
          input: { directoryName: 'hora-gamma' },
          expected: {
            declaration: null,
            isDeclarationReadable: false,
          },
        },
      ]

      test.each(cases)('directoryName: $input.directoryName', ({ input, expected }) => {
        const received = InstalledPackage.readDeclaration({
          directoryPath: `${fixture.rootPath}/node_modules/@openreachtech/${input.directoryName}`,
        })

        expect(received)
          .toEqual(expected)
      })
    })
  })
})

describe('InstalledPackage', () => {
  describe('.loadDeclaration()', () => {
    describe('should keep the declaration only of a readable file', () => {
      const cases = [
        {
          input: {
            hash: { kind: 'language' },
            isReadable: true,
          },
          expected: {
            declaration: PackageDeclaration.create({ hash: { kind: 'language' } }),
            isDeclarationReadable: true,
          },
        },
        {
          input: {
            hash: null,
            isReadable: false,
          },
          expected: {
            declaration: null,
            isDeclarationReadable: false,
          },
        },
      ]

      test.each(cases)('isReadable: $input.isReadable', ({ input, expected }) => {
        const received = InstalledPackage.loadDeclaration({
          declarationFile: {
            loadContent: () => input,
          },
        })

        expect(received)
          .toEqual(expected)
      })
    })
  })
})

describe('InstalledPackage', () => {
  describe('.readSkillNames()', () => {
    const fixture = ResolveProjectFixture.create()

    beforeAll(() => {
      fixture.installPackage({
        directoryName: 'hora-alpha',
        skillNames: ['skill-beta', 'skill-alpha'],
      })
      fixture.installPackage({ directoryName: 'hora-beta' })
    })

    afterAll(() => {
      fixture.remove()
    })

    describe('should list the skill directories, sorted', () => {
      const cases = [
        {
          input: { directoryName: 'hora-alpha' },
          expected: ['skill-alpha', 'skill-beta'],
        },
        {
          input: { directoryName: 'hora-beta' },
          expected: [],
        },
      ]

      test.each(cases)('directoryName: $input.directoryName', ({ input, expected }) => {
        const received = InstalledPackage.readSkillNames({
          directoryPath: `${fixture.rootPath}/node_modules/@openreachtech/${input.directoryName}`,
        })

        expect(received)
          .toEqual(expected)
      })
    })
  })
})

describe('InstalledPackage', () => {
  describe('.pickWhen()', () => {
    describe('should pick every skill only when the condition holds', () => {
      const cases = [
        {
          input: {
            isTarget: true,
            skillNames: ['skill-alpha'],
          },
          expected: ['skill-alpha'],
        },
        {
          input: {
            isTarget: false,
            skillNames: ['skill-alpha'],
          },
          expected: [],
        },
      ]

      test.each(cases)('isTarget: $input.isTarget', ({ input, expected }) => {
        const received = InstalledPackage.pickWhen(input)

        expect(received)
          .toEqual(expected)
      })
    })
  })
})

describe('InstalledPackage', () => {
  describe('.pickMarked()', () => {
    describe('should pick the skills whose mark passes the check', () => {
      const cases = [
        {
          input: {
            markHash: { 'skill-alpha': 'js-ts', 'skill-beta': 'any' },
            isMarked: it => it === 'js-ts',
          },
          expected: ['skill-alpha'],
        },
        {
          input: {
            markHash: { 'skill-alpha': 'js-ts' },
            isMarked: it => it === 'python',
          },
          expected: [],
        },
      ]

      test.each(cases)('markHash: $input.markHash', ({ input, expected }) => {
        const received = InstalledPackage.pickMarked(input)

        expect(received)
          .toEqual(expected)
      })
    })
  })
})

describe('InstalledPackage', () => {
  describe('#get:Ctor', () => {
    class AlphaInstalledPackage extends InstalledPackage {}

    class BetaInstalledPackage extends InstalledPackage {}

    describe('should be constructor of instance', () => {
      const cases = [
        {
          input: { PackageCtor: InstalledPackage },
          expected: InstalledPackage,
        },
        {
          input: { PackageCtor: AlphaInstalledPackage },
          expected: AlphaInstalledPackage,
        },
        {
          input: { PackageCtor: BetaInstalledPackage },
          expected: BetaInstalledPackage,
        },
      ]

      test.each(cases)('PackageCtor: $input.PackageCtor.name', ({ input, expected }) => {
        const installedPackage = input.PackageCtor.create({
          workingDirectoryPath: '/tmp/missing-0001',
          directoryName: 'hora-alpha',
        })

        const received = installedPackage.Ctor

        expect(received)
          .toBe(expected)
      })
    })
  })
})

describe('InstalledPackage', () => {
  describe('#get:name', () => {
    describe('should be the scoped name of the directory', () => {
      const cases = [
        {
          input: { directoryName: 'hora-alpha' },
          expected: '@openreachtech/hora-alpha',
        },
        {
          input: { directoryName: 'hora' },
          expected: '@openreachtech/hora',
        },
      ]

      test.each(cases)('directoryName: $input.directoryName', ({ input, expected }) => {
        const installedPackage = new InstalledPackage(input)

        const received = installedPackage.name

        expect(received)
          .toBe(expected)
      })
    })
  })
})

describe('InstalledPackage', () => {
  describe('#get:version', () => {
    describe('should be the version of package.json, else null', () => {
      const cases = [
        {
          input: { packageHash: { version: '1.0.0' } },
          expected: '1.0.0',
        },
        {
          input: { packageHash: {} },
          expected: null,
        },
        {
          input: { packageHash: null },
          expected: null,
        },
      ]

      test.each(cases)('packageHash: $input.packageHash', ({ input, expected }) => {
        const installedPackage = new InstalledPackage(input)

        const received = installedPackage.version

        expect(received)
          .toBe(expected)
      })
    })
  })
})

describe('InstalledPackage', () => {
  describe('#get:kind', () => {
    describe('should be the declared kind, else null', () => {
      const cases = [
        {
          input: { declaration: PackageDeclaration.create({ hash: { kind: 'origin' } }) },
          expected: 'origin',
        },
        {
          input: { declaration: null },
          expected: null,
        },
      ]

      test.each(cases)('expected: $expected', ({ input, expected }) => {
        const installedPackage = new InstalledPackage(input)

        const received = installedPackage.kind

        expect(received)
          .toBe(expected)
      })
    })
  })
})

describe('InstalledPackage', () => {
  describe('#buildRecordName()', () => {
    describe('should be the special record name, else the directory name', () => {
      const cases = [
        {
          input: { directoryName: 'hora' },
          expected: 'equip-core',
        },
        {
          input: { directoryName: 'hora-alpha' },
          expected: 'hora-alpha',
        },
      ]

      test.each(cases)('directoryName: $input.directoryName', ({ input, expected }) => {
        const installedPackage = new InstalledPackage(input)

        const received = installedPackage.buildRecordName()

        expect(received)
          .toBe(expected)
      })
    })
  })
})

describe('InstalledPackage', () => {
  describe('#collectBinNames()', () => {
    describe('should name the commands the package puts in bin', () => {
      const cases = [
        {
          input: { packageHash: { bin: 'cli.js' } },
          expected: ['hora-alpha'],
        },
        {
          input: { packageHash: { bin: { alpha: 'a.js', beta: 'b.js' } } },
          expected: ['alpha', 'beta'],
        },
        {
          input: { packageHash: {} },
          expected: [],
        },
        {
          input: { packageHash: null },
          expected: [],
        },
      ]

      test.each(cases)('packageHash: $input.packageHash', ({ input, expected }) => {
        const installedPackage = new InstalledPackage({
          directoryName: 'hora-alpha',
          ...input,
        })

        const received = installedPackage.collectBinNames()

        expect(received)
          .toEqual(expected)
      })
    })
  })
})

describe('InstalledPackage', () => {
  describe('#isEquippable()', () => {
    describe('should tell whether the package has skills and a command', () => {
      const cases = [
        {
          input: {
            skillNames: ['skill-alpha'],
            packageHash: { bin: 'cli.js' },
          },
          expected: true,
        },
        {
          input: {
            skillNames: [],
            packageHash: { bin: 'cli.js' },
          },
          expected: false,
        },
        {
          input: {
            skillNames: ['skill-alpha'],
            packageHash: {},
          },
          expected: false,
        },
      ]

      test.each(cases)('skillNames: $input.skillNames, packageHash: $input.packageHash', ({ input, expected }) => {
        const installedPackage = new InstalledPackage({
          directoryName: 'hora-alpha',
          ...input,
        })

        const received = installedPackage.isEquippable()

        expect(received)
          .toBe(expected)
      })
    })
  })
})

describe('InstalledPackage', () => {
  describe('#collectProblems()', () => {
    describe('should name the package in every problem', () => {
      const cases = [
        {
          input: {
            packageHash: { version: '1.0.0' },
            isDeclarationReadable: true,
            declaration: null,
          },
          expected: [],
        },
        {
          input: {
            packageHash: {},
            isDeclarationReadable: true,
            declaration: null,
          },
          expected: ['@openreachtech/hora-alpha has no readable version in its package.json'],
        },
        {
          input: {
            packageHash: { version: '1.0.0' },
            isDeclarationReadable: false,
            declaration: null,
          },
          expected: ['@openreachtech/hora-alpha has a dist/hora-package.json that is not valid JSON'],
        },
      ]

      test.each(cases)('packageHash: $input.packageHash', ({ input, expected }) => {
        const installedPackage = new InstalledPackage({
          directoryName: 'hora-alpha',
          ...input,
        })

        const received = installedPackage.collectProblems({ horaCoreVersion: '0.19.0' })

        expect(received)
          .toEqual(expected)
      })
    })
  })
})

describe('InstalledPackage', () => {
  describe('#collectVersionProblems()', () => {
    describe('should name a version that is not readable', () => {
      const cases = [
        {
          input: { packageHash: { version: '1.0.0' } },
          expected: [],
        },
        {
          input: { packageHash: { version: '' } },
          expected: ['has no readable version in its package.json'],
        },
        {
          input: { packageHash: null },
          expected: ['has no readable version in its package.json'],
        },
      ]

      test.each(cases)('packageHash: $input.packageHash', ({ input, expected }) => {
        const installedPackage = new InstalledPackage(input)

        const received = installedPackage.collectVersionProblems()

        expect(received)
          .toEqual(expected)
      })
    })
  })
})

describe('InstalledPackage', () => {
  describe('#collectDeclarationProblems()', () => {
    const languageHash = {
      schemaVersion: 1,
      kind: 'language',
      horaKit: '>=0.1.0 <1.0.0',
      language: 'js-ts',
    }

    describe('should name what is wrong with the declaration', () => {
      const cases = [
        {
          input: {
            isDeclarationReadable: false,
            declaration: null,
          },
          expected: ['has a dist/hora-package.json that is not valid JSON'],
        },
        {
          input: {
            isDeclarationReadable: true,
            declaration: null,
          },
          expected: [],
        },
        {
          input: {
            isDeclarationReadable: true,
            declaration: PackageDeclaration.create({ hash: { schemaVersion: 1, kind: 'language', horaKit: '>=0.1.0 <1.0.0' } }),
          },
          expected: ['has a dist/hora-package.json that lacks language'],
        },
        {
          input: {
            isDeclarationReadable: true,
            declaration: PackageDeclaration.create({ hash: { ...languageHash, horaKit: '>=1.0.0 <2.0.0' } }),
          },
          expected: ['requires hora-core >=1.0.0 <2.0.0, and this is 0.19.0'],
        },
        {
          input: {
            isDeclarationReadable: true,
            declaration: PackageDeclaration.create({ hash: languageHash }),
          },
          expected: [],
        },
      ]

      test.each(cases)('expected: $expected', ({ input, expected }) => {
        const installedPackage = new InstalledPackage(input)

        const received = installedPackage.collectDeclarationProblems({ horaCoreVersion: '0.19.0' })

        expect(received)
          .toEqual(expected)
      })
    })
  })
})

describe('InstalledPackage', () => {
  describe('#collectRangeProblems()', () => {
    describe('should name a horaKit range the running hora-core does not meet', () => {
      const cases = [
        {
          input: { horaKit: undefined },
          expected: [],
        },
        {
          input: { horaKit: '~0.19.0' },
          expected: ['has a horaKit range that cannot be read: ~0.19.0'],
        },
        {
          input: { horaKit: '>=1.0.0 <2.0.0' },
          expected: ['requires hora-core >=1.0.0 <2.0.0, and this is 0.19.0'],
        },
        {
          input: { horaKit: '>=0.1.0 <1.0.0' },
          expected: [],
        },
      ]

      test.each(cases)('horaKit: $input.horaKit', ({ input, expected }) => {
        const installedPackage = new InstalledPackage({
          declaration: PackageDeclaration.create({ hash: { kind: 'language', ...input } }),
        })

        const received = installedPackage.collectRangeProblems({ horaCoreVersion: '0.19.0' })

        expect(received)
          .toEqual(expected)
      })
    })
  })
})

describe('InstalledPackage', () => {
  describe('#collectUnmetRangeProblems()', () => {
    describe('should name a readable range that excludes the running hora-core', () => {
      const cases = [
        {
          input: { horaKit: '>=0.1.0 <1.0.0' },
          expected: [],
        },
        {
          input: { horaKit: '>=1.0.0 <2.0.0' },
          expected: ['requires hora-core >=1.0.0 <2.0.0, and this is 0.19.0'],
        },
      ]

      test.each(cases)('horaKit: $input.horaKit', ({ input, expected }) => {
        const installedPackage = new InstalledPackage({
          declaration: PackageDeclaration.create({ hash: { kind: 'language', ...input } }),
        })

        const received = installedPackage.collectUnmetRangeProblems({
          versionRange: VersionRange.create({ text: input.horaKit }),
          horaCoreVersion: '0.19.0',
        })

        expect(received)
          .toEqual(expected)
      })
    })
  })
})

describe('InstalledPackage', () => {
  describe('#collectEquipProblems()', () => {
    const equipRecordDirectory = {
      isEquipped: () => false,
    }

    describe('should name an installer that has not run, only for an equippable package', () => {
      const cases = [
        {
          input: {
            skillNames: ['skill-alpha'],
            packageHash: { bin: 'cli.js' },
          },
          expected: ["@openreachtech/hora-alpha is installed but not equipped. Add `hora-alpha install` to the project's install step and run it."],
        },
        {
          input: {
            skillNames: [],
            packageHash: { bin: 'cli.js' },
          },
          expected: [],
        },
      ]

      test.each(cases)('skillNames: $input.skillNames', ({ input, expected }) => {
        const installedPackage = new InstalledPackage({
          directoryName: 'hora-alpha',
          ...input,
        })

        const received = installedPackage.collectEquipProblems({ equipRecordDirectory })

        expect(received)
          .toEqual(expected)
      })
    })
  })
})

describe('InstalledPackage', () => {
  describe('#collectRecordProblems()', () => {
    describe('should name an installer that left no record, or a stale one', () => {
      const cases = [
        {
          input: { equipRecordDirectory: { isEquipped: () => false } },
          expected: ["@openreachtech/hora-alpha is installed but not equipped. Add `hora-alpha install` to the project's install step and run it."],
        },
        {
          input: {
            equipRecordDirectory: {
              isEquipped: () => true,
              readRecordedVersion: () => '1.0.0',
            },
          },
          expected: [],
        },
        {
          input: {
            equipRecordDirectory: {
              isEquipped: () => true,
              readRecordedVersion: () => '0.9.0',
            },
          },
          expected: ['@openreachtech/hora-alpha is 1.0.0, and its installer last ran for 0.9.0. Run `hora-alpha install` again.'],
        },
      ]

      test.each(cases)('expected: $expected', ({ input, expected }) => {
        const installedPackage = new InstalledPackage({
          directoryName: 'hora-alpha',
          packageHash: { version: '1.0.0', bin: 'cli.js' },
        })

        const received = installedPackage.collectRecordProblems(input)

        expect(received)
          .toEqual(expected)
      })
    })
  })
})

describe('InstalledPackage', () => {
  describe('#collectStaleRecordProblems()', () => {
    describe('should name a record written for another version', () => {
      const cases = [
        {
          input: { recordedVersion: null },
          expected: [],
        },
        {
          input: { recordedVersion: '1.0.0' },
          expected: [],
        },
        {
          input: { recordedVersion: '0.9.0' },
          expected: ['@openreachtech/hora-alpha is 1.0.0, and its installer last ran for 0.9.0. Run `hora-alpha install` again.'],
        },
      ]

      test.each(cases)('recordedVersion: $input.recordedVersion', ({ input, expected }) => {
        const installedPackage = new InstalledPackage({
          directoryName: 'hora-alpha',
          packageHash: { version: '1.0.0' },
        })

        const received = installedPackage.collectStaleRecordProblems({
          equipRecordDirectory: {
            readRecordedVersion: () => input.recordedVersion,
          },
          recordName: 'hora-alpha',
          binName: 'hora-alpha',
        })

        expect(received)
          .toEqual(expected)
      })
    })
  })
})

describe('InstalledPackage', () => {
  describe('#buildPagePath()', () => {
    const fixture = ResolveProjectFixture.create()

    beforeAll(() => {
      fixture.installPackage({
        directoryName: 'hora-alpha',
        pageHash: { 'middleware.md': '# middleware\n' },
      })
    })

    afterAll(() => {
      fixture.remove()
    })

    describe('should name the page of dist/stack when it exists, else null', () => {
      const cases = [
        {
          input: { pagePath: 'middleware.md' },
          expected: 'node_modules/@openreachtech/hora-alpha/dist/stack/middleware.md',
        },
        {
          input: { pagePath: 'missing.md' },
          expected: null,
        },
      ]

      test.each(cases)('pagePath: $input.pagePath', ({ input, expected }) => {
        const installedPackage = InstalledPackage.create({
          workingDirectoryPath: fixture.rootPath,
          directoryName: 'hora-alpha',
        })

        const received = installedPackage.buildPagePath(input)

        expect(received)
          .toBe(expected)
      })
    })
  })
})

describe('InstalledPackage', () => {
  describe('#collectAnyRowSkillNames()', () => {
    describe('should name the skills the package offers to every row', () => {
      const cases = [
        {
          input: { declaration: null },
          expected: ['skill-alpha', 'skill-beta'],
        },
        {
          input: { declaration: PackageDeclaration.create({ hash: { kind: 'principles', skillLanguages: { 'skill-alpha': 'any', 'skill-beta': 'js-ts' } } }) },
          expected: ['skill-alpha'],
        },
        {
          input: { declaration: PackageDeclaration.create({ hash: { kind: 'language' } }) },
          expected: [],
        },
      ]

      test.each(cases)('expected: $expected', ({ input, expected }) => {
        const installedPackage = new InstalledPackage({
          skillNames: ['skill-alpha', 'skill-beta'],
          ...input,
        })

        const received = installedPackage.collectAnyRowSkillNames()

        expect(received)
          .toEqual(expected)
      })
    })
  })
})

describe('InstalledPackage', () => {
  describe('#collectOriginSkillNames()', () => {
    const originHash = {
      package: '@openreachtech/hora-alpha',
      language: 'js-ts',
      serves: ['rest@1'],
      consumes: [],
    }

    describe('should name the skills the package offers to one origin', () => {
      const cases = [
        {
          input: { declaration: null },
          expected: [],
        },
        {
          input: { declaration: PackageDeclaration.create({ hash: { kind: 'origin' } }) },
          expected: ['skill-alpha', 'skill-beta'],
        },
        {
          input: { declaration: PackageDeclaration.create({ hash: { kind: 'language', language: 'js-ts' } }) },
          expected: ['skill-alpha', 'skill-beta'],
        },
        {
          input: { declaration: PackageDeclaration.create({ hash: { kind: 'protocol', skillProtocols: { 'skill-alpha': 'rest@1', 'skill-beta': 'graphql@1' } } }) },
          expected: ['skill-alpha'],
        },
        {
          input: { declaration: PackageDeclaration.create({ hash: { kind: 'principles', skillLanguages: { 'skill-alpha': 'js-ts', 'skill-beta': 'python' } } }) },
          expected: ['skill-alpha'],
        },
      ]

      test.each(cases)('expected: $expected', ({ input, expected }) => {
        const installedPackage = new InstalledPackage({
          directoryName: 'hora-alpha',
          skillNames: ['skill-alpha', 'skill-beta'],
          ...input,
        })

        const received = installedPackage.collectOriginSkillNames({ originHash })

        expect(received)
          .toEqual(expected)
      })
    })
  })
})
