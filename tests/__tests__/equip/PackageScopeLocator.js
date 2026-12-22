import fs from 'node:fs'
import path from 'node:path'

import PackageScopeLocator from '../../../lib/equip/PackageScopeLocator.js'

import ResolveProjectFixture from '../../tools/ResolveProjectFixture.js'

/**
 * Stat a path, throwing an error for one under a denied directory.
 *
 * @param {{
 *   deniedPath: string
 *   targetPath: string
 *   error: Error
 * }} params - Parameters.
 * @returns {fs.Stats} Stats of the path outside the denied directory.
 * @throws {Error} The given error, for a path under the denied directory.
 */
const statOutside = ({
  deniedPath,
  targetPath,
  error,
}) => {
  if (targetPath.startsWith(deniedPath)) {
    throw error
  }

  return fs.statSync(targetPath)
}

describe('PackageScopeLocator', () => {
  describe('constructor', () => {
    const params = {
      workingDirectoryPath: '/tmp/alpha-0001',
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
            path.resolve('/tmp/alpha-0001/node_modules/@openreachtech'),
            path.resolve('/tmp/node_modules/@openreachtech'),
            path.resolve('/node_modules/@openreachtech'),
          ],
        },
        {
          input: { workingDirectoryPath: '/tmp/beta-0002/packages/sample-app/' },
          expected: [
            path.resolve('/tmp/beta-0002/packages/sample-app/node_modules/@openreachtech'),
            path.resolve('/tmp/beta-0002/packages/node_modules/@openreachtech'),
            path.resolve('/tmp/beta-0002/node_modules/@openreachtech'),
            path.resolve('/tmp/node_modules/@openreachtech'),
            path.resolve('/node_modules/@openreachtech'),
          ],
        },
      ]

      test.each(cases)('workingDirectoryPath: $input.workingDirectoryPath', ({ input, expected }) => {
        const received = PackageScopeLocator.create(input)

        expect(received)
          .toBeInstanceOf(PackageScopeLocator)
        expect(received.workingDirectoryPath)
          .toBe(path.resolve(input.workingDirectoryPath))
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

  describe('.get:dependencyFieldNames', () => {
    test('should be fixed value', () => {
      expect(PackageScopeLocator.dependencyFieldNames)
        .toEqual([
          'dependencies',
          'devDependencies',
          'optionalDependencies',
          'peerDependencies',
        ])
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
  describe('.readEntryNames()', () => {
    class PermissionError extends Error {
      code = 'EACCES'
    }

    class DeniedPackageScopeLocator extends PackageScopeLocator {
      static get fs () {
        return {
          ...fs,
          readdirSync: () => {
            throw new PermissionError('EACCES: permission denied, scandir')
          },
        }
      }
    }

    test('should throw an error other than a missing directory', () => {
      const receivedRead = () => DeniedPackageScopeLocator.readEntryNames({
        scopePath: '/tmp/alpha-0001/node_modules/@openreachtech',
      })

      expect(receivedRead)
        .toThrow('EACCES')
    })
  })
})

describe('PackageScopeLocator', () => {
  describe('.readDeclaredDirectoryNames()', () => {
    const fixture = ResolveProjectFixture.create()

    beforeAll(() => {
      fixture.writeJson({
        relativePath: 'declared/package.json',
        hash: {
          dependencies: {
            '@openreachtech/hora-alpha': '^1.0.0',
            'left-pad': '^1.0.0',
          },
          devDependencies: { '@openreachtech/hora-beta': '^1.0.0' },
          optionalDependencies: { '@openreachtech/hora-gamma': '^1.0.0' },
          peerDependencies: { '@openreachtech/hora-delta': '^1.0.0' },
          bundleDependencies: ['@openreachtech/hora-epsilon'],
        },
      })
      fixture.writeText({
        relativePath: 'broken/package.json',
        text: '{',
      })
      fixture.writeText({
        relativePath: 'bom/package.json',
        text: '\uFEFF{"dependencies":{"@openreachtech/hora-alpha":"^1.0.0"}}',
      })
      fixture.writeJson({
        relativePath: 'scalar/package.json',
        hash: 'sample-app',
      })
    })

    afterAll(() => {
      fixture.remove()
    })

    describe('should name every package of the scope the manifest depends on, else none', () => {
      const cases = [
        {
          input: { relativePath: 'declared' },
          expected: ['hora-alpha', 'hora-beta', 'hora-delta', 'hora-gamma'],
        },
        {
          input: { relativePath: 'bom' },
          expected: ['hora-alpha'],
        },
        {
          input: { relativePath: 'scalar' },
          expected: [],
        },
        {
          input: { relativePath: 'missing' },
          expected: [],
        },
      ]

      test.each(cases)('relativePath: $input.relativePath', ({ input, expected }) => {
        const received = PackageScopeLocator.readDeclaredDirectoryNames({
          workingDirectoryPath: fixture.buildPath(input),
        })

        expect(received.toSorted())
          .toEqual(expected)
      })
    })

    describe('should throw when the package.json exists but cannot be read', () => {
      class PermissionError extends Error {
        code = 'EACCES'
      }

      class DeniedPackageScopeLocator extends PackageScopeLocator {
        static get fs () {
          return {
            ...fs,
            readFileSync: () => {
              throw new PermissionError('EACCES: permission denied, open')
            },
          }
        }
      }

      const cases = [
        {
          input: {
            LocatorCtor: PackageScopeLocator,
            relativePath: 'broken',
          },
          expected: path.join('broken', 'package.json'),
        },
        {
          input: {
            LocatorCtor: DeniedPackageScopeLocator,
            relativePath: 'declared',
          },
          expected: 'EACCES',
        },
      ]

      test.each(cases)('relativePath: $input.relativePath', ({ input, expected }) => {
        const receivedRead = () => input.LocatorCtor.readDeclaredDirectoryNames({
          workingDirectoryPath: fixture.buildPath(input),
        })

        expect(receivedRead)
          .toThrow(expected)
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
  describe('.isMissingError()', () => {
    describe('should tell a missing path from other errors', () => {
      const cases = [
        {
          input: { error: { code: 'ENOENT' } },
          expected: true,
        },
        {
          input: { error: { code: 'ENOTDIR' } },
          expected: true,
        },
        {
          input: { error: { code: 'EACCES' } },
          expected: false,
        },
        {
          input: { error: null },
          expected: false,
        },
      ]

      test.each(cases)('error: $input.error', ({ input, expected }) => {
        const received = PackageScopeLocator.isMissingError(input)

        expect(received)
          .toBe(expected)
      })
    })
  })
})

describe('PackageScopeLocator', () => {
  describe('.isDeniedError()', () => {
    describe('should be truthy', () => {
      const cases = [
        {
          input: { error: { code: 'EACCES' } },
        },
      ]

      test.each(cases)('error: $input.error', ({ input }) => {
        const received = PackageScopeLocator.isDeniedError(input)

        expect(received)
          .toBeTruthy()
      })
    })

    describe('should be falsy', () => {
      const cases = [
        {
          input: { error: { code: 'ENOENT' } },
        },
        {
          input: { error: { code: 'ENOTDIR' } },
        },
        {
          input: { error: { code: 'EPERM' } },
        },
        {
          input: { error: { code: 'EIO' } },
        },
        {
          input: { error: null },
        },
      ]

      test.each(cases)('error: $input.error', ({ input }) => {
        const received = PackageScopeLocator.isDeniedError(input)

        expect(received)
          .toBeFalsy()
      })
    })
  })
})

describe('PackageScopeLocator', () => {
  describe('.hasManifest()', () => {
    class PermissionError extends Error {
      code = 'EACCES'
    }

    class DeniedPackageScopeLocator extends PackageScopeLocator {
      static get fs () {
        return {
          ...fs,
          statSync: () => {
            throw new PermissionError('EACCES: permission denied, stat')
          },
        }
      }
    }

    test('should throw an error other than a missing file', () => {
      const receivedCheck = () => DeniedPackageScopeLocator.hasManifest({
        directoryPath: '/tmp/alpha-0001/node_modules/@openreachtech/hora-alpha',
      })

      expect(receivedCheck)
        .toThrow('EACCES')
    })
  })
})

describe('PackageScopeLocator', () => {
  describe('.checkCopy()', () => {
    const fixture = ResolveProjectFixture.create()
    const scopePath = fixture.buildPath({ relativePath: 'node_modules/@openreachtech' })

    beforeAll(() => {
      fixture.installPackage({ directoryName: 'hora-alpha' })
      fixture.writeText({
        relativePath: 'node_modules/@openreachtech/hora-nomanifest/dist/README.md',
        text: '',
      })
    })

    afterAll(() => {
      fixture.remove()
    })

    describe('should tell whether the copy holds a package.json', () => {
      const cases = [
        {
          input: { directoryName: 'hora-alpha' },
          expected: {
            scopePath,
            directoryPath: path.join(scopePath, 'hora-alpha'),
            hasManifest: true,
            isDenied: false,
          },
        },
        {
          input: { directoryName: 'hora-nomanifest' },
          expected: {
            scopePath,
            directoryPath: path.join(scopePath, 'hora-nomanifest'),
            hasManifest: false,
            isDenied: false,
          },
        },
        {
          input: { directoryName: 'hora-missing' },
          expected: {
            scopePath,
            directoryPath: path.join(scopePath, 'hora-missing'),
            hasManifest: false,
            isDenied: false,
          },
        },
      ]

      test.each(cases)('directoryName: $input.directoryName', ({ input, expected }) => {
        const args = {
          scopePath,
          directoryName: input.directoryName,
        }

        const received = PackageScopeLocator.checkCopy(args)

        expect(received)
          .toEqual(expected)
      })
    })
  })
})

describe('PackageScopeLocator', () => {
  describe('.checkCopy()', () => {
    class PermissionError extends Error {
      code = 'EACCES'
    }

    class DeniedPackageScopeLocator extends PackageScopeLocator {
      static get fs () {
        return {
          ...fs,
          statSync: () => {
            throw new PermissionError('EACCES: permission denied, stat')
          },
        }
      }
    }

    describe('should read a copy the scope denies as one without a package.json', () => {
      const cases = [
        {
          input: {
            scopePath: '/tmp/alpha-0001/node_modules/@openreachtech',
            directoryName: 'hora-alpha',
          },
          expected: {
            scopePath: '/tmp/alpha-0001/node_modules/@openreachtech',
            directoryPath: path.join('/tmp/alpha-0001/node_modules/@openreachtech', 'hora-alpha'),
            hasManifest: false,
            isDenied: true,
          },
        },
        {
          input: {
            scopePath: '/tmp/node_modules/@openreachtech',
            directoryName: 'hora-beta',
          },
          expected: {
            scopePath: '/tmp/node_modules/@openreachtech',
            directoryPath: path.join('/tmp/node_modules/@openreachtech', 'hora-beta'),
            hasManifest: false,
            isDenied: true,
          },
        },
      ]

      test.each(cases)('directoryName: $input.directoryName', ({ input, expected }) => {
        const received = DeniedPackageScopeLocator.checkCopy(input)

        expect(received)
          .toEqual(expected)
      })
    })
  })
})

describe('PackageScopeLocator', () => {
  describe('.checkCopy()', () => {
    class InputOutputError extends Error {
      code = 'EIO'
    }

    class FailingPackageScopeLocator extends PackageScopeLocator {
      static get fs () {
        return {
          ...fs,
          statSync: () => {
            throw new InputOutputError('EIO: i/o error, stat')
          },
        }
      }
    }

    test('should throw an error other than a missing or denied path', () => {
      const receivedCheck = () => FailingPackageScopeLocator.checkCopy({
        scopePath: '/tmp/alpha-0001/node_modules/@openreachtech',
        directoryName: 'hora-alpha',
      })

      expect(receivedCheck)
        .toThrow('EIO')
    })
  })
})

describe('PackageScopeLocator', () => {
  describe('.checkCopies()', () => {
    const fixture = ResolveProjectFixture.create()
    const parentScopePath = fixture.buildPath({ relativePath: 'packages/node_modules/@openreachtech' })
    const rootScopePath = fixture.buildPath({ relativePath: 'node_modules/@openreachtech' })

    beforeAll(() => {
      fixture.installPackage({ directoryName: 'hora-alpha' })
      fixture.installPackage({ directoryName: 'hora-beta' })
      fixture.writeJson({
        relativePath: 'packages/node_modules/@openreachtech/hora-alpha/package.json',
        hash: { version: '2.0.0' },
      })
    })

    afterAll(() => {
      fixture.remove()
    })

    describe('should check each scope, nearest first, up to the first copy holding a package.json', () => {
      const cases = [
        {
          input: { directoryName: 'hora-alpha' },
          expected: [
            {
              scopePath: parentScopePath,
              directoryPath: path.join(parentScopePath, 'hora-alpha'),
              hasManifest: true,
              isDenied: false,
            },
          ],
        },
        {
          input: { directoryName: 'hora-beta' },
          expected: [
            {
              scopePath: parentScopePath,
              directoryPath: path.join(parentScopePath, 'hora-beta'),
              hasManifest: false,
              isDenied: false,
            },
            {
              scopePath: rootScopePath,
              directoryPath: path.join(rootScopePath, 'hora-beta'),
              hasManifest: true,
              isDenied: false,
            },
          ],
        },
        {
          input: { directoryName: 'hora-missing' },
          expected: [
            {
              scopePath: parentScopePath,
              directoryPath: path.join(parentScopePath, 'hora-missing'),
              hasManifest: false,
              isDenied: false,
            },
            {
              scopePath: rootScopePath,
              directoryPath: path.join(rootScopePath, 'hora-missing'),
              hasManifest: false,
              isDenied: false,
            },
          ],
        },
      ]

      test.each(cases)('directoryName: $input.directoryName', ({ input, expected }) => {
        const args = {
          scopePaths: [parentScopePath, rootScopePath],
          directoryName: input.directoryName,
        }

        const received = PackageScopeLocator.checkCopies(args)

        expect(received)
          .toEqual(expected)
      })
    })

    describe('should look past a scope that denies the check, as Node resolution does', () => {
      class PermissionError extends Error {
        code = 'EACCES'
      }

      class ParentDeniedPackageScopeLocator extends PackageScopeLocator {
        static get fs () {
          return {
            ...fs,
            statSync: targetPath => statOutside({
              deniedPath: parentScopePath,
              targetPath,
              error: new PermissionError('EACCES: permission denied, stat'),
            }),
          }
        }
      }

      const cases = [
        {
          input: { directoryName: 'hora-alpha' },
          expected: [
            {
              scopePath: parentScopePath,
              directoryPath: path.join(parentScopePath, 'hora-alpha'),
              hasManifest: false,
              isDenied: true,
            },
            {
              scopePath: rootScopePath,
              directoryPath: path.join(rootScopePath, 'hora-alpha'),
              hasManifest: true,
              isDenied: false,
            },
          ],
        },
        {
          input: { directoryName: 'hora-missing' },
          expected: [
            {
              scopePath: parentScopePath,
              directoryPath: path.join(parentScopePath, 'hora-missing'),
              hasManifest: false,
              isDenied: true,
            },
            {
              scopePath: rootScopePath,
              directoryPath: path.join(rootScopePath, 'hora-missing'),
              hasManifest: false,
              isDenied: false,
            },
          ],
        },
      ]

      test.each(cases)('directoryName: $input.directoryName', ({ input, expected }) => {
        const args = {
          scopePaths: [parentScopePath, rootScopePath],
          directoryName: input.directoryName,
        }

        const received = ParentDeniedPackageScopeLocator.checkCopies(args)

        expect(received)
          .toEqual(expected)
      })
    })

    describe('should be empty without any scope', () => {
      const cases = [
        {
          input: { directoryName: 'hora-alpha' },
        },
        {
          input: { directoryName: 'hora-missing' },
        },
      ]

      test.each(cases)('directoryName: $input.directoryName', ({ input }) => {
        const args = {
          scopePaths: [],
          directoryName: input.directoryName,
        }

        const received = PackageScopeLocator.checkCopies(args)

        expect(received)
          .toEqual([])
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
    fixture.installPackage({ directoryName: 'hora-gamma' })
    fixture.writeJson({
      relativePath: `${memberRelativePath}/package.json`,
      hash: { dependencies: { '@openreachtech/hora-beta': '^1.0.0' } },
    })
    fixture.writeJson({
      relativePath: `${memberRelativePath}/node_modules/@openreachtech/hora-zeta/package.json`,
      hash: { version: '1.0.0' },
    })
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
    test('should list each own package, and each declared one of a parent scope, once, sorted', () => {
      const locator = PackageScopeLocator.create({ workingDirectoryPath: memberPath })

      const received = locator.collectDirectoryNames()

      expect(received)
        .toEqual(['hora-alpha', 'hora-beta', 'hora-zeta'])
    })

    test('should leave out a staging directory an interrupted npm install left', () => {
      const stagingFixture = ResolveProjectFixture.create()

      stagingFixture.installPackage({ directoryName: 'hora-alpha' })
      stagingFixture.writeJson({
        relativePath: 'node_modules/@openreachtech/.hora-alpha-Xk3b9QzT/package.json',
        hash: { version: '0.9.0' },
      })

      const locator = PackageScopeLocator.create({ workingDirectoryPath: stagingFixture.rootPath })

      const received = locator.collectDirectoryNames()

      stagingFixture.remove()

      expect(received)
        .toEqual(['hora-alpha'])
    })

    test('should be empty without any scope directory', () => {
      const locator = new PackageScopeLocator({
        workingDirectoryPath: '/tmp/missing-0001',
        scopePaths: ['/tmp/missing-0001/node_modules/@openreachtech'],
      })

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

describe('PackageScopeLocator', () => {
  describe('#collectDirectoryNames()', () => {
    describe('with a declared package of the own scope, beside an unreadable parent copy', () => {
      const memberRelativePath = 'packages/sample-app'
      const fixture = ResolveProjectFixture.create()
      const rootScopePath = fixture.buildPath({ relativePath: 'node_modules/@openreachtech' })

      class PermissionError extends Error {
        code = 'EACCES'
      }

      class ParentDeniedPackageScopeLocator extends PackageScopeLocator {
        static get fs () {
          return {
            ...fs,
            statSync: targetPath => statOutside({
              deniedPath: rootScopePath,
              targetPath,
              error: new PermissionError('EACCES: permission denied, stat'),
            }),
          }
        }
      }

      beforeAll(() => {
        fixture.installPackage({ directoryName: 'hora-alpha' })
        fixture.writeJson({
          relativePath: `${memberRelativePath}/package.json`,
          hash: { dependencies: { '@openreachtech/hora-alpha': '^1.0.0' } },
        })
        fixture.writeJson({
          relativePath: `${memberRelativePath}/node_modules/@openreachtech/hora-alpha/package.json`,
          hash: { version: '2.0.0' },
        })
      })

      afterAll(() => {
        fixture.remove()
      })

      test('should list the own copy without checking the parent one', () => {
        const locator = ParentDeniedPackageScopeLocator.create({
          workingDirectoryPath: fixture.buildPath({ relativePath: memberRelativePath }),
        })

        const received = locator.collectDirectoryNames()

        expect(received)
          .toEqual(['hora-alpha'])
      })
    })
  })
})

describe('PackageScopeLocator', () => {
  describe('#collectDirectoryNames()', () => {
    describe('with a declared package behind a parent scope that cannot be read', () => {
      const memberRelativePath = 'packages/sample-app'
      const fixture = ResolveProjectFixture.create()
      const parentScopePath = fixture.buildPath({ relativePath: 'packages/node_modules/@openreachtech' })

      class PermissionError extends Error {
        code = 'EACCES'
      }

      class ParentDeniedPackageScopeLocator extends PackageScopeLocator {
        static get fs () {
          return {
            ...fs,
            statSync: targetPath => statOutside({
              deniedPath: parentScopePath,
              targetPath,
              error: new PermissionError('EACCES: permission denied, stat'),
            }),
          }
        }
      }

      beforeAll(() => {
        fixture.installPackage({ directoryName: 'hora-alpha' })
        fixture.writeJson({
          relativePath: `${memberRelativePath}/package.json`,
          hash: {
            dependencies: {
              '@openreachtech/hora-alpha': '^1.0.0',
              '@openreachtech/hora-missing': '^1.0.0',
            },
          },
        })
        fixture.writeJson({
          relativePath: 'packages/node_modules/@openreachtech/hora-alpha/package.json',
          hash: { version: '2.0.0' },
        })
      })

      afterAll(() => {
        fixture.remove()
      })

      test('should list the copy a scope above it holds', () => {
        const locator = ParentDeniedPackageScopeLocator.create({
          workingDirectoryPath: fixture.buildPath({ relativePath: memberRelativePath }),
        })

        const received = locator.collectDirectoryNames()

        expect(received)
          .toEqual(['hora-alpha'])
      })
    })

    describe('with a parent scope that fails to be checked for another reason', () => {
      const memberRelativePath = 'packages/sample-app'
      const fixture = ResolveProjectFixture.create()
      const parentScopePath = fixture.buildPath({ relativePath: 'packages/node_modules/@openreachtech' })

      class InputOutputError extends Error {
        code = 'EIO'
      }

      class ParentFailingPackageScopeLocator extends PackageScopeLocator {
        static get fs () {
          return {
            ...fs,
            statSync: targetPath => statOutside({
              deniedPath: parentScopePath,
              targetPath,
              error: new InputOutputError('EIO: i/o error, stat'),
            }),
          }
        }
      }

      beforeAll(() => {
        fixture.installPackage({ directoryName: 'hora-alpha' })
        fixture.writeJson({
          relativePath: `${memberRelativePath}/package.json`,
          hash: { dependencies: { '@openreachtech/hora-alpha': '^1.0.0' } },
        })
      })

      afterAll(() => {
        fixture.remove()
      })

      test('should throw the error', () => {
        const locator = ParentFailingPackageScopeLocator.create({
          workingDirectoryPath: fixture.buildPath({ relativePath: memberRelativePath }),
        })

        const receivedCollect = () => locator.collectDirectoryNames()

        expect(receivedCollect)
          .toThrow('EIO')
      })
    })
  })
})

describe('PackageScopeLocator', () => {
  describe('#locateDirectoryPath()', () => {
    describe('with a package behind a parent scope that cannot be read', () => {
      const memberRelativePath = 'packages/sample-app'
      const fixture = ResolveProjectFixture.create()
      const parentScopePath = fixture.buildPath({ relativePath: 'packages/node_modules/@openreachtech' })
      const rootScopePath = fixture.buildPath({ relativePath: 'node_modules/@openreachtech' })
      const memberScopePath = fixture.buildPath({ relativePath: `${memberRelativePath}/node_modules/@openreachtech` })

      class PermissionError extends Error {
        code = 'EACCES'
      }

      class ParentDeniedPackageScopeLocator extends PackageScopeLocator {
        static get fs () {
          return {
            ...fs,
            statSync: targetPath => statOutside({
              deniedPath: parentScopePath,
              targetPath,
              error: new PermissionError('EACCES: permission denied, stat'),
            }),
          }
        }
      }

      beforeAll(() => {
        fixture.installPackage({ directoryName: 'hora-alpha' })
        fixture.writeJson({
          relativePath: 'packages/node_modules/@openreachtech/hora-alpha/package.json',
          hash: { version: '2.0.0' },
        })
      })

      afterAll(() => {
        fixture.remove()
      })

      describe('should be the copy a scope above it holds, else the nearest scope', () => {
        const cases = [
          {
            input: { directoryName: 'hora-alpha' },
            expected: path.join(rootScopePath, 'hora-alpha'),
          },
          {
            input: { directoryName: 'hora-missing' },
            expected: path.join(memberScopePath, 'hora-missing'),
          },
        ]

        test.each(cases)('directoryName: $input.directoryName', ({ input, expected }) => {
          const locator = ParentDeniedPackageScopeLocator.create({
            workingDirectoryPath: fixture.buildPath({ relativePath: memberRelativePath }),
          })

          const received = locator.locateDirectoryPath(input)

          expect(received)
            .toBe(expected)
        })
      })
    })

    describe('with a parent scope that fails to be checked for another reason', () => {
      const memberRelativePath = 'packages/sample-app'
      const fixture = ResolveProjectFixture.create()
      const parentScopePath = fixture.buildPath({ relativePath: 'packages/node_modules/@openreachtech' })

      class InputOutputError extends Error {
        code = 'EIO'
      }

      class ParentFailingPackageScopeLocator extends PackageScopeLocator {
        static get fs () {
          return {
            ...fs,
            statSync: targetPath => statOutside({
              deniedPath: parentScopePath,
              targetPath,
              error: new InputOutputError('EIO: i/o error, stat'),
            }),
          }
        }
      }

      beforeAll(() => {
        fixture.installPackage({ directoryName: 'hora-alpha' })
      })

      afterAll(() => {
        fixture.remove()
      })

      test('should throw the error', () => {
        const locator = ParentFailingPackageScopeLocator.create({
          workingDirectoryPath: fixture.buildPath({ relativePath: memberRelativePath }),
        })

        const receivedLocate = () => locator.locateDirectoryPath({ directoryName: 'hora-alpha' })

        expect(receivedLocate)
          .toThrow('EIO')
      })
    })
  })
})

describe('PackageScopeLocator', () => {
  describe('#collectSkippedScopePaths()', () => {
    const fixture = ResolveProjectFixture.create()
    const parentScopePath = fixture.buildPath({ relativePath: 'packages/node_modules/@openreachtech' })
    const rootScopePath = fixture.buildPath({ relativePath: 'node_modules/@openreachtech' })

    class PermissionError extends Error {
      code = 'EACCES'
    }

    class ParentDeniedPackageScopeLocator extends PackageScopeLocator {
      static get fs () {
        return {
          ...fs,
          statSync: targetPath => statOutside({
            deniedPath: parentScopePath,
            targetPath,
            error: new PermissionError('EACCES: permission denied, stat'),
          }),
        }
      }
    }

    class RootDeniedPackageScopeLocator extends PackageScopeLocator {
      static get fs () {
        return {
          ...fs,
          statSync: targetPath => statOutside({
            deniedPath: rootScopePath,
            targetPath,
            error: new PermissionError('EACCES: permission denied, stat'),
          }),
        }
      }
    }

    beforeAll(() => {
      fixture.installPackage({ directoryName: 'hora-alpha' })
      fixture.installPackage({ directoryName: 'hora-beta' })
      fixture.writeJson({
        relativePath: 'packages/node_modules/@openreachtech/hora-beta/package.json',
        hash: { version: '2.0.0' },
      })
      fixture.writeJson({
        relativePath: 'packages/sample-app/package.json',
        hash: {
          dependencies: {
            '@openreachtech/hora-alpha': '^1.0.0',
            '@openreachtech/hora-beta': '^2.0.0',
            '@openreachtech/hora-missing': '^1.0.0',
          },
        },
      })
      fixture.writeJson({
        relativePath: 'packages/sample-web/package.json',
        hash: { dependencies: { '@openreachtech/hora-beta': '^2.0.0' } },
      })
      fixture.writeJson({
        relativePath: 'packages/sample-cli/package.json',
        hash: { dependencies: { '@openreachtech/hora-alpha': '^3.0.0' } },
      })
      fixture.writeJson({
        relativePath: 'packages/sample-cli/node_modules/@openreachtech/hora-alpha/package.json',
        hash: { version: '3.0.0' },
      })
    })

    afterAll(() => {
      fixture.remove()
    })

    describe('should name each parent scope a lookup looks past, once', () => {
      const cases = [
        {
          input: {
            LocatorCtor: PackageScopeLocator,
            memberRelativePath: 'packages/sample-app',
          },
          expected: [],
        },
        {
          input: {
            LocatorCtor: ParentDeniedPackageScopeLocator,
            memberRelativePath: 'packages/sample-app',
          },
          expected: [parentScopePath],
        },
        {
          input: {
            LocatorCtor: RootDeniedPackageScopeLocator,
            memberRelativePath: 'packages/sample-app',
          },
          expected: [rootScopePath],
        },
        {
          input: {
            LocatorCtor: RootDeniedPackageScopeLocator,
            memberRelativePath: 'packages/sample-web', // its only package sits below the denied scope
          },
          expected: [],
        },
        {
          input: {
            LocatorCtor: ParentDeniedPackageScopeLocator,
            memberRelativePath: 'packages/sample-cli', // its only package sits in its own scope
          },
          expected: [],
        },
      ]

      test.each(cases)('LocatorCtor: $input.LocatorCtor.name, memberRelativePath: $input.memberRelativePath', ({ input, expected }) => {
        const locator = input.LocatorCtor.create({
          workingDirectoryPath: fixture.buildPath({ relativePath: input.memberRelativePath }),
        })

        const received = locator.collectSkippedScopePaths()

        expect(received)
          .toEqual(expected)
      })
    })
  })
})
