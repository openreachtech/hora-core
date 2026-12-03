import fs from 'node:fs'

import InstalledPackage from '../../../lib/equip/InstalledPackage.js'
import EquipRecordDirectory from '../../../lib/equip/EquipRecordDirectory.js'

import ResolveProjectFixture from '../../tools/ResolveProjectFixture.js'

describe('InstalledPackage', () => {
  const fixture = ResolveProjectFixture.create()
  const findPackage = ({ directoryName }) => InstalledPackage.collectAll({ workingDirectoryPath: fixture.rootPath })
    .find(it => it.directoryName === directoryName)

  beforeEach(() => {
    fs.rmSync(fixture.rootPath, { recursive: true, force: true })
    fs.mkdirSync(fixture.rootPath, { recursive: true })
  })

  afterAll(() => {
    fixture.remove()
  })

  describe('.collectAll()', () => {
    test('should be empty without the scope directory', () => {
      const received = InstalledPackage.collectAll({ workingDirectoryPath: fixture.rootPath })

      expect(received)
        .toEqual([])
    })

    test('should list the packages with a dist directory, sorted by name', () => {
      fixture.installSampleProject()
      fixture.writeJson({
        relativePath: 'node_modules/@openreachtech/no-dist/package.json',
        hash: { name: '@openreachtech/no-dist', version: '1.0.0' },
      })

      const received = InstalledPackage.collectAll({ workingDirectoryPath: fixture.rootPath })
        .map(it => it.name)

      expect(received)
        .toEqual([
          '@openreachtech/hora',
          '@openreachtech/hora-skills-sample-api',
          '@openreachtech/hora-skills-sample-core',
          '@openreachtech/hora-skills-sample-protocols',
          '@openreachtech/hora-skills-sample-web',
        ])
    })
  })

  describe('#kind and #version', () => {
    test('should read them from the declaration and package.json', () => {
      fixture.installSampleProject()

      const received = findPackage({ directoryName: 'hora-skills-sample-api' })

      expect({ kind: received.kind, version: received.version })
        .toEqual({ kind: 'origin', version: '0.7.0' })
    })

    test('should give a null kind to a package without a declaration', () => {
      fixture.installSampleProject()

      const received = findPackage({ directoryName: 'hora' })

      expect(received.kind)
        .toBeNull()
    })
  })

  describe('#buildRecordName()', () => {
    const cases = [
      { input: { directoryName: 'hora' }, expected: 'equip-core' },
      { input: { directoryName: 'hora-skills-sample-api' }, expected: 'hora-skills-sample-api' },
    ]

    test.each(cases)('directoryName: $input.directoryName', ({ input, expected }) => {
      fixture.installSampleProject()

      const received = findPackage(input)
        .buildRecordName()

      expect(received)
        .toBe(expected)
    })
  })

  describe('#isEquippable()', () => {
    const cases = [
      { input: { skillNames: ['a-skill'], binHash: { tool: 'x.js' } }, expected: true },
      { input: { skillNames: [], binHash: { tool: 'x.js' } }, expected: false },
      { input: { skillNames: ['a-skill'], binHash: null }, expected: false },
    ]

    test.each(cases)('skillNames: $input.skillNames, binHash: $input.binHash', ({ input, expected }) => {
      fixture.installPackage({ directoryName: 'hora-sample-pack', ...input })

      const received = findPackage({ directoryName: 'hora-sample-pack' })
        .isEquippable()

      expect(received)
        .toBe(expected)
    })
  })

  describe('#collectEquipProblems()', () => {
    const cases = [
      { input: { isEquipped: true, version: '1.0.0', recordVersion: '1.0.0' }, expected: [] },
      {
        input: { isEquipped: false, version: '1.0.0', recordVersion: '1.0.0' },
        expected: ["@openreachtech/hora-sample-pack is installed but not equipped. Add `hora-sample-pack install` to the project's install step and run it."],
      },
      {
        input: { isEquipped: true, version: '1.1.0', recordVersion: '1.0.0' },
        expected: ['@openreachtech/hora-sample-pack is 1.1.0, and its installer last ran for 1.0.0. Run `hora-sample-pack install` again.'],
      },
    ]

    test.each(cases)('isEquipped: $input.isEquipped, version: $input.version, recordVersion: $input.recordVersion', ({ input, expected }) => {
      fixture.installPackage({
        directoryName: 'hora-sample-pack',
        skillNames: ['a-skill'],
        ...input,
      })

      const received = findPackage({ directoryName: 'hora-sample-pack' })
        .collectEquipProblems({
          equipRecordDirectory: EquipRecordDirectory.create({ workingDirectoryPath: fixture.rootPath }),
        })

      expect(received)
        .toEqual(expected)
    })
  })

  describe('#collectProblems()', () => {
    const cases = [
      { input: { horaCoreVersion: '0.19.0', horaKit: '>=0.1.0 <1.0.0' }, expected: [] },
      { input: { horaCoreVersion: '1.0.0', horaKit: '>=0.1.0 <1.0.0' }, expected: ['@openreachtech/hora-sample-pack requires hora-core >=0.1.0 <1.0.0, and this is 1.0.0'] },
      { input: { horaCoreVersion: '0.19.0', horaKit: '~0.19.0' }, expected: ['@openreachtech/hora-sample-pack has a horaKit range that cannot be read: ~0.19.0'] },
    ]

    test.each(cases)('horaCoreVersion: $input.horaCoreVersion, horaKit: $input.horaKit', ({ input, expected }) => {
      fixture.installPackage({
        directoryName: 'hora-sample-pack',
        declarationHash: { schemaVersion: 1, kind: 'language', language: 'js-ts', horaKit: input.horaKit },
      })

      const received = findPackage({ directoryName: 'hora-sample-pack' })
        .collectProblems({ horaCoreVersion: input.horaCoreVersion })

      expect(received)
        .toEqual(expected)
    })

    test('should accept a declaration without horaKit', () => {
      fixture.installPackage({
        directoryName: 'hora-sample-pack',
        declarationHash: { schemaVersion: 1, kind: 'language', language: 'js-ts' },
      })

      const received = findPackage({ directoryName: 'hora-sample-pack' })
        .collectProblems({ horaCoreVersion: '0.19.0' })

      expect(received)
        .toEqual([])
    })
  })

  describe('#buildPagePath()', () => {
    test('should name the page of dist/stack when it exists, else null', () => {
      fixture.installSampleProject()

      const sampleApi = findPackage({ directoryName: 'hora-skills-sample-api' })

      expect([
        sampleApi.buildPagePath({ pagePath: 'middleware.md' }),
        sampleApi.buildPagePath({ pagePath: 'missing.md' }),
      ])
        .toEqual([
          'node_modules/@openreachtech/hora-skills-sample-api/dist/stack/middleware.md',
          null,
        ])
    })
  })

  describe('skill names', () => {
    test('should send each kind its skills', () => {
      fixture.installSampleProject()

      const received = {
        core: findPackage({ directoryName: 'hora-skills-sample-core' })
          .collectAnyRowSkillNames(),
        coreByJsTs: findPackage({ directoryName: 'hora-skills-sample-core' })
          .collectOriginSkillNames({ originHash: { name: 'acme-api', language: 'js-ts', serves: [], consumes: [] } }),
        api: findPackage({ directoryName: 'hora-skills-sample-api' })
          .collectOriginSkillNames({ originHash: { name: 'acme-web', language: 'js-ts', serves: [], consumes: [] } }),
        protocols: findPackage({ directoryName: 'hora-skills-sample-protocols' })
          .collectOriginSkillNames({ originHash: { name: 'acme-api', language: 'js-ts', serves: ['rest@1'], consumes: [] } }),
        undeclared: findPackage({ directoryName: 'hora' })
          .collectAnyRowSkillNames(),
      }

      expect(received)
        .toEqual({
          core: ['hoc-naming'],
          coreByJsTs: ['hoc-jest'],
          api: [],
          protocols: ['sample-rest'],
          undeclared: ['hora'],
        })
    })
  })
})
