import fs from 'node:fs'
import path from 'node:path'

import CatalogTable from '../../../lib/equip/CatalogTable.js'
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
  describe('constructor', () => {
    describe('should keep property', () => {
      const args = {
        workingDirectoryPath: '/tmp/acme',
        installedPackages: [],
        catalogRows: [],
      }

      describe('#workingDirectoryPath', () => {
        const cases = [
          {
            input: {
              workingDirectoryPath: '/tmp/acme',
            },
            expected: '/tmp/acme',
          },
          {
            input: {
              workingDirectoryPath: '/tmp/sample-app',
            },
            expected: '/tmp/sample-app',
          },
        ]

        test.each(cases)('workingDirectoryPath: $input.workingDirectoryPath', ({ input, expected }) => {
          const resolver = new OriginResolver({
            ...args,
            workingDirectoryPath: input.workingDirectoryPath,
          })

          expect(resolver)
            .toHaveProperty('workingDirectoryPath', expected)
        })
      })

      describe('#installedPackages', () => {
        const alphaPackages = [
          {
            name: 'acme-package',
          },
        ]

        const cases = [
          {
            input: {
              installedPackages: alphaPackages,
            },
            expected: alphaPackages,
          },
          {
            input: {
              installedPackages: [],
            },
            expected: [],
          },
        ]

        test.each(cases)('installedPackages: $input.installedPackages', ({ input, expected }) => {
          const resolver = new OriginResolver({
            ...args,
            installedPackages: input.installedPackages,
          })

          expect(resolver)
            .toHaveProperty('installedPackages', expected)
        })
      })

      describe('#catalogRows', () => {
        const alphaRows = [
          {
            name: 'acme-api',
            cells: {},
          },
        ]

        const cases = [
          {
            input: {
              catalogRows: alphaRows,
            },
            expected: alphaRows,
          },
          {
            input: {
              catalogRows: [],
            },
            expected: [],
          },
        ]

        test.each(cases)('catalogRows: $input.catalogRows', ({ input, expected }) => {
          const resolver = new OriginResolver({
            ...args,
            catalogRows: input.catalogRows,
          })

          expect(resolver)
            .toHaveProperty('catalogRows', expected)
        })
      })
    })
  })
})

describe('OriginResolver', () => {
  describe('.create()', () => {
    describe('should be an instance of own class', () => {
      const cases = [
        {
          input: {
            workingDirectoryPath: '/tmp/acme',
            installedPackages: [],
            catalogRows: [],
          },
        },
        {
          input: {
            workingDirectoryPath: '/tmp/sample-app',
            installedPackages: [],
            catalogRows: [
              {
                name: 'acme-api',
                cells: {},
              },
            ],
          },
        },
      ]

      test.each(cases)('workingDirectoryPath: $input.workingDirectoryPath', ({ input }) => {
        const received = OriginResolver.create(input)

        expect(received)
          .toBeInstanceOf(OriginResolver)
      })
    })

    describe('should call constructor', () => {
      const cases = [
        {
          tally: {
            workingDirectoryPath: '/tmp/acme',
            installedPackages: [],
            catalogRows: [],
          },
        },
        {
          tally: {
            workingDirectoryPath: '/tmp/sample-app',
            installedPackages: [],
            catalogRows: [
              {
                name: 'acme-api',
                cells: {},
              },
            ],
          },
        },
      ]

      test.each(cases)('workingDirectoryPath: $tally.workingDirectoryPath', ({ tally }) => {
        const SpyClass = constructorSpy.spyOn(OriginResolver)

        SpyClass.create(tally)

        expect(SpyClass.__spy__)
          .toHaveBeenCalledWith(tally)
      })
    })
  })
})

describe('OriginResolver', () => {
  describe('.get:CatalogTableCtor', () => {
    describe('when called as is', () => {
      test('should be fixed value', () => {
        const received = OriginResolver.CatalogTableCtor

        expect(received)
          .toBe(CatalogTable) // same reference
      })
    })
  })
})

describe('OriginResolver', () => {
  describe('.get:fs', () => {
    describe('when called as is', () => {
      test('should be fixed value', () => {
        const received = OriginResolver.fs

        expect(received)
          .toBe(fs) // same reference
      })
    })
  })
})

describe('OriginResolver', () => {
  describe('.get:path', () => {
    describe('when called as is', () => {
      test('should be fixed value', () => {
        const received = OriginResolver.path

        expect(received)
          .toBe(path) // same reference
      })
    })
  })
})

