import fs from 'node:fs'
import os from 'node:os'
import path from 'node:path'

import ResolveProjectFixture from '../../../tools/ResolveProjectFixture.js'

describe('ResolveProjectFixture', () => {
  describe('constructor', () => {
    describe('should keep property', () => {
      describe('#rootPath', () => {
        const cases = [
          {
            input: {
              rootPath: '/tmp/acme',
            },
            expected: '/tmp/acme',
          },
          {
            input: {
              rootPath: '/tmp/sample-app',
            },
            expected: '/tmp/sample-app',
          },
        ]

        test.each(cases)('rootPath: $input.rootPath', ({ input, expected }) => {
          const fixture = new ResolveProjectFixture(input)

          expect(fixture)
            .toHaveProperty('rootPath', expected)
        })
      })
    })
  })
})

describe('ResolveProjectFixture', () => {
  describe('.create()', () => {
    describe('should be an instance of own class', () => {
      test('should make a temporary directory', () => {
        const fixture = ResolveProjectFixture.create()
        const isDirectory = fs.statSync(fixture.rootPath)
          .isDirectory()
        const parentPath = path.dirname(fixture.rootPath)

        fixture.remove()

        expect(fixture)
          .toBeInstanceOf(ResolveProjectFixture)
        expect(isDirectory)
          .toBe(true)
        expect(parentPath)
          .toBe(os.tmpdir())
      })
    })

    describe('should call constructor', () => {
      test('should pass the path of the made directory', () => {
        const SpyClass = constructorSpy.spyOn(ResolveProjectFixture)

        const fixture = SpyClass.create()

        fixture.remove()

        expect(SpyClass.__spy__)
          .toHaveBeenCalledWith({
            rootPath: fixture.rootPath,
          })
      })
    })
  })
})

describe('ResolveProjectFixture', () => {
  describe('.get:scopeName', () => {
    describe('when called as is', () => {
      test('should be fixed value', () => {
        const received = ResolveProjectFixture.scopeName

        expect(received)
          .toBe('@openreachtech')
      })
    })
  })
})

describe('ResolveProjectFixture', () => {
  describe('#get:Ctor', () => {
    class AlphaResolveProjectFixture extends ResolveProjectFixture {}

    class BetaResolveProjectFixture extends ResolveProjectFixture {}

    describe('should be constructor of instance', () => {
      const cases = [
        {
          input: {
            FixtureCtor: ResolveProjectFixture,
          },
          expected: ResolveProjectFixture,
        },
        {
          input: {
            FixtureCtor: AlphaResolveProjectFixture,
          },
          expected: AlphaResolveProjectFixture,
        },
        {
          input: {
            FixtureCtor: BetaResolveProjectFixture,
          },
          expected: BetaResolveProjectFixture,
        },
      ]

      test.each(cases)('FixtureCtor: $input.FixtureCtor.name', ({ input, expected }) => {
        const fixture = new input.FixtureCtor({
          rootPath: '/tmp/acme',
        })

        const received = fixture.Ctor

        expect(received)
          .toBe(expected)
      })
    })
  })
})

describe('ResolveProjectFixture', () => {
  describe('#buildPath()', () => {
    describe('should place the relative path under the root', () => {
      const cases = [
        {
          input: {
            rootPath: '/tmp/acme',
            relativePath: '.hora/stack/resolved.json',
          },
          expected: '/tmp/acme/.hora/stack/resolved.json',
        },
        {
          input: {
            rootPath: '/tmp/sample-app',
            relativePath: 'docs/stack/README.md',
          },
          expected: '/tmp/sample-app/docs/stack/README.md',
        },
      ]

      test.each(cases)('relativePath: $input.relativePath', ({ input, expected }) => {
        const fixture = new ResolveProjectFixture({
          rootPath: input.rootPath,
        })

        const received = fixture.buildPath({
          relativePath: input.relativePath,
        })

        expect(received)
          .toBe(expected)
      })
    })
  })
})

