import fs from 'node:fs'
import path from 'node:path'

import PackageScopeLocator from '../../../lib/equip/PackageScopeLocator.js'

import ResolveProjectFixture from '../../tools/ResolveProjectFixture.js'

describe('PackageScopeLocator', () => {
  describe('constructor', () => {
    const params = {
      scopePaths: ['/tmp/alpha-0001/node_modules/@openreachtech'],
    }

    describe('should keep property', () => {
      describe.each(Object.keys(params))('#%s', key => {
        test('should be the given value', () => {
          const locator = new PackageScopeLocator(params)

          expect(locator)
            .toHaveProperty(key, params[key])
        })
      })
    })
  })
})

describe('PackageScopeLocator', () => {
  describe('.create()', () => {
    describe('should hold the scope of every directory up to the root, nearest first', () => {
      const cases = [
        {
          input: { workingDirectoryPath: '/tmp/alpha-0001' },
          expected: [
            '/tmp/alpha-0001/node_modules/@openreachtech',
            '/tmp/node_modules/@openreachtech',
            '/node_modules/@openreachtech',
          ],
        },
        {
          input: { workingDirectoryPath: '/tmp/beta-0002/packages/sample-app/' },
          expected: [
            '/tmp/beta-0002/packages/sample-app/node_modules/@openreachtech',
            '/tmp/beta-0002/packages/node_modules/@openreachtech',
            '/tmp/beta-0002/node_modules/@openreachtech',
            '/tmp/node_modules/@openreachtech',
            '/node_modules/@openreachtech',
          ],
        },
      ]

      test.each(cases)('workingDirectoryPath: $input.workingDirectoryPath', ({ input, expected }) => {
        const received = PackageScopeLocator.create(input)

        expect(received)
          .toBeInstanceOf(PackageScopeLocator)
        expect(received.scopePaths)
          .toEqual(expected)
      })
    })
  })
})

describe('PackageScopeLocator', () => {
  describe('.get:fs', () => {
    test('should be fixed value', () => {
      expect(PackageScopeLocator.fs)
        .toBe(fs) // same reference
    })
  })

  describe('.get:path', () => {
    test('should be fixed value', () => {
      expect(PackageScopeLocator.path)
        .toBe(path) // same reference
    })
  })
})

describe('PackageScopeLocator', () => {
  describe('.collectAncestorPaths()', () => {
    describe('should list the directory and every one above it', () => {
      const cases = [
        {
          input: { directoryPath: '/tmp/alpha-0001' },
          expected: ['/tmp/alpha-0001', '/tmp', '/'],
        },
        {
          input: { directoryPath: '/' },
          expected: ['/'],
        },
      ]

      test.each(cases)('directoryPath: $input.directoryPath', ({ input, expected }) => {
        const received = PackageScopeLocator.collectAncestorPaths(input)

        expect(received)
          .toEqual(expected)
      })
    })
  })
})

describe('PackageScopeLocator', () => {
  describe('.readEntryNames()', () => {
    const fixture = ResolveProjectFixture.create()

    beforeAll(() => {
      fixture.installPackage({ directoryName: 'hora-alpha' })
      fixture.writeText({
        relativePath: 'node_modules/@openreachtech/.DS_Store',
        text: '',
      })
    })

    afterAll(() => {
      fixture.remove()
    })

    describe('should read the entries, else none', () => {
      const cases = [
        {
          input: { relativePath: 'node_modules/@openreachtech' },
          expected: ['.DS_Store', 'hora-alpha'],
        },
        {
          input: { relativePath: 'node_modules/@openreachtech/.DS_Store' },
          expected: [],
        },
        {
          input: { relativePath: 'missing/node_modules/@openreachtech' },
          expected: [],
        },
      ]

      test.each(cases)('relativePath: $input.relativePath', ({ input, expected }) => {
        const received = PackageScopeLocator.readEntryNames({
          scopePath: fixture.buildPath(input),
        })

        expect(received.toSorted())
          .toEqual(expected)
      })
    })
  })
})