describe('OriginResolver', () => {
  describe('.pickPresent()', () => {
    describe('should pick the keys the hash holds', () => {
      const cases = [
        {
          input: {
            hash: {
              displayName: 'Acme API',
              role: 'backend',
            },
            keys: ['displayName'],
          },
          expected: {
            displayName: 'Acme API',
          },
        },
        {
          input: {
            hash: {
              role: 'backend',
            },
            keys: ['displayName', 'requires'],
          },
          expected: {},
        },
        {
          input: {
            hash: {
              displayName: undefined,
              requires: [],
            },
            keys: ['displayName', 'requires'],
          },
          expected: {
            displayName: undefined,
            requires: [],
          },
        },
      ]

      test.each(cases)('keys: $input.keys', ({ input, expected }) => {
        const received = OriginResolver.pickPresent(input)

        expect(received)
          .toStrictEqual(expected)
      })
    })
  })
})

describe('OriginResolver', () => {
  describe('#get:Ctor', () => {
    class AlphaOriginResolver extends OriginResolver {}

    class BetaOriginResolver extends OriginResolver {}

    describe('should be constructor of instance', () => {
      const cases = [
        {
          input: {
            ResolverCtor: OriginResolver,
          },
          expected: OriginResolver,
        },
        {
          input: {
            ResolverCtor: AlphaOriginResolver,
          },
          expected: AlphaOriginResolver,
        },
        {
          input: {
            ResolverCtor: BetaOriginResolver,
          },
          expected: BetaOriginResolver,
        },
      ]

      test.each(cases)('ResolverCtor: $input.ResolverCtor.name', ({ input, expected }) => {
        const resolver = input.ResolverCtor.create({
          workingDirectoryPath: '/tmp/acme',
          installedPackages: [],
          catalogRows: [],
        })

        const received = resolver.Ctor

        expect(received)
          .toBe(expected)
      })
    })
  })
})

describe('OriginResolver', () => {
  describe('#collectOriginPackages()', () => {
    const apiPackage = buildStubPackage({
      name: 'acme-api-package',
      hash: {
        name: 'acme-api',
      },
    })
    const skillPackage = {
      name: 'acme-skill-package',
      kind: 'skills',
      declaration: null,
    }

    describe('should collect only the packages whose kind is origin', () => {
      const cases = [
        {
          input: {
            installedPackages: [],
          },
          expected: [],
        },
        {
          input: {
            installedPackages: [
              skillPackage,
              apiPackage,
            ],
          },
          expected: [apiPackage],
        },
      ]

      test.each(cases)('installedPackages: $input.installedPackages', ({ input, expected }) => {
        const resolver = buildResolver(input)

        const received = resolver.collectOriginPackages()

        expect(received)
          .toEqual(expected)
      })
    })
  })
})

describe('OriginResolver', () => {
  describe('#collectProblems()', () => {
    const buildOriginPackage = ({ packageName, originName }) => buildStubPackage({
      name: packageName,
      hash: {
        name: originName,
      },
    })

    describe('should name the origins that more than one package declares', () => {
      const cases = [
        {
          input: {
            installedPackages: [],
          },
          expected: [],
        },
        {
          input: {
            installedPackages: [
              buildOriginPackage({ packageName: 'acme-api-package', originName: 'acme-api' }),
              buildOriginPackage({ packageName: 'acme-web-package', originName: 'acme-web' }),
              {
                name: 'acme-skill-package',
                kind: 'skills',
                declaration: null,
              },
            ],
          },
          expected: [],
        },
        {
          input: {
            installedPackages: [
              buildOriginPackage({ packageName: 'acme-api-package', originName: 'acme-api' }),
              buildOriginPackage({ packageName: 'acme-twin-package', originName: 'acme-api' }),
            ],
          },
          expected: [
            'acme-api is declared by more than one package (acme-api-package, acme-twin-package)',
          ],
        },
        {
          input: {
            installedPackages: [
              buildOriginPackage({ packageName: 'alpha-package', originName: 'acme-web' }),
              buildOriginPackage({ packageName: 'acme-api-package', originName: 'acme-api' }),
              buildOriginPackage({ packageName: 'beta-package', originName: 'acme-web' }),
              buildOriginPackage({ packageName: 'gamma-package', originName: 'acme-api' }),
            ],
          },
          expected: [
            'acme-web is declared by more than one package (alpha-package, beta-package)',
            'acme-api is declared by more than one package (acme-api-package, gamma-package)',
          ],
        },
      ]

      test.each(cases)('installedPackages: $input.installedPackages.length packages', ({ input, expected }) => {
        const resolver = buildResolver(input)

        const received = resolver.collectProblems()

        expect(received)
          .toEqual(expected)
      })
    })
  })
})

