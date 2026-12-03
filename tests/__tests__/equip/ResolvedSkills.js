import fs from 'node:fs'

import EquipRecords from '../../../lib/equip/EquipRecords.js'
import InstalledPackage from '../../../lib/equip/InstalledPackage.js'
import ResolvedOrigins from '../../../lib/equip/ResolvedOrigins.js'
import ResolvedSkills from '../../../lib/equip/ResolvedSkills.js'

import ResolveProjectFixture from '../../tools/ResolveProjectFixture.js'

describe('ResolvedSkills', () => {
  const fixture = ResolveProjectFixture.create()
  const buildSkills = () => {
    const installedPackages = InstalledPackage.collectAll({ workingDirectoryPath: fixture.rootPath })

    return ResolvedSkills.create({
      workingDirectoryPath: fixture.rootPath,
      installedPackages,
      equipRecords: EquipRecords.create({ workingDirectoryPath: fixture.rootPath }),
      origins: ResolvedOrigins.create({
        workingDirectoryPath: fixture.rootPath,
        installedPackages,
        catalogRows: [],
      })
        .build(),
    })
  }

  beforeEach(() => {
    fs.rmSync(fixture.rootPath, { recursive: true, force: true })
    fs.mkdirSync(fixture.rootPath, { recursive: true })
  })

  afterAll(() => {
    fixture.remove()
  })

  describe('#build()', () => {
    test('should be empty for a project without packages', () => {
      const received = buildSkills()
        .build()

      expect(received)
        .toEqual({ anyRow: [], byOrigin: {} })
    })

    test('should bound the skills of the baseline project by row', () => {
      fixture.installSampleProject()

      const received = buildSkills()
        .build()

      expect(received)
        .toEqual({
          anyRow: ['hoc-naming', 'hora'],
          byOrigin: {
            'acme-api': ['hoc-jest', 'sample-api-resolvers', 'sample-graphql', 'sample-rest'],
            'acme-web': ['hoc-jest', 'sample-graphql', 'sample-rest', 'sample-web-components'],
          },
        })
    })

    test('should add the skills the project wrote itself to anyRow, and skip a directory without SKILL.md', () => {
      fixture.installSampleProject()
      fixture.writeText({ relativePath: '.claude/skills/own-skill/SKILL.md', text: '# own\n' })
      fixture.writeText({ relativePath: '.claude/skills/not-a-skill/README.md', text: '# nope\n' })
      fixture.writeText({ relativePath: '.claude/skills/hoc-naming/SKILL.md', text: '# installed\n' })

      const received = buildSkills()
        .build()

      expect(received.anyRow)
        .toEqual(['hoc-naming', 'hora', 'own-skill'])
    })

    test('should give a protocol skill only to origins that serve or consume its protocol', () => {
      fixture.installSampleProject()
      fixture.installPackage({
        directoryName: 'hora-skills-sample-graphql-only',
        declarationHash: {
          schemaVersion: 1,
          kind: 'origin',
          horaKit: '>=0.1.0 <1.0.0',
          name: 'acme-worker',
          role: 'backend',
          language: 'python',
          serves: ['graphql@1'],
          template: null,
        },
        skillNames: ['sample-worker'],
      })

      const received = buildSkills()
        .build()

      expect(received.byOrigin['acme-worker'])
        .toEqual(['sample-graphql', 'sample-worker'])
    })
  })
})
