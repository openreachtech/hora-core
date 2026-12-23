import OriginResolver from '../../../lib/equip/OriginResolver.js'

import ResolveProjectFixture from '../../tools/ResolveProjectFixture.js'

const missingPath = '/tmp/acme-missing-project'

const buildStubPackage = ({
  name,
  kind = 'origin',
  hash = {},
  defaultProtocol = null,
}) => ({
  name,
  kind,
  declaration: {
    hash,
    decideDefaultProtocol: () => defaultProtocol,
  },
  buildPagePath: ({ pagePath }) => `node_modules/${name}/dist/stack/${pagePath}`,
})

const buildResolver = ({
  installedPackages = [],
  catalogRows = [],
  workingDirectoryPath = missingPath,
} = {}) => OriginResolver.create({
  workingDirectoryPath,
  installedPackages,
  catalogRows,
})

describe('OriginResolver', () => {
  describe('#buildRowOrigin()', () => {
    const emptyPages = {
      origin: null,
      middleware: null,
      artifacts: null,
    }

    describe('should leave empty what a row cannot tell', () => {
      test('should build the whole shape from the row', () => {
        const resolver = buildResolver()

        const received = resolver.buildRowOrigin({
          row: {
            name: 'acme-batch',
            cells: {
              Origin: 'acme-batch',
              Role: 'backend',
            },
          },
          pages: emptyPages,
        })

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
            catalogRow: {
              Origin: 'acme-batch',
              Role: 'backend',
            },
            pages: emptyPages,
          })
      })
    })

    describe('should infer the role from the Role cell only when it names one', () => {
      const cases = [
        {
          input: {
            cells: {
              Role: 'frontend',
            },
          },
          expected: 'frontend',
        },
        {
          input: {
            cells: {
              Role: 'a backend and a frontend',
            },
          },
          expected: null,
        },
        {
          input: {
            cells: {},
          },
          expected: null,
        },
      ]

      test.each(cases)('cells: $input.cells', ({ input, expected }) => {
        const resolver = buildResolver()

        const received = resolver.buildRowOrigin({
          row: {
            name: 'acme-batch',
            cells: input.cells,
          },
          pages: emptyPages,
        })

        expect(received)
          .toHaveProperty('role', expected)
      })
    })
  })
})

describe('OriginResolver', () => {
  describe('#buildDeclaredOrigin()', () => {
    const emptyPages = {
      origin: null,
      middleware: null,
      artifacts: null,
    }
    const template = {
      repository: 'acme/web-template',
      tags: '>=1.0.0 <2.0.0',
    }
    const webPackage = buildStubPackage({
      name: 'acme-web-package',
      hash: {
        name: 'acme-web',
        role: 'frontend',
        language: 'js-ts',
        template,
      },
    })

    describe('should build the origin from the declaration alone without a row', () => {
      test('should keep the optional keys the declaration holds', () => {
        const apiPackage = buildStubPackage({
          name: 'acme-api-package',
          hash: {
            name: 'acme-api',
            displayName: 'Acme API',
            role: 'backend',
            language: 'js-ts',
            serves: ['rest@1'],
            consumes: [],
            template,
            requires: ['acme-web'],
          },
          defaultProtocol: 'rest@1',
        })
        const resolver = buildResolver()

        const received = resolver.buildDeclaredOrigin({
          installedPackage: apiPackage,
          row: null,
          pages: emptyPages,
        })

        expect(received)
          .toEqual({
            name: 'acme-api',
            from: 'declaration',
            package: 'acme-api-package',
            displayName: 'Acme API',
            role: 'backend',
            language: 'js-ts',
            serves: ['rest@1'],
            consumes: [],
            defaultProtocol: 'rest@1',
            template,
            requires: ['acme-web'],
            pages: emptyPages,
          })
      })

      test('should default serves and consumes to empty lists', () => {
        const resolver = buildResolver()

        const received = resolver.buildDeclaredOrigin({
          installedPackage: webPackage,
          row: null,
          pages: emptyPages,
        })

        expect(received)
          .toStrictEqual({
            name: 'acme-web',
            from: 'declaration',
            package: 'acme-web-package',
            role: 'frontend',
            language: 'js-ts',
            serves: [],
            consumes: [],
            defaultProtocol: null,
            template,
            pages: emptyPages,
          })
      })
    })

    describe('should let the cells of a row win', () => {
      const cases = [
        {
          input: {
            cells: {
              Role: 'backend',
            },
          },
          expected: {
            from: 'both',
            role: 'backend',
            template,
          },
        },
        {
          input: {
            cells: {
              Role: 'a backend and a frontend',
            },
          },
          expected: {
            from: 'both',
            role: 'frontend',
            template,
          },
        },
        {
          input: {
            cells: {
              Boilerplate: 'none',
            },
          },
          expected: {
            from: 'both',
            role: 'frontend',
            template: null,
          },
        },
        {
          input: {
            cells: {
              Boilerplate: 'other/web-boilerplate',
            },
          },
          expected: {
            from: 'both',
            role: 'frontend',
            template: {
              repository: 'other/web-boilerplate',
              tags: '>=1.0.0 <2.0.0',
            },
          },
        },
      ]

      test.each(cases)('cells: $input.cells', ({ input, expected }) => {
        const resolver = buildResolver()

        const received = resolver.buildDeclaredOrigin({
          installedPackage: webPackage,
          row: {
            name: 'acme-web',
            cells: input.cells,
          },
          pages: emptyPages,
        })

        expect(received)
          .toMatchObject(expected)
        expect(received)
          .toHaveProperty('catalogRow', input.cells)
      })
    })
  })
})

