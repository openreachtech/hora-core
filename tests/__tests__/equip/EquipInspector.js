import fs from 'node:fs'
import path from 'node:path'

import EquipInspector from '../../../lib/equip/EquipInspector.js'
import EquipRecordDirectory from '../../../lib/equip/EquipRecordDirectory.js'
import InstalledPackage from '../../../lib/equip/InstalledPackage.js'

import ResolveProjectFixture from '../../tools/ResolveProjectFixture.js'

describe('EquipInspector', () => {
  describe('constructor', () => {
    const params = {
      installedPackage: { name: 'alpha' },
      equipRecordDirectory: { recordHash: {} },
      hasInitScript: true,
    }

    describe('should keep property', () => {
      describe.each(Object.keys(params))('#%s', key => {
        test('should be the given value', () => {
          const inspector = new EquipInspector(params)

          expect(inspector)
            .toHaveProperty(key, params[key])
        })
      })
    })
  })
})

describe('EquipInspector', () => {
  describe('.create()', () => {
    const installedPackage = { name: 'alpha' }
    const equipRecordDirectory = { recordHash: {} }

    test('should be an instance of own class', () => {
      const received = EquipInspector.create({ installedPackage, equipRecordDirectory })

      expect(received)
        .toBeInstanceOf(EquipInspector)
    })

    describe('should call constructor', () => {
      const cases = [
        {
          input: { hasInitScript: true },
          expected: true,
        },
        {
          input: {},
          expected: false,
        },
      ]

      test.each(cases)('hasInitScript: $input.hasInitScript', ({ input, expected }) => {
        const SpyClass = constructorSpy.spyOn(EquipInspector)

        SpyClass.create({
          installedPackage,
          equipRecordDirectory,
          ...input,
        })

        expect(SpyClass.__spy__)
          .toHaveBeenCalledWith({
            installedPackage,
            equipRecordDirectory,
            hasInitScript: expected,
          })
      })
    })
  })
})

describe('EquipInspector', () => {
  describe('.get:fs', () => {
    describe('when called as is', () => {
      test('should be fixed value', () => {
        const received = EquipInspector.fs

        expect(received)
          .toBe(fs) // same reference
      })
    })
  })
})

describe('EquipInspector', () => {
  describe('.get:path', () => {
    describe('when called as is', () => {
      test('should be fixed value', () => {
        const received = EquipInspector.path

        expect(received)
          .toBe(path) // same reference
      })
    })
  })
})

