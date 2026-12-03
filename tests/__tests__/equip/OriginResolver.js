import fs from 'node:fs'

import InstalledPackage from '../../../lib/equip/InstalledPackage.js'
import OriginResolver from '../../../lib/equip/OriginResolver.js'

import ResolveProjectFixture from '../../tools/ResolveProjectFixture.js'

describe('OriginResolver', () => {
  const fixture = ResolveProjectFixture.create()
  const buildOrigins = ({ catalogRows = [] } = {}) => OriginResolver.create({
    workingDirectoryPath: fixture.rootPath,
    installedPackages: InstalledPackage.collectAll({ workingDirectoryPath: fixture.rootPath }),
    catalogRows,
  })

  beforeEach(() => {
    fs.rmSync(fixture.rootPath, { recursive: true, force: true })
    fs.mkdirSync(fixture.rootPath, { recursive: true })
    fixture.installSampleProject()
  })

  afterAll(() => {
    fixture.remove()
  })

  describe('#collectProblems()', () => {
    test('should be empty when each origin has one package', () => {
      const received = buildOrigins()
        .collectProblems()

      expect(received)
        .toEqual([])
    })

    test('should name the packages that declare one origin', () => {
      fixture.installPackage({
        directoryName: 'hora-skills-sample-twin',
        declarationHash: {
          schemaVersion: 1,
          kind: 'origin',
          horaKit: '>=0.1.0 <1.0.0',
          name: 'acme-api',
          role: 'backend',
          language: 'js-ts',
          template: null,
        },
      })

      const received = buildOrigins()
        .collectProblems()

      expect(received)
        .toEqual([
          'acme-api is declared by more than one package (@openreachtech/hora-skills-sample-api, @openreachtech/hora-skills-sample-twin)',
        ])
    })
  })

  describe('#buildOrigins()', () => {
    test('should sort the origins by name and mark them as declared', () => {
      const received = buildOrigins()
        .buildOrigins()
        .map(it => ({ name: it.name, from: it.from }))

      expect(received)
        .toEqual([
          { name: 'acme-api', from: 'declaration' },
          { name: 'acme-web', from: 'declaration' },
        ])
    })

    const cases = [
      {
        input: { Role: 'a backend and a frontend' },
        expected: { role: 'frontend' },
      },
      {
        input: { Role: 'both backend and frontend' },
        expected: { role: 'frontend' },
      },
      {
        input: { Role: 'backend' },
        expected: { role: 'backend' },
      },
    ]

    test.each(cases)('should let a row Role cell of $input.Role override the role only when it names one', ({ input, expected }) => {
      const received = buildOrigins({
        catalogRows: [{ name: 'acme-web', cells: { Origin: 'acme-web', ...input } }],
      })
        .buildOrigins()
        .find(it => it.name === 'acme-web')

      expect(received)
        .toEqual(expect.objectContaining({ from: 'both', ...expected }))
    })

    test('should keep the tags when a row names another boilerplate', () => {
      const received = buildOrigins({
        catalogRows: [{ name: 'acme-web', cells: { Origin: 'acme-web', Boilerplate: 'other/web-boilerplate' } }],
      })
        .buildOrigins()
        .find(it => it.name === 'acme-web')

      expect(received.template)
        .toEqual({ repository: 'other/web-boilerplate', tags: '>=1.0.0 <2.0.0' })
    })

    const noTemplateCases = [
      { input: { Boilerplate: 'none' }, expected: null },
      { input: { Boilerplate: 'None. Adopted only' }, expected: null },
      { input: { Boilerplate: '-' }, expected: { repository: 'acme/web-template', tags: '>=1.0.0 <2.0.0' } },
      { input: { Boilerplate: 'nonexistent-thing' }, expected: { repository: 'acme/web-template', tags: '>=1.0.0 <2.0.0' } },
    ]

    test.each(noTemplateCases)('should read a boilerplate cell of $input.Boilerplate as a template of $expected', ({ input, expected }) => {
      const received = buildOrigins({
        catalogRows: [{ name: 'acme-web', cells: { Origin: 'acme-web', ...input } }],
      })
        .buildOrigins()
        .find(it => it.name === 'acme-web')

      expect(received.template)
        .toEqual(expected)
    })

    test('should make an origin of a row without a declaration', () => {
      const received = buildOrigins({
        catalogRows: [{ name: 'acme-batch', cells: { Origin: 'acme-batch', Role: 'backend' } }],
      })
        .buildOrigins()
        .find(it => it.name === 'acme-batch')

      expect(received)
        .toEqual({
          name: 'acme-batch',
          from: 'docs/stack',
          package: null,
          role: 'backend',
          language: null,
          serves: [],
          consumes: [],
          defaultProtocol: null,
          template: null,
          catalogRow: { Origin: 'acme-batch', Role: 'backend' },
          pages: { origin: null, middleware: null, artifacts: null },
        })
    })

    test('should prefer a page of docs/stack over the package page', () => {
      fixture.writeText({ relativePath: 'docs/stack/origins/acme-api.md', text: '# acme-api\n' })

      const received = buildOrigins()
        .buildOrigins()
        .find(it => it.name === 'acme-api')

      expect(received.pages)
        .toEqual({
          origin: 'docs/stack/origins/acme-api.md',
          middleware: 'node_modules/@openreachtech/hora-skills-sample-api/dist/stack/middleware.md',
          artifacts: 'node_modules/@openreachtech/hora-skills-sample-api/dist/stack/artifacts.md',
        })
    })
  })
})
