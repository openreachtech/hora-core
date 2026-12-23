import fs from 'node:fs'
import path from 'node:path'

import ShadowedSkillInspector from '../../../lib/equip/ShadowedSkillInspector.js'

import ResolveProjectFixture from '../../tools/ResolveProjectFixture.js'

const collectWarnings = ({ fixture, installedPackages }) => ShadowedSkillInspector.create({
  workingDirectoryPath: fixture.rootPath,
  installedPackages,
})
  .collectWarnings()

describe('ShadowedSkillInspector', () => {
  describe('constructor', () => {
    describe('should keep property', () => {
      const cases = [
        {
          input: {
            workingDirectoryPath: '/tmp/acme',
            installedPackages: [],
          },
        },
        {
          input: {
            workingDirectoryPath: '/tmp/sample-app',
            installedPackages: [{ name: 'acme-package', skillNames: ['one'] }],
          },
        },
      ]

      test.each(cases)('workingDirectoryPath: $input.workingDirectoryPath', ({ input }) => {
        const inspector = new ShadowedSkillInspector(input)

        expect(inspector)
          .toHaveProperty('workingDirectoryPath', input.workingDirectoryPath)
        expect(inspector)
          .toHaveProperty('installedPackages', input.installedPackages)
      })
    })
  })

  describe('.get:fs', () => {
    describe('when called as is', () => {
      test('should be fixed value', () => {
        const received = ShadowedSkillInspector.fs

        expect(received)
          .toBe(fs) // same reference
      })
    })
  })

  describe('.get:path', () => {
    describe('when called as is', () => {
      test('should be fixed value', () => {
        const received = ShadowedSkillInspector.path

        expect(received)
          .toBe(path) // same reference
      })
    })
  })

  describe('#collectWarnings()', () => {
    describe('with no kit/skills directory in the project', () => {
      test('should collect nothing', () => {
        const fixture = ResolveProjectFixture.create()

        fixture.installSampleProject()

        const installedPackages = ShadowedSkillInspector.InstalledPackageCtor.collectAll({
          workingDirectoryPath: fixture.rootPath,
        })
        const received = collectWarnings({ fixture, installedPackages })

        fixture.remove()

        expect(received)
          .toEqual([])
      })
    })

    describe('with a project skill no installed package ships', () => {
      test('should collect nothing', () => {
        const fixture = ResolveProjectFixture.create()

        fixture.installSampleProject()
        fixture.writeText({
          relativePath: 'kit/skills/own-skill/SKILL.md',
          text: '# own-skill\n',
        })

        const installedPackages = ShadowedSkillInspector.InstalledPackageCtor.collectAll({
          workingDirectoryPath: fixture.rootPath,
        })
        const received = collectWarnings({ fixture, installedPackages })

        fixture.remove()

        expect(received)
          .toEqual([])
      })
    })

    describe('with a project skill named like a skill a package ships', () => {
      test('should collect one warning naming the path and the package', () => {
        const fixture = ResolveProjectFixture.create()

        fixture.installSampleProject()
        fixture.writeText({
          relativePath: 'kit/skills/hora/SKILL.md',
          text: '# hora\n',
        })
        fixture.writeText({
          relativePath: 'kit/skills/own-skill/SKILL.md',
          text: '# own-skill\n',
        })

        const installedPackages = ShadowedSkillInspector.InstalledPackageCtor.collectAll({
          workingDirectoryPath: fixture.rootPath,
        })
        const received = collectWarnings({ fixture, installedPackages })

        fixture.remove()

        expect(received)
          .toEqual([
            'kit/skills/hora replaces the hora skill that @openreachtech/hora ships, so the shipped skill never runs. Remove the project copy to use the shipped one.',
          ])
      })
    })

    describe('with several shadowed skills', () => {
      test('should collect one warning per skill, in name order', () => {
        const fixture = ResolveProjectFixture.create()

        fixture.installSampleProject()
        fixture.writeText({
          relativePath: 'kit/skills/sample-web-components/SKILL.md',
          text: '# sample-web-components\n',
        })
        fixture.writeText({
          relativePath: 'kit/skills/hora/SKILL.md',
          text: '# hora\n',
        })

        const installedPackages = ShadowedSkillInspector.InstalledPackageCtor.collectAll({
          workingDirectoryPath: fixture.rootPath,
        })
        const received = collectWarnings({ fixture, installedPackages })

        fixture.remove()

        expect(received)
          .toEqual([
            'kit/skills/hora replaces the hora skill that @openreachtech/hora ships, so the shipped skill never runs. Remove the project copy to use the shipped one.',
            'kit/skills/sample-web-components replaces the sample-web-components skill that @openreachtech/hora-skills-sample-web ships, so the shipped skill never runs. Remove the project copy to use the shipped one.',
          ])
      })
    })

    describe('with a project skill that is a symbolic link to a directory', () => {
      test('should collect one warning', () => {
        const fixture = ResolveProjectFixture.create()

        fixture.installSampleProject()
        fixture.writeText({
          relativePath: 'shared/hora/SKILL.md',
          text: '# hora\n',
        })
        fixture.writeText({
          relativePath: 'kit/skills/own-skill/SKILL.md',
          text: '# own-skill\n',
        })
        fs.symlinkSync(
          fixture.buildPath({ relativePath: 'shared/hora' }),
          fixture.buildPath({ relativePath: 'kit/skills/hora' })
        )

        const installedPackages = ShadowedSkillInspector.InstalledPackageCtor.collectAll({
          workingDirectoryPath: fixture.rootPath,
        })
        const received = collectWarnings({ fixture, installedPackages })

        fixture.remove()

        expect(received)
          .toEqual([
            'kit/skills/hora replaces the hora skill that @openreachtech/hora ships, so the shipped skill never runs. Remove the project copy to use the shipped one.',
          ])
      })
    })

    describe('with a project skill whose name differs from a shipped one only in case', () => {
      test('should warn exactly where the file system reads the two names as one', () => {
        const fixture = ResolveProjectFixture.create()

        fixture.installSampleProject()
        fixture.writeText({
          relativePath: 'kit/skills/Hora/SKILL.md',
          text: '# hora\n',
        })

        const isSamePath = fs.existsSync(fixture.buildPath({ relativePath: 'kit/skills/hora' }))
        const installedPackages = ShadowedSkillInspector.InstalledPackageCtor.collectAll({
          workingDirectoryPath: fixture.rootPath,
        })
        const received = collectWarnings({ fixture, installedPackages })

        fixture.remove()

        expect(received)
          .toHaveLength(Number(isSamePath))
      })
    })

    describe('with a plain file named like a shipped skill', () => {
      test('should collect nothing', () => {
        const fixture = ResolveProjectFixture.create()

        fixture.installSampleProject()
        fixture.writeText({
          relativePath: 'kit/skills/hora',
          text: 'not a directory\n',
        })

        const installedPackages = ShadowedSkillInspector.InstalledPackageCtor.collectAll({
          workingDirectoryPath: fixture.rootPath,
        })
        const received = collectWarnings({ fixture, installedPackages })

        fixture.remove()

        expect(received)
          .toEqual([])
      })
    })

    describe('with a kit/skills that is a plain file', () => {
      test('should collect nothing and not throw', () => {
        const fixture = ResolveProjectFixture.create()

        fixture.installSampleProject()
        fixture.writeText({
          relativePath: 'kit/skills',
          text: 'not a directory\n',
        })

        const installedPackages = ShadowedSkillInspector.InstalledPackageCtor.collectAll({
          workingDirectoryPath: fixture.rootPath,
        })
        const received = collectWarnings({ fixture, installedPackages })

        fixture.remove()

        expect(received)
          .toEqual([])
      })
    })

    describe('with a kit/skills directory that cannot be read', () => {
      class PermissionError extends Error {
        code = 'EACCES'
      }

      class DeniedShadowedSkillInspector extends ShadowedSkillInspector {
        static get fs () {
          return {
            ...fs,
            statSync: () => {
              throw new PermissionError('EACCES: permission denied, stat')
            },
          }
        }
      }

      test('should collect nothing and not throw', () => {
        const fixture = ResolveProjectFixture.create()

        fixture.installSampleProject()
        fixture.writeText({
          relativePath: 'kit/skills/hora/SKILL.md',
          text: '# hora\n',
        })

        const installedPackages = ShadowedSkillInspector.InstalledPackageCtor.collectAll({
          workingDirectoryPath: fixture.rootPath,
        })
        const inspector = DeniedShadowedSkillInspector.create({
          workingDirectoryPath: fixture.rootPath,
          installedPackages,
        })
        const received = inspector.collectWarnings()

        fixture.remove()

        expect(received)
          .toEqual([])
      })
    })

    describe('with a shipped skill only under .claude/skills', () => {
      test('should collect nothing', () => {
        const fixture = ResolveProjectFixture.create()

        fixture.installSampleProject()
        fixture.writeText({
          relativePath: '.claude/skills/hora/SKILL.md',
          text: '# hora\n',
        })

        const installedPackages = ShadowedSkillInspector.InstalledPackageCtor.collectAll({
          workingDirectoryPath: fixture.rootPath,
        })
        const received = collectWarnings({ fixture, installedPackages })

        fixture.remove()

        expect(received)
          .toEqual([])
      })
    })
  })
})