describe('EquipInspector', () => {
  describe('#collectProblems()', () => {
    describe('with an installer that left no record', () => {
      const cases = [
        {
          input: { hasInitScript: false },
          expected: ["@openreachtech/hora-alpha is installed but not equipped. Add `hora-alpha install` to the project's install step and run it."],
        },
        {
          input: { hasInitScript: true },
          expected: ['@openreachtech/hora-alpha is installed but not equipped. Run `npm run hora:init`, which has to run `hora-alpha install`.'],
        },
      ]

      test.each(cases)('should name the command to run, hasInitScript: $input.hasInitScript', ({ input, expected }) => {
        const installedPackage = new InstalledPackage({
          directoryName: 'hora-alpha',
          skillNames: ['skill-alpha'],
          packageHash: { version: '1.0.0', bin: 'cli.js' },
        })
        const inspector = EquipInspector.create({
          installedPackage,
          equipRecordDirectory: { isEquipped: () => false },
          hasInitScript: input.hasInitScript,
        })

        const received = inspector.collectProblems()

        expect(received)
          .toEqual(expected)
      })
    })

    describe('with a package that has nothing for an installer to place', () => {
      const cases = [
        {
          input: {
            skillNames: [],
            packageHash: { bin: 'cli.js' },
          },
        },
        {
          input: {
            skillNames: ['skill-alpha'],
            packageHash: {},
          },
        },
      ]

      test.each(cases)('should collect nothing, skillNames: $input.skillNames, packageHash: $input.packageHash', ({ input }) => {
        const installedPackage = new InstalledPackage({
          directoryName: 'hora-alpha',
          ...input,
        })
        const inspector = EquipInspector.create({
          installedPackage,
          equipRecordDirectory: { isEquipped: () => false },
        })

        const received = inspector.collectProblems()

        expect(received)
          .toEqual([])
      })
    })

    describe('with a record written for another version, or naming a removed entry', () => {
      const cases = [
        {
          input: { recordedVersion: null, missingPaths: [], hasInitScript: false },
          expected: [],
        },
        {
          input: { recordedVersion: '1.0.0', missingPaths: [], hasInitScript: false },
          expected: [],
        },
        {
          input: { recordedVersion: '0.9.0', missingPaths: [], hasInitScript: false },
          expected: ['@openreachtech/hora-alpha is 1.0.0, and its installer last ran for 0.9.0. Run `hora-alpha install` again.'],
        },
        {
          input: { recordedVersion: '0.9.0', missingPaths: [], hasInitScript: true },
          expected: ['@openreachtech/hora-alpha is 1.0.0, and its installer last ran for 0.9.0. Run `npm run hora:init`, which has to run `hora-alpha install`.'],
        },
        {
          input: { recordedVersion: '1.0.0', missingPaths: ['.claude/skills/alpha', '.claude/skills/beta'], hasInitScript: false },
          expected: ['@openreachtech/hora-alpha is recorded as equipped, but .claude/skills/alpha is missing. Run `hora-alpha install` again, with the same `--dir` if one was given.'],
        },
        {
          input: { recordedVersion: null, missingPaths: ['.claude/agents/alpha.md'], hasInitScript: false },
          expected: ['@openreachtech/hora-alpha is recorded as equipped, but .claude/agents/alpha.md is missing. Run `hora-alpha install` again, with the same `--dir` if one was given.'],
        },
        {
          input: { recordedVersion: '0.9.0', missingPaths: ['.claude/skills/alpha'], hasInitScript: false },
          expected: ['@openreachtech/hora-alpha is 1.0.0, and its installer last ran for 0.9.0. Run `hora-alpha install` again.'],
        },
        {
          input: { recordedVersion: '1.0.0', missingPaths: ['.claude/skills/alpha'], hasInitScript: true },
          expected: ['@openreachtech/hora-alpha is recorded as equipped, but .claude/skills/alpha is missing. Run `hora-alpha install` again, with the same `--dir` if one was given.'],
        },
      ]

      test.each(cases)('should name the command to run, recordedVersion: $input.recordedVersion, missingPaths: $input.missingPaths, hasInitScript: $input.hasInitScript', ({ input, expected }) => {
        const installedPackage = new InstalledPackage({
          directoryName: 'hora-alpha',
          skillNames: ['skill-alpha'],
          packageHash: { version: '1.0.0', bin: 'cli.js' },
        })
        const inspector = EquipInspector.create({
          installedPackage,
          equipRecordDirectory: {
            isEquipped: () => true,
            readRecordedVersion: () => input.recordedVersion,
            collectMissingPaths: () => input.missingPaths,
          },
          hasInitScript: input.hasInitScript,
        })

        const received = inspector.collectProblems()

        expect(received)
          .toEqual(expected)
      })
    })

    describe('with an add-on that ships no skill', () => {
      const cases = [
        {
          title: 'an installer that left no record',
          input: { recordHash: {} },
          expected: ["@openreachtech/hora-alpha is installed but not equipped. Add `hora-alpha install` to the project's install step and run it."],
        },
        {
          title: 'a record of another version',
          input: {
            recordHash: {
              'hora-alpha': {
                version: '0.9.0',
                installations: { '.claude/skills': { skillNames: [] } },
              },
            },
          },
          expected: ['@openreachtech/hora-alpha is 1.0.0, and its installer last ran for 0.9.0. Run `hora-alpha install` again.'],
        },
        {
          title: 'a record of the installed version that names no skill',
          input: {
            recordHash: {
              'hora-alpha': {
                version: '1.0.0',
                installations: { '.claude/skills': { skillNames: [] } },
              },
            },
          },
          expected: [],
        },
      ]

      test.each(cases)('$title', ({ input, expected }) => {
        const installedPackage = new InstalledPackage({
          workingDirectoryPath: '/tmp/acme',
          directoryName: 'hora-alpha',
          skillNames: [],
          hasAddonDefinition: true,
          packageHash: { version: '1.0.0', bin: 'cli.js' },
        })
        const inspector = EquipInspector.create({
          installedPackage,
          equipRecordDirectory: new EquipRecordDirectory(input),
        })

        const received = inspector.collectProblems()

        expect(received)
          .toEqual(expected)
      })
    })

    describe('with an installed add-on that ships wings and no skill', () => {
      const cases = [
        {
          title: 'nothing the installer wrote',
          input: { fileHash: {} },
          expected: ["@openreachtech/hora-addon-alpha is installed but not equipped. Add `hora-addon-alpha install` to the project's install step and run it."],
        },
        {
          title: 'the definition alone, as an installation of the wings part leaves it',
          input: { fileHash: { '.hora/addons/alpha.json': { name: 'alpha' } } },
          expected: [],
        },
        {
          title: 'a record of another version beside the definition',
          input: {
            fileHash: {
              '.hora/addons/alpha.json': { name: 'alpha' },
              '.hora/hora-addon-alpha.json': {
                version: '0.9.0',
                installations: { '.claude/skills': { skillNames: [] } },
              },
            },
          },
          expected: ['@openreachtech/hora-addon-alpha is 1.0.0, and its installer last ran for 0.9.0. Run `hora-addon-alpha install` again.'],
        },
      ]

      test.each(cases)('$title', ({ input, expected }) => {
        const fixture = ResolveProjectFixture.create()

        fixture.installPackage({
          directoryName: 'hora-addon-alpha',
          isEquipped: false,
        })
        fixture.writeJson({
          relativePath: 'node_modules/@openreachtech/hora-addon-alpha/dist/addon.json',
          hash: { activeWhen: 'always' },
        })
        Object.entries(input.fileHash)
          .forEach(([relativePath, hash]) => {
            fixture.writeJson({ relativePath, hash })
          })

        const installedPackage = InstalledPackage.create({
          workingDirectoryPath: fixture.rootPath,
          directoryName: 'hora-addon-alpha',
        })
        const inspector = EquipInspector.create({
          installedPackage,
          equipRecordDirectory: EquipRecordDirectory.create({ workingDirectoryPath: fixture.rootPath }),
        })

        const received = inspector.collectProblems()

        fixture.remove()

        expect(received)
          .toEqual(expected)
      })
    })
  })
})
