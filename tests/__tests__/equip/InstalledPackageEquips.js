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
              collectMissingPaths: () => [],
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

    describe('should name the init script for a missing record only where the project has one', () => {
      const cases = [
        {
          input: {
            equipRecordDirectory: { isEquipped: () => false },
            hasInitScript: true,
          },
          expected: ['@openreachtech/hora-alpha is installed but not equipped. Run `npm run hora:init`, which has to run `hora-alpha install`.'],
        },
        {
          input: {
            equipRecordDirectory: { isEquipped: () => false },
            hasInitScript: false,
          },
          expected: ["@openreachtech/hora-alpha is installed but not equipped. Add `hora-alpha install` to the project's install step and run it."],
        },
        {
          input: {
            equipRecordDirectory: {
              isEquipped: () => true,
              readRecordedVersion: () => '0.9.0',
            },
            hasInitScript: true,
          },
          expected: ['@openreachtech/hora-alpha is 1.0.0, and its installer last ran for 0.9.0. Run `npm run hora:init`, which has to run `hora-alpha install`.'],
        },
      ]

      test.each(cases)('hasInitScript: $input.hasInitScript, expected: $expected', ({ input, expected }) => {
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
    describe('should name a record written for another version, or naming a removed entry', () => {
      const cases = [
        {
          input: { recordedVersion: null, missingPaths: [] },
          expected: [],
        },
        {
          input: { recordedVersion: '1.0.0', missingPaths: [] },
          expected: [],
        },
        {
          input: { recordedVersion: '0.9.0', missingPaths: [] },
          expected: ['@openreachtech/hora-alpha is 1.0.0, and its installer last ran for 0.9.0. Run `hora-alpha install` again.'],
        },
        {
          input: { recordedVersion: '1.0.0', missingPaths: ['.claude/skills/alpha', '.claude/skills/beta'] },
          expected: ['@openreachtech/hora-alpha is recorded as equipped, but .claude/skills/alpha is missing. Run `hora-alpha install` again, with the same `--dir` if one was given.'],
        },
        {
          input: { recordedVersion: null, missingPaths: ['.claude/agents/alpha.md'] },
          expected: ['@openreachtech/hora-alpha is recorded as equipped, but .claude/agents/alpha.md is missing. Run `hora-alpha install` again, with the same `--dir` if one was given.'],
        },
        {
          input: { recordedVersion: '0.9.0', missingPaths: ['.claude/skills/alpha'] },
          expected: ['@openreachtech/hora-alpha is 1.0.0, and its installer last ran for 0.9.0. Run `hora-alpha install` again.'],
        },
      ]

      test.each(cases)('recordedVersion: $input.recordedVersion, missingPaths: $input.missingPaths', ({ input, expected }) => {
        const installedPackage = new InstalledPackage({
          directoryName: 'hora-alpha',
          packageHash: { version: '1.0.0' },
        })

        const received = installedPackage.collectStaleRecordProblems({
          equipRecordDirectory: {
            readRecordedVersion: () => input.recordedVersion,
            collectMissingPaths: () => input.missingPaths,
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

    describe('should name the init script for an outdated record only where the project has one', () => {
      const cases = [
        {
          input: { recordedVersion: '0.9.0', missingPaths: [], hasInitScript: true },
          expected: ['@openreachtech/hora-alpha is 1.0.0, and its installer last ran for 0.9.0. Run `npm run hora:init`, which has to run `hora-alpha install`.'],
        },
        {
          input: { recordedVersion: '0.9.0', missingPaths: [], hasInitScript: false },
          expected: ['@openreachtech/hora-alpha is 1.0.0, and its installer last ran for 0.9.0. Run `hora-alpha install` again.'],
        },
        {
          input: { recordedVersion: '1.0.0', missingPaths: ['.claude/skills/alpha'], hasInitScript: true },
          expected: ['@openreachtech/hora-alpha is recorded as equipped, but .claude/skills/alpha is missing. Run `hora-alpha install` again, with the same `--dir` if one was given.'],
        },
      ]

      test.each(cases)('recordedVersion: $input.recordedVersion, hasInitScript: $input.hasInitScript', ({ input, expected }) => {
        const installedPackage = new InstalledPackage({
          directoryName: 'hora-alpha',
          packageHash: { version: '1.0.0' },
        })

        const received = installedPackage.collectStaleRecordProblems({
          equipRecordDirectory: {
            readRecordedVersion: () => input.recordedVersion,
            collectMissingPaths: () => input.missingPaths,
          },
          recordName: 'hora-alpha',
          binName: 'hora-alpha',
          hasInitScript: input.hasInitScript,
        })

        expect(received)
          .toEqual(expected)
      })
    })
  })
})