describe('OriginResolver', () => {
  describe('#buildCatalogRowPart()', () => {
    describe('should hold the cells of the row, or nothing without a row', () => {
      const cases = [
        {
          input: {
            row: null,
          },
          expected: {},
        },
        {
          input: {
            row: {
              name: 'acme-web',
              cells: {
                Origin: 'acme-web',
              },
            },
          },
          expected: {
            catalogRow: {
              Origin: 'acme-web',
            },
          },
        },
      ]

      test.each(cases)('row: $input.row', ({ input, expected }) => {
        const resolver = buildResolver()

        const received = resolver.buildCatalogRowPart(input)

        expect(received)
          .toEqual(expected)
      })
    })
  })
})

describe('OriginResolver', () => {
  describe('#overrideTemplate()', () => {
    const template = {
      repository: 'acme/web-template',
      tags: '>=1.0.0 <2.0.0',
    }

    describe('should replace the repository of the template only', () => {
      const cases = [
        {
          input: {
            template,
            repository: 'other/web-boilerplate',
          },
          expected: {
            repository: 'other/web-boilerplate',
            tags: '>=1.0.0 <2.0.0',
          },
        },
        {
          input: {
            template,
            repository: 'none-such/web-boilerplate',
          },
          expected: {
            repository: 'none-such/web-boilerplate',
            tags: '>=1.0.0 <2.0.0',
          },
        },
        {
          input: {
            template: null,
            repository: 'other/web-boilerplate',
          },
          expected: null,
        },
      ]

      test.each(cases)('repository: $input.repository, template: $input.template', ({ input, expected }) => {
        const resolver = buildResolver()

        const received = resolver.overrideTemplate(input)

        expect(received)
          .toEqual(expected)
      })
    })

    describe('should remove the template when the row says none', () => {
      const cases = [
        {
          input: {
            template,
            repository: 'none',
          },
          expected: null,
        },
        {
          input: {
            template,
            repository: 'None. Adopted only',
          },
          expected: null,
        },
      ]

      test.each(cases)('repository: $input.repository', ({ input, expected }) => {
        const resolver = buildResolver()

        const received = resolver.overrideTemplate(input)

        expect(received)
          .toEqual(expected)
      })
    })

    describe('should keep the template when the row names no repository', () => {
      const cases = [
        {
          input: {
            template,
            repository: '-',
          },
          expected: template,
        },
        {
          input: {
            template,
            repository: 'nonexistent-thing',
          },
          expected: template,
        },
        {
          input: {
            template,
            repository: '',
          },
          expected: template,
        },
        {
          input: {
            template: null,
            repository: '-',
          },
          expected: null,
        },
      ]

      test.each(cases)('repository: $input.repository, template: $input.template', ({ input, expected }) => {
        const resolver = buildResolver()

        const received = resolver.overrideTemplate(input)

        expect(received)
          .toEqual(expected)
      })
    })
  })
})

