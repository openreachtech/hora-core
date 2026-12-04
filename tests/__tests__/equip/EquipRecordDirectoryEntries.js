import EquipRecordDirectory from '../../../lib/equip/EquipRecordDirectory.js'

import ResolveProjectFixture from '../../tools/ResolveProjectFixture.js'

describe('EquipRecordDirectory', () => {
  describe('.pickNames()', () => {
    describe('should be the skill names and the entry names of an installation', () => {
      const cases = [
        {
          input: {
            installation: {
              skillNames: ['alpha'],
              entryNames: ['beta', 1],
            },
          },
          expected: ['alpha', 'beta'],
        },
        {
          input: {
            installation: null,
          },
          expected: [],
        },
      ]

      test.each(cases)('installation: $input.installation', ({ input, expected }) => {
        const received = EquipRecordDirectory.pickNames(input)

        expect(received)
          .toEqual(expected)
      })
    })
  })
})

describe('EquipRecordDirectory', () => {
  describe('#collectInstallationEntries()', () => {
    describe('should be each installation directory with its installation', () => {
      const cases = [
        {
          input: {
            recordHash: {
              pack: {
                installations: {
                  '.claude/skills': { entryNames: ['alpha'] },
                  '.claude/agents': { entryNames: ['beta.md'] },
                },
              },
            },
          },
          expected: [
            ['.claude/skills', { entryNames: ['alpha'] }],
            ['.claude/agents', { entryNames: ['beta.md'] }],
          ],
        },
        {
          input: {
            recordHash: {
              pack: {
                installations: null,
              },
            },
          },
          expected: [],
        },
        {
          input: {
            recordHash: {},
          },
          expected: [],
        },
      ]

      test.each(cases)('recordHash: $input.recordHash', ({ input, expected }) => {
        const directory = new EquipRecordDirectory(input)

        const received = directory.collectInstallationEntries({ recordName: 'pack' })

        expect(received)
          .toEqual(expected)
      })
    })
  })
})

describe('EquipRecordDirectory', () => {
  describe('#collectMissingPaths()', () => {
    const fixture = ResolveProjectFixture.create()

    beforeAll(() => {
      fixture.writeText({
        relativePath: '.claude/skills/alpha/SKILL.md',
        text: '# alpha\n',
      })
      fixture.writeText({
        relativePath: '.claude/agents/beta.md',
        text: '# beta\n',
      })
    })

    afterAll(() => {
      fixture.remove()
    })

    describe('should be the recorded paths absent from the working directory', () => {
      const cases = [
        {
          input: {
            installations: {
              '.claude/skills': { skillNames: ['alpha'] },
              '.claude/agents': { entryNames: ['beta.md'] },
            },
          },
          expected: [],
        },
        {
          input: {
            installations: {
              '.claude/skills': { skillNames: ['alpha', 'gamma'] },
              '.claude/agents': { entryNames: ['beta.md', 'delta.md'] },
            },
          },
          expected: [
            '.claude/skills/gamma',
            '.claude/agents/delta.md',
          ],
        },
        {
          input: {
            installations: {
              [`${fixture.rootPath}/.claude/skills`]: { skillNames: ['alpha'] },
            },
          },
          expected: [],
        },
        {
          input: {
            installations: {
              '.claude/skills': { skillNames: [] },
            },
          },
          expected: [],
        },
      ]

      test.each(cases)('installations: $input.installations', ({ input, expected }) => {
        const directory = new EquipRecordDirectory({
          recordHash: {
            pack: {
              version: '1.0.0',
              installations: input.installations,
            },
          },
        })

        const received = directory.collectMissingPaths({
          recordName: 'pack',
          workingDirectoryPath: fixture.rootPath,
        })

        expect(received)
          .toEqual(expected)
      })
    })
  })
})
