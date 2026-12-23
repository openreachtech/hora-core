import InstalledPackage from '../../../lib/equip/InstalledPackage.js'
import PackageDeclaration from '../../../lib/equip/PackageDeclaration.js'

import ResolveProjectFixture from '../../tools/ResolveProjectFixture.js'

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

    describe('should name the init script only where the project has one', () => {
      const cases = [
        {
          input: {
            hasInitScript: true,
          },
          expected: ['@openreachtech/hora-alpha is installed but not equipped. Run `npm run hora:init`, which has to run `hora-alpha install`.'],
        },
        {
          input: {
            hasInitScript: false,
          },
          expected: ["@openreachtech/hora-alpha is installed but not equipped. Add `hora-alpha install` to the project's install step and run it."],
        },
      ]

      test.each(cases)('hasInitScript: $input.hasInitScript', ({ input, expected }) => {
        const installedPackage = new InstalledPackage({
          directoryName: 'hora-alpha',
          skillNames: ['skill-alpha'],
          packageHash: { bin: 'cli.js' },
        })

        const received = installedPackage.collectEquipProblems({
          equipRecordDirectory,
          hasInitScript: input.hasInitScript,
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