describe('OriginResolver', () => {
  describe('#buildPages()', () => {
    const webPackage = buildStubPackage({
      name: 'acme-web-package',
    })

    describe('should resolve the page of the origin, the middleware and the artifacts', () => {
      const cases = [
        {
          input: {
            installedPackage: null,
            fileNames: [],
          },
          expected: {
            origin: null,
            middleware: null,
            artifacts: null,
          },
        },
        {
          input: {
            installedPackage: webPackage,
            fileNames: [],
          },
          expected: {
            origin: 'node_modules/acme-web-package/dist/stack/origins/acme-web.md',
            middleware: 'node_modules/acme-web-package/dist/stack/middleware.md',
            artifacts: 'node_modules/acme-web-package/dist/stack/artifacts.md',
          },
        },
        {
          input: {
            installedPackage: webPackage,
            fileNames: ['artifacts.md'],
          },
          expected: {
            origin: 'node_modules/acme-web-package/dist/stack/origins/acme-web.md',
            middleware: 'node_modules/acme-web-package/dist/stack/middleware.md',
            artifacts: 'docs/stack/artifacts.md',
          },
        },
      ]

      test.each(cases)('fileNames: $input.fileNames', ({ input, expected }) => {
        const fixture = ResolveProjectFixture.create()

        input.fileNames.forEach(it => {
          fixture.writeText({
            relativePath: `docs/stack/${it}`,
            text: '# page\n',
          })
        })

        const resolver = buildResolver({
          workingDirectoryPath: fixture.rootPath,
        })

        const received = resolver.buildPages({
          name: 'acme-web',
          installedPackage: input.installedPackage,
        })

        fixture.remove()

        expect(received)
          .toEqual(expected)
      })
    })
  })
})

describe('OriginResolver', () => {
  describe('#resolvePage()', () => {
    const webPackage = buildStubPackage({
      name: 'acme-web-package',
    })

    describe('should let a file of docs/stack win over the page of the package', () => {
      const cases = [
        {
          input: {
            installedPackage: webPackage,
            fileNames: [],
          },
          expected: 'node_modules/acme-web-package/dist/stack/middleware.md',
        },
        {
          input: {
            installedPackage: webPackage,
            fileNames: ['middleware.md'],
          },
          expected: 'docs/stack/middleware.md',
        },
        {
          input: {
            installedPackage: null,
            fileNames: ['middleware.md'],
          },
          expected: 'docs/stack/middleware.md',
        },
        {
          input: {
            installedPackage: null,
            fileNames: [],
          },
          expected: null,
        },
      ]

      test.each(cases)('installedPackage: $input.installedPackage.name, fileNames: $input.fileNames', ({ input, expected }) => {
        const fixture = ResolveProjectFixture.create()

        input.fileNames.forEach(it => {
          fixture.writeText({
            relativePath: `docs/stack/${it}`,
            text: '# page\n',
          })
        })

        const resolver = buildResolver({
          workingDirectoryPath: fixture.rootPath,
        })

        const received = resolver.resolvePage({
          pagePath: 'middleware.md',
          installedPackage: input.installedPackage,
        })

        fixture.remove()

        expect(received)
          .toBe(expected)
      })
    })

    describe('should stop on a directory at the path of a page', () => {
      test('should name the path and say a file is expected', () => {
        const fixture = ResolveProjectFixture.create()

        fixture.writeText({
          relativePath: 'docs/stack/middleware.md/note.md',
          text: '# note\n',
        })

        const resolver = buildResolver({
          workingDirectoryPath: fixture.rootPath,
        })
        const receivedResolve = () => resolver.resolvePage({
          pagePath: 'middleware.md',
          installedPackage: webPackage,
        })

        expect(receivedResolve)
          .toThrow('docs/stack/middleware.md is a directory, and a file is expected there')

        fixture.remove()
      })
    })
  })
})
