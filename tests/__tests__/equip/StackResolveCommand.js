import fs from 'node:fs'

import StackResolveCommand from '../../../lib/equip/StackResolveCommand.js'
import StackResolvedFile from '../../../lib/equip/StackResolvedFile.js'

import ResolveProjectFixture from '../../tools/ResolveProjectFixture.js'

describe('StackResolveCommand', () => {
  describe('#resolveStack()', () => {
    const fixture = ResolveProjectFixture.create()
    const resolvedRelativePath = '.hora/stack/resolved.json'

    const runResolve = () => StackResolveCommand.create({
      workingDirectoryPath: fixture.rootPath,
      resolvedFile: StackResolvedFile.create({
        workingDirectoryPath: fixture.rootPath,
      }),
      logger: {
        log: jest.fn(),
        error: jest.fn(),
      },
      horaCoreVersion: '0.19.0',
    })
      .resolveStack()

    const readResolved = () => JSON.parse(
      fixture.readText({ relativePath: resolvedRelativePath })
    )

    beforeEach(() => {
      fs.rmSync(fixture.rootPath, { recursive: true, force: true })
      fs.mkdirSync(fixture.rootPath, { recursive: true })
    })

    afterEach(() => {
      jest.restoreAllMocks()
    })

    afterAll(() => {
      fixture.remove()
    })

    describe('without hora.stack.json', () => {
      test('should write every installed origin with its pages and skills', () => {
        fixture.installSampleProject()
        fixture.writeText({
          relativePath: '.claude/skills/own-skill/SKILL.md',
          text: '# own-skill\n',
        })
        fixture.writeText({
          relativePath: '.claude/skills/hoc-naming/SKILL.md',
          text: '# hoc-naming\n',
        })

        const received = runResolve()

        const sampleApi = '@openreachtech/hora-skills-sample-api'
        const sampleWeb = '@openreachtech/hora-skills-sample-web'

        expect(received)
          .toBe(0)
        expect(readResolved())
          .toEqual({
            schemaVersion: 1,
            horaCore: '0.19.0',
            stack: {
              source: 'installed-origins',
              topology: 'spa',
              layout: 'multi-repo',
              backend: 'acme-api',
              frontends: ['acme-web'],
              defaultProtocol: 'graphql@1',
            },
            packages: [
              { name: '@openreachtech/hora', version: '0.19.0', kind: null },
              { name: sampleApi, version: '0.7.0', kind: 'origin' },
              { name: '@openreachtech/hora-skills-sample-core', version: '0.5.0', kind: 'principles' },
              { name: '@openreachtech/hora-skills-sample-protocols', version: '1.0.0', kind: 'protocol' },
              { name: sampleWeb, version: '0.10.0', kind: 'origin' },
            ],
            origins: [
              {
                name: 'acme-api',
                from: 'declaration',
                package: sampleApi,
                role: 'backend',
                language: 'js-ts',
                serves: ['graphql@1', 'rest@1'],
                consumes: [],
                defaultProtocol: 'graphql@1',
                template: { repository: 'acme/api-template', tags: '>=1.0.0 <2.0.0' },
                pages: {
                  origin: `node_modules/${sampleApi}/dist/stack/origins/acme-api.md`,
                  middleware: `node_modules/${sampleApi}/dist/stack/middleware.md`,
                  artifacts: `node_modules/${sampleApi}/dist/stack/artifacts.md`,
                },
              },
              {
                name: 'acme-web',
                from: 'declaration',
                package: sampleWeb,
                displayName: 'Sample Web',
                role: 'frontend',
                language: 'js-ts',
                serves: [],
                consumes: ['graphql@1', 'rest@1'],
                defaultProtocol: 'graphql@1',
                template: { repository: 'acme/web-template', tags: '>=1.0.0 <2.0.0' },
                pages: {
                  origin: null,
                  middleware: `node_modules/${sampleWeb}/dist/stack/middleware.md`,
                  artifacts: null,
                },
              },
            ],
            skills: {
              anyRow: ['hoc-naming', 'hora', 'own-skill'],
              byOrigin: {
                'acme-api': ['hoc-jest', 'sample-api-resolvers', 'sample-graphql', 'sample-rest'],
                'acme-web': ['hoc-jest', 'sample-graphql', 'sample-rest', 'sample-web-components'],
              },
            },
          })
      })

      test('should stop on two backend origins and leave the previous file', () => {
        fixture.installSampleProject()
        fixture.installPackage({
          directoryName: 'hora-skills-sample-other',
          declarationHash: {
            schemaVersion: 1,
            kind: 'origin',
            horaKit: '>=0.1.0 <1.0.0',
            name: 'acme-other',
            role: 'backend',
            language: 'python',
            template: null,
          },
        })
        fixture.writeText({ relativePath: resolvedRelativePath, text: 'previous\n' })

        expect(() => runResolve())
          .toThrow('acme-api, acme-other')
        expect(fixture.readText({ relativePath: resolvedRelativePath }))
          .toBe('previous\n')
      })
    })

    describe('with hora.stack.json', () => {
      test('should record the file as read', () => {
        fixture.installSampleProject()
        fixture.writeJson({
          relativePath: 'hora.stack.json',
          hash: {
            schemaVersion: 1,
            topology: 'spa',
            backend: 'acme-api',
            frontends: ['acme-web'],
            defaultProtocol: 'rest@1',
            layout: 'shared-repo',
          },
        })

        runResolve()

        expect(readResolved().stack)
          .toEqual({
            source: 'hora.stack.json',
            topology: 'spa',
            layout: 'shared-repo',
            backend: 'acme-api',
            frontends: ['acme-web'],
            defaultProtocol: 'rest@1',
          })
      })

      test('should stop on a file that is not JSON and keep the previous file', () => {
        fixture.installSampleProject()
        fixture.writeText({ relativePath: 'hora.stack.json', text: 'not json' })
        fixture.writeText({ relativePath: resolvedRelativePath, text: 'previous\n' })

        expect(() => runResolve())
          .toThrow('hora.stack.json is not valid JSON')
        expect(fixture.readText({ relativePath: resolvedRelativePath }))
          .toBe('previous\n')
      })

      const cases = [
        {
          input: {
            hash: { schemaVersion: 1, topology: 'spa', backend: 'acme-api', frontends: ['acme-web'], defaultProtocol: 'graphql@1', layout: 'tree' },
          },
          expected: 'layout',
        },
        {
          input: {
            hash: { schemaVersion: 1, topology: 'spa', backend: 'acme-api', frontends: [], defaultProtocol: 'graphql@1', layout: 'multi-repo' },
          },
          expected: 'frontends',
        },
        {
          input: {
            hash: { schemaVersion: 1, topology: 'spa', backend: 'acme-api', frontends: ['acme-web'], defaultProtocol: 'graphql@1', layout: 'multi-repo', extra: true },
          },
          expected: 'extra',
        },
        {
          input: {
            hash: { schemaVersion: 1, topology: 'spa', backend: 'acme-api', frontends: ['acme-missing'], defaultProtocol: 'graphql@1', layout: 'multi-repo' },
          },
          expected: 'acme-missing is not an installed origin',
        },
        {
          input: {
            hash: { schemaVersion: 1, topology: 'spa', backend: 'acme-api', frontends: ['acme-web'], defaultProtocol: 'json-rpc@1', layout: 'multi-repo' },
          },
          expected: 'json-rpc@1',
        },
        {
          input: {
            hash: { schemaVersion: 1, topology: 'spa', backend: 'acme-web', frontends: ['acme-api'], defaultProtocol: 'graphql@1', layout: 'multi-repo' },
          },
          expected: 'acme-web',
        },
      ]

      test.each(cases)('should stop and keep the previous file: $expected', ({ input, expected }) => {
        fixture.installSampleProject()
        fixture.writeText({
          relativePath: 'hora.stack.json',
          text: JSON.stringify(input.hash),
        })
        fixture.writeText({ relativePath: resolvedRelativePath, text: 'previous\n' })

        expect(() => runResolve())
          .toThrow(expected)
        expect(fixture.readText({ relativePath: resolvedRelativePath }))
          .toBe('previous\n')
      })
    })

    describe('with a declaration that does not fit', () => {
      const cases = [
        {
          input: {
            horaKit: '>=1.0.0 <2.0.0',
          },
          expected: '@openreachtech/hora-skills-sample-core requires hora-core >=1.0.0 <2.0.0',
        },
        {
          input: {
            horaKit: '^0.1.0',
          },
          expected: '@openreachtech/hora-skills-sample-core has a horaKit range that cannot be read: ^0.1.0',
        },
      ]

      test.each(cases)('horaKit: $input.horaKit', ({ input, expected }) => {
        fixture.installSampleProject()
        fixture.installPackage({
          directoryName: 'hora-skills-sample-core',
          declarationHash: {
            schemaVersion: 1,
            kind: 'principles',
            horaKit: input.horaKit,
            skillLanguages: {},
          },
          skillNames: ['hoc-jest', 'hoc-naming'],
        })
        fixture.writeText({ relativePath: resolvedRelativePath, text: 'previous\n' })

        expect(() => runResolve())
          .toThrow(expected)
        expect(fixture.readText({ relativePath: resolvedRelativePath }))
          .toBe('previous\n')
      })
    })

    describe('with a package that is installed but not equipped', () => {
      test('should name the install command and keep the previous file', () => {
        fixture.installSampleProject()
        fixture.installPackage({
          directoryName: 'hora-skills-sample-extra',
          skillNames: ['sample-extra'],
          isEquipped: false,
        })
        fixture.writeText({ relativePath: resolvedRelativePath, text: 'previous\n' })

        expect(() => runResolve())
          .toThrow('@openreachtech/hora-skills-sample-extra is installed but not equipped. Add `hora-skills-sample-extra install`')
        expect(fixture.readText({ relativePath: resolvedRelativePath }))
          .toBe('previous\n')
      })

      test('should not ask for a package without skills or without a bin', () => {
        fixture.installSampleProject()
        fixture.installPackage({
          directoryName: 'hora-sample-library',
          skillNames: [],
          isEquipped: false,
        })
        fixture.installPackage({
          directoryName: 'hora-sample-data',
          skillNames: ['sample-data'],
          binHash: null,
          isEquipped: false,
        })

        expect(runResolve())
          .toBe(0)
      })
    })

    describe('with docs/stack only', () => {
      test('should make an origin of each row of the catalog table', () => {
        fixture.writeText({
          relativePath: 'docs/stack/README.md',
          text: [
            '# Handbook',
            '',
            '| Origin | Boilerplate | Role | How many |',
            '|---|---|---|---|',
            '| `acme-api` | none. **Adopted only** | backend: the API | **exactly one** |',
            '',
          ].join('\n'),
        })
        fixture.writeText({
          relativePath: 'docs/stack/origins/acme-api.md',
          text: '# acme-api\n',
        })
        fixture.writeText({
          relativePath: '.claude/skills/own-skill/SKILL.md',
          text: '# own-skill\n',
        })

        runResolve()

        expect(readResolved())
          .toEqual({
            schemaVersion: 1,
            horaCore: '0.19.0',
            stack: {
              source: 'installed-origins',
              topology: 'spa',
              layout: 'multi-repo',
              backend: 'acme-api',
              frontends: [],
              defaultProtocol: null,
            },
            packages: [],
            origins: [
              {
                name: 'acme-api',
                from: 'docs/stack',
                package: null,
                role: 'backend',
                language: null,
                serves: [],
                consumes: [],
                defaultProtocol: null,
                template: null,
                catalogRow: {
                  Origin: 'acme-api',
                  Boilerplate: 'none. Adopted only',
                  Role: 'backend: the API',
                  'How many': 'exactly one',
                },
                pages: {
                  origin: 'docs/stack/origins/acme-api.md',
                  middleware: null,
                  artifacts: null,
                },
              },
            ],
            skills: {
              anyRow: ['own-skill'],
              byOrigin: {
                'acme-api': [],
              },
            },
          })
      })
    })

    describe('with a row and a page of docs/stack', () => {
      test('should let the row win cell by cell and the page win file by file', () => {
        fixture.installSampleProject()
        fixture.writeText({
          relativePath: 'docs/stack/README.md',
          text: [
            '| Origin | Boilerplate | Role |',
            '|---|---|---|',
            '| `acme-web` | `acme/web-boilerplate` | a web frontend |',
            '',
          ].join('\n'),
        })
        fixture.writeText({
          relativePath: 'docs/stack/middleware.md',
          text: '# middleware\n',
        })

        runResolve()

        const [apiOrigin, webOrigin] = readResolved().origins

        expect(webOrigin)
          .toEqual(expect.objectContaining({
            from: 'both',
            package: '@openreachtech/hora-skills-sample-web',
            role: 'frontend',
            template: { repository: 'acme/web-boilerplate', tags: '>=1.0.0 <2.0.0' },
            catalogRow: {
              Origin: 'acme-web',
              Boilerplate: 'acme/web-boilerplate',
              Role: 'a web frontend',
            },
          }))
        expect(webOrigin.pages.middleware)
          .toBe('docs/stack/middleware.md')
        expect(apiOrigin.pages.middleware)
          .toBe('docs/stack/middleware.md')
        expect(apiOrigin.pages.artifacts)
          .toBe('node_modules/@openreachtech/hora-skills-sample-api/dist/stack/artifacts.md')
      })
    })

    describe('when the content has not changed', () => {
      test('should leave the file untouched', () => {
        fixture.installSampleProject()
        runResolve()
        const resolvedFilePath = fixture.buildPath({ relativePath: resolvedRelativePath })
        const modifiedTime = fs.statSync(resolvedFilePath).mtimeMs
        const renameSpy = jest.spyOn(fs, 'renameSync')

        const received = runResolve()

        expect(received)
          .toBe(0)
        expect(renameSpy)
          .not
          .toHaveBeenCalled()
        expect(fs.statSync(resolvedFilePath).mtimeMs)
          .toBe(modifiedTime)
      })
    })

    describe('when the rename fails', () => {
      test('should remove the temporary file and keep the previous file', () => {
        fixture.installSampleProject()
        fixture.writeText({ relativePath: resolvedRelativePath, text: 'previous\n' })
        jest.spyOn(fs, 'renameSync')
          .mockImplementation(() => {
            throw new Error('disk full')
          })

        expect(() => runResolve())
          .toThrow('disk full')
        expect(fixture.readText({ relativePath: resolvedRelativePath }))
          .toBe('previous\n')
        expect(fs.readdirSync(fixture.buildPath({ relativePath: '.hora/stack' })))
          .toEqual(['resolved.json'])
      })
    })
  })
})
