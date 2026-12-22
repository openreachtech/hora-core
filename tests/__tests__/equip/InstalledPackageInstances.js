import InstalledPackage from '../../../lib/equip/InstalledPackage.js'
import PackageDeclaration from '../../../lib/equip/PackageDeclaration.js'
import VersionRange from '../../../lib/equip/VersionRange.js'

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
    describe('should tell whether the package has something to place and a command', () => {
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
            hasAddonDefinition: false,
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
        {
          input: {
            skillNames: [],
            hasAddonDefinition: true,
            packageHash: { bin: 'cli.js' },
          },
          expected: true,
        },
        {
          input: {
            skillNames: [],
            hasAddonDefinition: true,
            packageHash: {},
          },
          expected: false,
        },
      ]

      test.each(cases)('skillNames: $input.skillNames, hasAddonDefinition: $input.hasAddonDefinition, packageHash: $input.packageHash', ({ input, expected }) => {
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