describe('PackageScopeLocator', () => {
  describe('.hasManifest()', () => {
    const fixture = ResolveProjectFixture.create()

    beforeAll(() => {
      fixture.installPackage({ directoryName: 'hora-alpha' })
      fixture.writeJson({
        relativePath: 'node_modules/@openreachtech/hora-nodist/package.json',
        hash: { version: '1.0.0' },
      })
      fixture.writeText({
        relativePath: 'node_modules/@openreachtech/hora-nomanifest/dist/README.md',
        text: '',
      })
    })

    afterAll(() => {
      fixture.remove()
    })

    describe('should tell whether the directory holds a package.json', () => {
      const cases = [
        {
          input: { directoryName: 'hora-alpha' },
          expected: true,
        },
        {
          input: { directoryName: 'hora-nodist' },
          expected: true,
        },
        {
          input: { directoryName: 'hora-nomanifest' },
          expected: false,
        },
        {
          input: { directoryName: 'hora-missing' },
          expected: false,
        },
      ]

      test.each(cases)('directoryName: $input.directoryName', ({ input, expected }) => {
        const received = PackageScopeLocator.hasManifest({
          directoryPath: fixture.buildPath({
            relativePath: `node_modules/@openreachtech/${input.directoryName}`,
          }),
        })

        expect(received)
          .toBe(expected)
      })
    })
  })
})

describe('PackageScopeLocator', () => {
  describe('#get:Ctor', () => {
    class AlphaPackageScopeLocator extends PackageScopeLocator {}

    describe('should be constructor of instance', () => {
      const cases = [
        {
          input: { LocatorCtor: PackageScopeLocator },
          expected: PackageScopeLocator,
        },
        {
          input: { LocatorCtor: AlphaPackageScopeLocator },
          expected: AlphaPackageScopeLocator,
        },
      ]

      test.each(cases)('LocatorCtor: $input.LocatorCtor.name', ({ input, expected }) => {
        const locator = input.LocatorCtor.create({ workingDirectoryPath: '/tmp/missing-0001' })

        expect(locator.Ctor)
          .toBe(expected)
      })
    })
  })
})

describe('PackageScopeLocator', () => {
  const memberRelativePath = 'packages/sample-app'
  const fixture = ResolveProjectFixture.create()
  const memberPath = fixture.buildPath({ relativePath: memberRelativePath })
  const rootScopePath = fixture.buildPath({ relativePath: 'node_modules/@openreachtech' })
  const memberScopePath = fixture.buildPath({ relativePath: `${memberRelativePath}/node_modules/@openreachtech` })

  beforeAll(() => {
    fixture.installPackage({ directoryName: 'hora-beta' })
    fixture.installPackage({ directoryName: 'hora-alpha' })
    fixture.writeJson({
      relativePath: `${memberRelativePath}/node_modules/@openreachtech/hora-alpha/package.json`,
      hash: { version: '2.0.0' },
    })
    fixture.writeText({
      relativePath: `${memberRelativePath}/node_modules/@openreachtech/hora-beta/dist/README.md`,
      text: '',
    })
    fixture.writeText({
      relativePath: `${memberRelativePath}/node_modules/@openreachtech/.DS_Store`,
      text: '',
    })
  })

  afterAll(() => {
    fixture.remove()
  })

  describe('#collectDirectoryNames()', () => {
    test('should list each package of any scope once, sorted', () => {
      const locator = PackageScopeLocator.create({ workingDirectoryPath: memberPath })

      const received = locator.collectDirectoryNames()

      expect(received)
        .toEqual(['hora-alpha', 'hora-beta'])
    })

    test('should be empty without any scope directory', () => {
      const locator = new PackageScopeLocator({ scopePaths: ['/tmp/missing-0001/node_modules/@openreachtech'] })

      const received = locator.collectDirectoryNames()

      expect(received)
        .toEqual([])
    })
  })

  describe('#locateDirectoryPath()', () => {
    describe('should be the nearest copy holding a package.json, else the nearest scope', () => {
      const cases = [
        {
          input: { directoryName: 'hora-alpha' },
          expected: path.join(memberScopePath, 'hora-alpha'),
        },
        {
          input: { directoryName: 'hora-beta' },
          expected: path.join(rootScopePath, 'hora-beta'),
        },
        {
          input: { directoryName: 'hora-missing' },
          expected: path.join(memberScopePath, 'hora-missing'),
        },
      ]

      test.each(cases)('directoryName: $input.directoryName', ({ input, expected }) => {
        const locator = PackageScopeLocator.create({ workingDirectoryPath: memberPath })

        const received = locator.locateDirectoryPath(input)

        expect(received)
          .toBe(expected)
      })
    })
  })
})
