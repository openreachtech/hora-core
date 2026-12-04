import fs from 'node:fs'

import StackResolveCommand from '../../../lib/equip/StackResolveCommand.js'
import StackResolvedFile from '../../../lib/equip/StackResolvedFile.js'

import ResolveProjectFixture from '../../tools/ResolveProjectFixture.js'

const resolvedRelativePath = '.hora/stack/resolved.json'

const runResolve = ({ fixture }) => StackResolveCommand.create({
  workingDirectoryPath: fixture.rootPath,
  resolvedFile: StackResolvedFile.create({
    workingDirectoryPath: fixture.rootPath,
  }),
  logger: {
    log: () => {},
    error: () => {},
  },
  horaCoreVersion: '0.19.0',
})
  .resolveStack()

const readResolved = ({ fixture }) => JSON.parse(fixture.readText({ relativePath: resolvedRelativePath }))

describe('StackResolveCommand', () => {
  describe('#resolveStack()', () => {
    describe('without hora.stack.json', () => {
      test('should write every installed origin with its pages and skills', () => {
        const fixture = ResolveProjectFixture.create()

        fixture.installSampleProject()
        fixture.writeText({
          relativePath: '.claude/skills/own-skill/SKILL.md',
          text: '# own-skill\n',
        })
        fixture.writeText({
          relativePath: '.claude/skills/sample-principles-any/SKILL.md',
          text: '# sample-principles-any\n',
        })

        const received = runResolve({ fixture })
        const resolved = readResolved({ fixture })

        fixture.remove()

        const apiPackagePath = 'node_modules/@openreachtech/hora-skills-sample-api/dist/stack'
        const webPackagePath = 'node_modules/@openreachtech/hora-skills-sample-web/dist/stack'

        expect(received)
          .toBe(0)
        expect(resolved)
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
              {
                name: '@openreachtech/hora',
                version: '0.19.0',
                kind: null,
              },
              {
                name: '@openreachtech/hora-skills-sample-api',
                version: '0.7.0',
                kind: 'origin',
              },
              {
                name: '@openreachtech/hora-skills-sample-core',
                version: '0.5.0',
                kind: 'principles',
              },
              {
                name: '@openreachtech/hora-skills-sample-protocols',
                version: '1.0.0',
                kind: 'protocol',
              },
              {
                name: '@openreachtech/hora-skills-sample-web',
                version: '0.10.0',
                kind: 'origin',
              },
            ],
            origins: [
              {
                name: 'acme-api',
                from: 'declaration',
                package: '@openreachtech/hora-skills-sample-api',
                role: 'backend',
                language: 'js-ts',
                serves: ['graphql@1', 'rest@1'],
                consumes: [],
                defaultProtocol: 'graphql@1',
                template: {
                  repository: 'acme/api-template',
                  tags: '>=1.0.0 <2.0.0',
                },
                pages: {
                  origin: `${apiPackagePath}/origins/acme-api.md`,
                  middleware: `${apiPackagePath}/middleware.md`,
                  artifacts: `${apiPackagePath}/artifacts.md`,
                },
              },
              {
                name: 'acme-web',
                from: 'declaration',
                package: '@openreachtech/hora-skills-sample-web',
                displayName: 'Sample Web',
                role: 'frontend',
                language: 'js-ts',
                serves: [],
                consumes: ['graphql@1', 'rest@1'],
                defaultProtocol: 'graphql@1',
                template: {
                  repository: 'acme/web-template',
                  tags: '>=1.0.0 <2.0.0',
                },
                pages: {
                  origin: null,
                  middleware: `${webPackagePath}/middleware.md`,
                  artifacts: null,
                },
              },
            ],
            skills: {
              anyRow: ['hora', 'own-skill', 'sample-principles-any'],
              byOrigin: {
                'acme-api': ['sample-api-resolvers', 'sample-graphql', 'sample-principles-js', 'sample-rest'],
                'acme-web': ['sample-graphql', 'sample-principles-js', 'sample-rest', 'sample-web-components'],
              },
            },
          })
      })
    })

    describe('with hora.stack.json', () => {
      test('should record the file as the source of the stack', () => {
        const fixture = ResolveProjectFixture.create()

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

        const received = runResolve({ fixture })
        const resolved = readResolved({ fixture })

        fixture.remove()

        expect(received)
          .toBe(0)
        expect(resolved.stack)
          .toEqual({
            source: 'hora.stack.json',
            topology: 'spa',
            layout: 'shared-repo',
            backend: 'acme-api',
            frontends: ['acme-web'],
            defaultProtocol: 'rest@1',
          })
      })
    })

    describe('with packages that need no equip record', () => {
      const cases = [
        {
          input: {
            directoryName: 'hora-sample-library',
            skillNames: [],
            binHash: {
              'hora-sample-library': 'lib/cli.js',
            },
          },
          expected: 0,
        },
        {
          input: {
            directoryName: 'hora-sample-data',
            skillNames: ['sample-data'],
            binHash: null,
          },
          expected: 0,
        },
      ]

      test.each(cases)('directoryName: $input.directoryName', ({ input, expected }) => {
        const fixture = ResolveProjectFixture.create()

        fixture.installSampleProject()
        fixture.installPackage({
          ...input,
          isEquipped: false,
        })

        const received = runResolve({ fixture })

        fixture.remove()

        expect(received)
          .toBe(expected)
      })
    })

    describe('with a package without a dist directory', () => {
      test('should list the package with a null kind and add no origin or skill', () => {
        const fixture = ResolveProjectFixture.create()

        fixture.installSampleProject()
        fixture.writeJson({
          relativePath: 'node_modules/@openreachtech/hora-sample-tools/package.json',
          hash: {
            name: '@openreachtech/hora-sample-tools',
            version: '0.2.0',
          },
        })
        fixture.writeJson({
          relativePath: 'node_modules/@openreachtech/hora-sample-tools/config/tools.json',
          hash: {},
        })

        const received = runResolve({ fixture })
        const resolved = readResolved({ fixture })

        fixture.remove()

        expect(received)
          .toBe(0)
        expect(resolved.packages)
          .toContainEqual({
            name: '@openreachtech/hora-sample-tools',
            version: '0.2.0',
            kind: null,
          })
        expect(resolved.origins.map(it => it.name))
          .toEqual(['acme-api', 'acme-web'])
        expect(resolved.skills)
          .toEqual({
            anyRow: ['hora', 'sample-principles-any'],
            byOrigin: {
              'acme-api': ['sample-api-resolvers', 'sample-graphql', 'sample-principles-js', 'sample-rest'],
              'acme-web': ['sample-graphql', 'sample-principles-js', 'sample-rest', 'sample-web-components'],
            },
          })
      })
    })

    describe('with docs/stack only', () => {
      test('should make an origin of each row of the catalog table', () => {
        const fixture = ResolveProjectFixture.create()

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

        runResolve({ fixture })

        const resolved = readResolved({ fixture })

        fixture.remove()

        expect(resolved)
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
        const fixture = ResolveProjectFixture.create()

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

        runResolve({ fixture })

        const [apiOrigin, webOrigin] = readResolved({ fixture }).origins

        fixture.remove()

        expect(webOrigin)
          .toEqual(expect.objectContaining({
            from: 'both',
            package: '@openreachtech/hora-skills-sample-web',
            role: 'frontend',
            template: {
              repository: 'acme/web-boilerplate',
              tags: '>=1.0.0 <2.0.0',
            },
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

    describe('with a package installed through a symbolic link', () => {
      test('should read the package behind the link', () => {
        const fixture = ResolveProjectFixture.create()
        const linkedPath = fixture.buildPath({ relativePath: 'node_modules/@openreachtech/hora-skills-sample-api' })
        const realPath = fixture.buildPath({ relativePath: 'real-sample-api' })

        fixture.installSampleProject()
        fs.renameSync(
          linkedPath,
          realPath
        )
        fs.symlinkSync(
          realPath,
          linkedPath
        )

        const received = runResolve({ fixture })
        const resolved = readResolved({ fixture })

        fixture.remove()

        expect(received)
          .toBe(0)
        expect(resolved.stack.backend)
          .toBe('acme-api')
      })
    })

    describe('when the content has not changed', () => {
      test('should leave the file untouched', () => {
        const fixture = ResolveProjectFixture.create()

        fixture.installSampleProject()
        runResolve({ fixture })

        const resolvedFilePath = fixture.buildPath({ relativePath: resolvedRelativePath })
        const modifiedTime = fs.statSync(resolvedFilePath).mtimeMs
        const renameSpy = jest.spyOn(fs, 'renameSync')

        const received = runResolve({ fixture })
        const nextModifiedTime = fs.statSync(resolvedFilePath).mtimeMs

        fixture.remove()

        expect(received)
          .toBe(0)
        expect(renameSpy)
          .not
          .toHaveBeenCalled()
        expect(nextModifiedTime)
          .toBe(modifiedTime)
      })
    })
  })
})
