import fs from 'node:fs'
import path from 'node:path'

import EquipInspector from '../../../lib/equip/EquipInspector.js'
import InstalledPackage from '../../../lib/equip/InstalledPackage.js'
import JsonFile from '../../../lib/equip/JsonFile.js'
import PackageDeclaration from '../../../lib/equip/PackageDeclaration.js'
import PackageScopeLocator from '../../../lib/equip/PackageScopeLocator.js'
import ValueValidator from '../../../lib/equip/ValueValidator.js'
import VersionRange from '../../../lib/equip/VersionRange.js'

import ResolveProjectFixture from '../../tools/ResolveProjectFixture.js'

describe('InstalledPackage', () => {
  describe('constructor', () => {
    const params = {
      workingDirectoryPath: '/tmp/alpha-0001',
      directoryName: 'hora-alpha',
      directoryPath: '/tmp/alpha-0001/node_modules/@openreachtech/hora-alpha',
      packageHash: { version: '1.0.0' },
      declaration: null,
      isDeclarationReadable: true,
      skillNames: ['alpha-skill'],
      hasAddonDefinition: true,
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
            directoryPath: path.join(fixture.rootPath, 'node_modules/@openreachtech', input.directoryName),
            declaration: null,
            isDeclarationReadable: true,
            skillNames: [],
            hasAddonDefinition: false,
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
  describe('.get:EquipInspectorCtor', () => {
    describe('when called as is', () => {
      test('should be fixed value', () => {
        const received = InstalledPackage.EquipInspectorCtor

        expect(received)
          .toBe(EquipInspector) // same reference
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
  describe('.get:PackageScopeLocatorCtor', () => {
    describe('when called as is', () => {
      test('should be fixed value', () => {
        const received = InstalledPackage.PackageScopeLocatorCtor

        expect(received)
          .toBe(PackageScopeLocator) // same reference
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
  describe('.createEquipInspector()', () => {
    describe('should create the inspector of the record', () => {
      test('should equal the inspector made by its constructor', () => {
        const input = {
          installedPackage: new InstalledPackage({ directoryName: 'hora-alpha' }),
          equipRecordDirectory: { recordHash: {} },
          hasInitScript: true,
        }

        const received = InstalledPackage.createEquipInspector(input)

        expect(received)
          .toStrictEqual(EquipInspector.create(input))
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
  describe('.createPackageScopeLocator()', () => {
    describe('should create the locator of the working directory', () => {
      test('should equal the locator made by its constructor', () => {
        const input = { workingDirectoryPath: '/tmp/alpha-0001' }

        const received = InstalledPackage.createPackageScopeLocator(input)

        expect(received)
          .toStrictEqual(PackageScopeLocator.create(input))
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
  describe('.hasAddonDefinitionFile()', () => {
    describe('should tell whether the package ships dist/addon.json', () => {
      const cases = [
        {
          input: { fileName: 'addon.json' },
          expected: true,
        },
        {
          input: { fileName: 'hora-package.json' },
          expected: false,
        },
      ]

      test.each(cases)('fileName: $input.fileName', ({ input, expected }) => {
        const fixture = ResolveProjectFixture.create()

        fixture.writeJson({
          relativePath: `dist/${input.fileName}`,
          hash: {},
        })

        const received = InstalledPackage.hasAddonDefinitionFile({
          directoryPath: fixture.rootPath,
        })

        fixture.remove()

        expect(received)
          .toBe(expected)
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
      fixture.writeText({
        relativePath: 'node_modules/@openreachtech/.DS_Store',
        text: '',
      })
      fixture.writeText({
        relativePath: 'node_modules/@openreachtech/.hora-staging/dist/README.md',
        text: '',
      })
    })

    afterAll(() => {
      fixture.remove()
    })

    describe('should list every entry holding a package.json, sorted by name', () => {
      test('should be the names of the installed packages', () => {
        const received = InstalledPackage.collectAll({ workingDirectoryPath: fixture.rootPath })
          .map(it => it.name)

        expect(received)
          .toEqual([
            '@openreachtech/hora-alpha',
            '@openreachtech/hora-beta',
            '@openreachtech/hora-nodist',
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
  describe('.collectSkippedScopePaths()', () => {
    describe('should delegate to PackageScopeLocator#collectSkippedScopePaths()', () => {
      const cases = [
        {
          override: {
            skippedScopePaths: ['/tmp/alpha-0001/packages/node_modules/@openreachtech'],
          },
          tally: { workingDirectoryPath: '/tmp/alpha-0001/packages/sample-app' },
          expected: ['/tmp/alpha-0001/packages/node_modules/@openreachtech'],
        },
        {
          override: {
            skippedScopePaths: [],
          },
          tally: { workingDirectoryPath: '/tmp/beta-0002' },
          expected: [],
        },
      ]

      test.each(cases)('workingDirectoryPath: $tally.workingDirectoryPath', ({ override, tally, expected }) => {
        const locator = PackageScopeLocator.create(tally)
        const createPackageScopeLocatorSpy = jest.spyOn(InstalledPackage, 'createPackageScopeLocator')
          .mockReturnValue(locator)

        jest.spyOn(locator, 'collectSkippedScopePaths')
          .mockReturnValue(override.skippedScopePaths)

        const received = InstalledPackage.collectSkippedScopePaths(tally)

        expect(received)
          .toEqual(expected)
        expect(createPackageScopeLocatorSpy)
          .toHaveBeenCalledWith(tally)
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