describe('ResolveProjectFixture', () => {
  describe('#writeText()', () => {
    describe('should write the text, creating the directories above it', () => {
      const cases = [
        {
          input: {
            relativePath: 'acme.txt',
            text: 'acme\n',
          },
          expected: 'acme\n',
        },
        {
          input: {
            relativePath: 'docs/stack/origins/sample-app.md',
            text: '# sample-app\n',
          },
          expected: '# sample-app\n',
        },
      ]

      test.each(cases)('relativePath: $input.relativePath', ({ input, expected }) => {
        const fixture = ResolveProjectFixture.create()

        fixture.writeText(input)

        const received = fs.readFileSync(
          fixture.buildPath({ relativePath: input.relativePath }),
          'utf8'
        )

        fixture.remove()

        expect(received)
          .toBe(expected)
      })
    })
  })
})

describe('ResolveProjectFixture', () => {
  describe('#writeJson()', () => {
    describe('should write the hash as JSON indented by two spaces', () => {
      const cases = [
        {
          input: {
            relativePath: 'acme.json',
            hash: {},
          },
          expected: '{}\n',
        },
        {
          input: {
            relativePath: 'nested/sample-app.json',
            hash: {
              key: [1],
            },
          },
          expected: '{\n  "key": [\n    1\n  ]\n}\n',
        },
      ]

      test.each(cases)('relativePath: $input.relativePath', ({ input, expected }) => {
        const fixture = ResolveProjectFixture.create()

        fixture.writeJson(input)

        const received = fixture.readText({
          relativePath: input.relativePath,
        })

        fixture.remove()

        expect(received)
          .toBe(expected)
      })
    })
  })
})

describe('ResolveProjectFixture', () => {
  describe('#readText()', () => {
    describe('should read the text, or null when the file is absent', () => {
      const cases = [
        {
          input: {
            texts: [],
          },
          expected: null,
        },
        {
          input: {
            texts: ['acme\n'],
          },
          expected: 'acme\n',
        },
      ]

      test.each(cases)('texts: $input.texts', ({ input, expected }) => {
        const fixture = ResolveProjectFixture.create()

        input.texts.forEach(it => {
          fixture.writeText({
            relativePath: 'acme.txt',
            text: it,
          })
        })

        const received = fixture.readText({
          relativePath: 'acme.txt',
        })

        fixture.remove()

        expect(received)
          .toBe(expected)
      })
    })
  })
})

describe('ResolveProjectFixture', () => {
  describe('#installPackage()', () => {
    const packageRelativePath = 'node_modules/@openreachtech/hora-sample-library'

    describe('should write package.json with the name, the version and the bin', () => {
      const cases = [
        {
          input: {
            directoryName: 'hora-sample-library',
          },
          expected: {
            name: '@openreachtech/hora-sample-library',
            version: '1.0.0',
            bin: {
              'hora-sample-library': 'lib/equip/cli.js',
            },
          },
        },
        {
          input: {
            directoryName: 'hora-sample-library',
            version: '2.3.4',
            binHash: null,
          },
          expected: {
            name: '@openreachtech/hora-sample-library',
            version: '2.3.4',
          },
        },
      ]

      test.each(cases)('version: $expected.version', ({ input, expected }) => {
        const fixture = ResolveProjectFixture.create()

        fixture.installPackage(input)

        const received = JSON.parse(fixture.readText({
          relativePath: `${packageRelativePath}/package.json`,
        }))

        fixture.remove()

        expect(received)
          .toEqual(expected)
      })
    })

    describe('should write the declaration, the skills and the pages', () => {
      test('should place each file under dist', () => {
        const fixture = ResolveProjectFixture.create()

        fixture.installPackage({
          directoryName: 'hora-sample-library',
          declarationHash: {
            kind: 'principles',
          },
          skillNames: ['sample-skill'],
          pageHash: {
            'origins/acme-api.md': '# acme-api\n',
          },
        })

        const declaration = fixture.readText({
          relativePath: `${packageRelativePath}/dist/hora-package.json`,
        })
        const skill = fixture.readText({
          relativePath: `${packageRelativePath}/dist/skills/sample-skill/SKILL.md`,
        })
        const page = fixture.readText({
          relativePath: `${packageRelativePath}/dist/stack/origins/acme-api.md`,
        })

        fixture.remove()

        expect(JSON.parse(declaration))
          .toEqual({
            kind: 'principles',
          })
        expect(skill)
          .toBe('# sample-skill\n')
        expect(page)
          .toBe('# acme-api\n')
      })
    })

    describe('should record the package as equipped unless told otherwise', () => {
      const cases = [
        {
          input: {
            isEquipped: true,
          },
          expected: [
            '{',
            '  "version": "1.0.0",',
            '  "installations": {',
            '    ".claude/skills": {',
            '      "skillNames": [',
            '        "sample-skill"',
            '      ]',
            '    }',
            '  }',
            '}',
            '',
          ].join('\n'),
        },
        {
          input: {
            isEquipped: false,
          },
          expected: null,
        },
      ]

      test.each(cases)('isEquipped: $input.isEquipped', ({ input, expected }) => {
        const fixture = ResolveProjectFixture.create()

        fixture.installPackage({
          directoryName: 'hora-sample-library',
          skillNames: ['sample-skill'],
          ...input,
        })

        const received = fixture.readText({
          relativePath: '.hora/hora-sample-library.json',
        })

        fixture.remove()

        expect(received)
          .toEqual(expected)
      })
    })
  })
})