describe('OriginResolver', () => {
  describe('#collectDuplicateProblems()', () => {
    const buildOriginPackage = ({ packageName, originName }) => buildStubPackage({
      name: packageName,
      hash: {
        name: originName,
      },
    })

    describe('should report an origin only when two or more packages declare it', () => {
      const cases = [
        {
          input: {
            originName: 'acme-api',
            originPackages: [
              buildOriginPackage({ packageName: 'acme-api-package', originName: 'acme-api' }),
              buildOriginPackage({ packageName: 'acme-web-package', originName: 'acme-web' }),
            ],
          },
          expected: [],
        },
        {
          input: {
            originName: 'acme-api',
            originPackages: [
              buildOriginPackage({ packageName: 'acme-api-package', originName: 'acme-api' }),
              buildOriginPackage({ packageName: 'acme-twin-package', originName: 'acme-api' }),
              buildOriginPackage({ packageName: 'acme-web-package', originName: 'acme-web' }),
            ],
          },
          expected: [
            'acme-api is declared by more than one package (acme-api-package, acme-twin-package)',
          ],
        },
        {
          input: {
            originName: 'acme-api',
            originPackages: [],
          },
          expected: [],
        },
      ]

      test.each(cases)('originName: $input.originName, packages: $input.originPackages.length', ({ input, expected }) => {
        const resolver = buildResolver()

        const received = resolver.collectDuplicateProblems(input)

        expect(received)
          .toEqual(expected)
      })
    })
  })
})

describe('OriginResolver', () => {
  describe('#buildOrigins()', () => {
    const webPackage = buildStubPackage({
      name: 'acme-web-package',
      hash: {
        name: 'acme-web',
        role: 'frontend',
        language: 'js-ts',
        template: null,
      },
    })

    describe('should build every distinct origin sorted by name', () => {
      const cases = [
        {
          input: {
            installedPackages: [],
            catalogRows: [],
          },
          expected: [],
        },
        {
          input: {
            installedPackages: [
              webPackage,
              {
                name: 'acme-skill-package',
                kind: 'skills',
                declaration: null,
              },
            ],
            catalogRows: [
              {
                name: 'acme-web',
                cells: {},
              },
              {
                name: 'acme-batch',
                cells: {},
              },
              {
                name: 'acme-api',
                cells: {},
              },
            ],
          },
          expected: [
            {
              name: 'acme-api',
              from: 'docs/stack',
            },
            {
              name: 'acme-batch',
              from: 'docs/stack',
            },
            {
              name: 'acme-web',
              from: 'both',
            },
          ],
        },
        {
          input: {
            installedPackages: [
              webPackage,
            ],
            catalogRows: [],
          },
          expected: [
            {
              name: 'acme-web',
              from: 'declaration',
            },
          ],
        },
      ]

      test.each(cases)('catalogRows: $input.catalogRows.length rows', ({ input, expected }) => {
        const resolver = buildResolver(input)

        const received = resolver.buildOrigins()
          .map(it => ({
            name: it.name,
            from: it.from,
          }))

        expect(received)
          .toEqual(expected)
      })
    })
  })
})

describe('OriginResolver', () => {
  describe('#buildOrigin()', () => {
    const webPackage = buildStubPackage({
      name: 'acme-web-package',
      hash: {
        name: 'acme-web',
        role: 'frontend',
        language: 'js-ts',
        template: null,
      },
    })
    const webRow = {
      name: 'acme-web',
      cells: {
        Origin: 'acme-web',
      },
    }
    const batchRow = {
      name: 'acme-batch',
      cells: {
        Origin: 'acme-batch',
      },
    }

    describe('should build from the package, the row, or both', () => {
      const cases = [
        {
          input: {
            name: 'acme-web',
            installedPackages: [webPackage],
            catalogRows: [],
          },
          expected: {
            from: 'declaration',
            package: 'acme-web-package',
          },
        },
        {
          input: {
            name: 'acme-batch',
            installedPackages: [webPackage],
            catalogRows: [batchRow],
          },
          expected: {
            from: 'docs/stack',
            package: null,
          },
        },
        {
          input: {
            name: 'acme-web',
            installedPackages: [webPackage],
            catalogRows: [webRow],
          },
          expected: {
            from: 'both',
            package: 'acme-web-package',
          },
        },
      ]

      test.each(cases)('name: $input.name, from: $expected.from', ({ input, expected }) => {
        const resolver = buildResolver(input)

        const received = resolver.buildOrigin({ name: input.name })

        expect(received)
          .toMatchObject(expected)
      })
    })

    describe('should prefer a page of docs/stack over the page of the package', () => {
      test('should take the page of the origin from the project', () => {
        const fixture = ResolveProjectFixture.create()

        fixture.writeText({
          relativePath: 'docs/stack/origins/acme-web.md',
          text: '# acme-web\n',
        })

        const resolver = buildResolver({
          installedPackages: [webPackage],
          workingDirectoryPath: fixture.rootPath,
        })

        const received = resolver.buildOrigin({ name: 'acme-web' })

        fixture.remove()

        expect(received.pages)
          .toEqual({
            origin: 'docs/stack/origins/acme-web.md',
            middleware: 'node_modules/acme-web-package/dist/stack/middleware.md',
            artifacts: 'node_modules/acme-web-package/dist/stack/artifacts.md',
          })
      })
    })
  })
})
