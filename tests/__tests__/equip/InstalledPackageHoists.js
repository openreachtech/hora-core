import fs from 'node:fs'

import EquipRecordDirectory from '../../../lib/equip/EquipRecordDirectory.js'
import InstalledPackage from '../../../lib/equip/InstalledPackage.js'

import ResolveProjectFixture from '../../tools/ResolveProjectFixture.js'

const memberRelativePath = 'packages/sample-app'

describe('InstalledPackage', () => {
  describe('.collectAll()', () => {
    describe('in a workspace member whose packages are hoisted to the root', () => {
      const fixture = ResolveProjectFixture.create()
      const memberPath = fixture.buildPath({ relativePath: memberRelativePath })

      beforeAll(() => {
        fixture.installPackage({ directoryName: 'hora-alpha', version: '1.0.0' })
        fixture.installPackage({ directoryName: 'hora-beta', version: '1.0.0' })
        fixture.installPackage({ directoryName: 'hora-delta', version: '1.0.0' })
        fixture.writeJson({
          relativePath: `${memberRelativePath}/package.json`,
          hash: {
            dependencies: { '@openreachtech/hora-alpha': '^1.0.0' },
            optionalDependencies: { '@openreachtech/hora-beta': '^1.0.0' },
          },
        })
        fixture.writeJson({
          relativePath: `${memberRelativePath}/node_modules/@openreachtech/hora-alpha/package.json`,
          hash: { version: '2.0.0' },
        })
        fixture.writeText({
          relativePath: `${memberRelativePath}/node_modules/@openreachtech/hora-beta/dist/README.md`,
          text: '',
        })
        fixture.writeJson({
          relativePath: `${memberRelativePath}/node_modules/@openreachtech/hora-gamma/package.json`,
          hash: { version: '3.0.0' },
        })
      })

      afterAll(() => {
        fixture.remove()
      })

      describe('should list each own or declared package once, the nearest copy winning, sorted by name', () => {
        test('should be the names and versions of the nearest packages', () => {
          const received = InstalledPackage.collectAll({ workingDirectoryPath: memberPath })
            .map(it => [it.name, it.version])

          expect(received)
            .toEqual([
              ['@openreachtech/hora-alpha', '2.0.0'],
              ['@openreachtech/hora-beta', '1.0.0'],
              ['@openreachtech/hora-gamma', '3.0.0'],
            ])
        })
      })

      describe('should keep the member as the working directory', () => {
        test('should be the member path for every package', () => {
          const received = InstalledPackage.collectAll({ workingDirectoryPath: memberPath })
            .map(it => it.workingDirectoryPath)

          expect(received)
            .toEqual([memberPath, memberPath, memberPath])
        })
      })
    })

    describe('in a workspace member without its own node_modules', () => {
      const fixture = ResolveProjectFixture.create()
      const memberPath = fixture.buildPath({ relativePath: memberRelativePath })

      beforeAll(() => {
        fixture.installPackage({
          directoryName: 'hora-alpha',
          skillNames: ['alpha-skill'],
        })
        fixture.writeJson({
          relativePath: `${memberRelativePath}/package.json`,
          hash: { devDependencies: { '@openreachtech/hora-alpha': '^1.0.0' } },
        })
      })

      afterAll(() => {
        fixture.remove()
      })

      test('should read the skills of the declared hoisted package', () => {
        const received = InstalledPackage.collectAll({ workingDirectoryPath: memberPath })
          .map(it => [it.name, it.skillNames])

        expect(received)
          .toEqual([
            ['@openreachtech/hora-alpha', ['alpha-skill']],
          ])
      })
    })

    describe('in a workspace member without a package.json', () => {
      const fixture = ResolveProjectFixture.create()
      const memberPath = fixture.buildPath({ relativePath: memberRelativePath })

      beforeAll(() => {
        fixture.installPackage({ directoryName: 'hora-alpha' })
        fs.mkdirSync(memberPath, { recursive: true })
      })

      afterAll(() => {
        fixture.remove()
      })

      test('should leave the hoisted package out', () => {
        const received = InstalledPackage.collectAll({ workingDirectoryPath: memberPath })

        expect(received)
          .toEqual([])
      })
    })
  })
})

describe('InstalledPackage', () => {
  describe('#buildPagePath()', () => {
    const fixture = ResolveProjectFixture.create()
    const memberPath = fixture.buildPath({ relativePath: memberRelativePath })

    beforeAll(() => {
      fixture.installPackage({
        directoryName: 'hora-alpha',
        pageHash: { 'origins/acme-api.md': '# acme-api\n' },
      })
      fs.mkdirSync(memberPath, { recursive: true })
    })

    afterAll(() => {
      fixture.remove()
    })

    describe('should name the page of a hoisted package relative to the member, else null', () => {
      const cases = [
        {
          input: { pagePath: 'origins/acme-api.md' },
          expected: '../../node_modules/@openreachtech/hora-alpha/dist/stack/origins/acme-api.md',
        },
        {
          input: { pagePath: 'missing.md' },
          expected: null,
        },
      ]

      test.each(cases)('pagePath: $input.pagePath', ({ input, expected }) => {
        const installedPackage = InstalledPackage.create({
          workingDirectoryPath: memberPath,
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
  describe('#collectEquipProblems()', () => {
    const fixture = ResolveProjectFixture.create()
    const memberPath = fixture.buildPath({ relativePath: memberRelativePath })

    beforeAll(() => {
      fixture.installPackage({
        directoryName: 'hora-alpha',
        skillNames: ['alpha-skill'],
        isEquipped: false,
      })
      fixture.writeJson({
        relativePath: `${memberRelativePath}/package.json`,
        hash: { dependencies: { '@openreachtech/hora-alpha': '^1.0.0' } },
      })
      fixture.writeJson({
        relativePath: `${memberRelativePath}/.hora/hora-alpha.json`,
        hash: {
          version: '1.0.0',
          installations: {
            '.claude/skills': { skillNames: ['alpha-skill'] },
          },
        },
      })
      fixture.writeText({
        relativePath: `${memberRelativePath}/.claude/skills/alpha-skill/SKILL.md`,
        text: '# alpha-skill\n',
      })
    })

    afterAll(() => {
      fixture.remove()
    })

    test('should read the record of a hoisted package from the member', () => {
      const [installedPackage] = InstalledPackage.collectAll({ workingDirectoryPath: memberPath })
      const equipRecordDirectory = EquipRecordDirectory.create({ workingDirectoryPath: memberPath })

      const received = installedPackage.collectEquipProblems({ equipRecordDirectory })

      expect(received)
        .toEqual([])
    })
  })
})