describe('ResolveProjectFixture', () => {
  describe('#writeEquipRecord()', () => {
    describe('should write the record an installer leaves in .hora', () => {
      const cases = [
        {
          input: {
            recordName: 'acme-record',
            entryNames: ['sample-a'],
          },
          expected: {
            version: '1.0.0',
            installations: {
              '.claude/skills': {
                skillNames: ['sample-a'],
              },
            },
          },
        },
        {
          input: {
            recordName: 'sample-record',
            entryNames: ['sample-b'],
            key: 'agentNames',
            version: '3.2.1',
          },
          expected: {
            version: '3.2.1',
            installations: {
              '.claude/skills': {
                agentNames: ['sample-b'],
              },
            },
          },
        },
      ]

      test.each(cases)('recordName: $input.recordName', ({ input, expected }) => {
        const fixture = ResolveProjectFixture.create()

        fixture.writeEquipRecord(input)

        const text = fixture.readText({
          relativePath: `.hora/${input.recordName}.json`,
        })

        fixture.remove()

        expect(JSON.parse(text))
          .toEqual(expected)
      })
    })
  })
})

describe('ResolveProjectFixture', () => {
  describe('#installSampleProject()', () => {
    describe('should install the baseline project', () => {
      test('should install one pack of each kind and a backend and a frontend origin', () => {
        const fixture = ResolveProjectFixture.create()

        fixture.installSampleProject()

        const received = fs.readdirSync(fixture.buildPath({ relativePath: 'node_modules/@openreachtech' }))
          .toSorted()
        const equipNames = fs.readdirSync(fixture.buildPath({ relativePath: '.hora' }))
          .toSorted()

        fixture.remove()

        expect(received)
          .toEqual([
            'hora',
            'hora-skills-sample-api',
            'hora-skills-sample-core',
            'hora-skills-sample-protocols',
            'hora-skills-sample-web',
          ])
        expect(equipNames)
          .toEqual([
            'equip-core.json',
            'hora-skills-sample-api.json',
            'hora-skills-sample-core.json',
            'hora-skills-sample-protocols.json',
            'hora-skills-sample-web.json',
          ])
      })
    })
  })
})

describe('ResolveProjectFixture', () => {
  describe('#remove()', () => {
    describe('should remove the temporary directory with everything in it', () => {
      test('should leave nothing behind', () => {
        const fixture = ResolveProjectFixture.create()

        fixture.writeText({
          relativePath: 'docs/stack/README.md',
          text: '# acme\n',
        })

        fixture.remove()

        const received = fs.existsSync(fixture.rootPath)

        expect(received)
          .toBe(false)
      })
    })
  })
})
