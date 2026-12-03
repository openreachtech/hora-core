import fs from 'node:fs'
import os from 'node:os'
import path from 'node:path'

import SymbolicLinkInspector from '../../../lib/equip/SymbolicLinkInspector.js'

describe('SymbolicLinkInspector', () => {
  describe('constructor', () => {
    describe('should keep property', () => {
      describe('#basePath', () => {
        const cases = [
          {
            input: {
              basePath: '/tmp/acme',
            },
            expected: '/tmp/acme',
          },
          {
            input: {
              basePath: '/tmp/sample-app',
            },
            expected: '/tmp/sample-app',
          },
        ]

        test.each(cases)('basePath: $input.basePath', ({ input, expected }) => {
          const inspector = new SymbolicLinkInspector(input)

          expect(inspector)
            .toHaveProperty('basePath', expected)
        })
      })
    })
  })
})

describe('SymbolicLinkInspector', () => {
  describe('.create()', () => {
    describe('should be an instance of own class', () => {
      const cases = [
        {
          input: {
            basePath: '/tmp/acme',
          },
        },
        {
          input: {
            basePath: '/tmp/sample-app',
          },
        },
      ]

      test.each(cases)('basePath: $input.basePath', ({ input }) => {
        const received = SymbolicLinkInspector.create(input)

        expect(received)
          .toBeInstanceOf(SymbolicLinkInspector)
      })
    })

    describe('should call constructor', () => {
      const cases = [
        {
          tally: {
            basePath: '/tmp/acme',
          },
        },
        {
          tally: {
            basePath: '/tmp/sample-app',
          },
        },
      ]

      test.each(cases)('basePath: $tally.basePath', ({ tally }) => {
        const SpyClass = constructorSpy.spyOn(SymbolicLinkInspector)

        SpyClass.create(tally)

        expect(SpyClass.__spy__)
          .toHaveBeenCalledWith(tally)
      })
    })
  })
})

describe('SymbolicLinkInspector', () => {
  describe('.get:fs', () => {
    describe('when called as is', () => {
      test('should be fixed value', () => {
        const received = SymbolicLinkInspector.fs

        expect(received)
          .toBe(fs) // same reference
      })
    })
  })
})

describe('SymbolicLinkInspector', () => {
  describe('.get:path', () => {
    describe('when called as is', () => {
      test('should be fixed value', () => {
        const received = SymbolicLinkInspector.path

        expect(received)
          .toBe(path) // same reference
      })
    })
  })
})

describe('SymbolicLinkInspector', () => {
  describe('#get:Ctor', () => {
    class AlphaSymbolicLinkInspector extends SymbolicLinkInspector {}

    class BetaSymbolicLinkInspector extends SymbolicLinkInspector {}

    describe('should be constructor of instance', () => {
      const cases = [
        {
          input: {
            InspectorCtor: SymbolicLinkInspector,
          },
          expected: SymbolicLinkInspector,
        },
        {
          input: {
            InspectorCtor: AlphaSymbolicLinkInspector,
          },
          expected: AlphaSymbolicLinkInspector,
        },
        {
          input: {
            InspectorCtor: BetaSymbolicLinkInspector,
          },
          expected: BetaSymbolicLinkInspector,
        },
      ]

      test.each(cases)('InspectorCtor: $input.InspectorCtor.name', ({ input, expected }) => {
        const inspector = input.InspectorCtor.create({
          basePath: '/repo',
        })

        const received = inspector.Ctor

        expect(received)
          .toBe(expected)
      })
    })
  })
})

describe('SymbolicLinkInspector', () => {
  describe('#buildPathSteps()', () => {
    describe('should build the path of every step below the base directory', () => {
      const cases = [
        {
          input: {
            basePath: '/repo',
            targetPath: '/repo/.hora/stack/resolved.json',
          },
          expected: [
            '/repo/.hora',
            '/repo/.hora/stack',
            '/repo/.hora/stack/resolved.json',
          ],
        },
        {
          input: {
            basePath: '/sample-app',
            targetPath: '/sample-app/docs',
          },
          expected: [
            '/sample-app/docs',
          ],
        },
        {
          input: {
            basePath: '/repo',
            targetPath: '/repo',
          },
          expected: [],
        },
      ]

      test.each(cases)('basePath: $input.basePath, targetPath: $input.targetPath', ({ input, expected }) => {
        const inspector = SymbolicLinkInspector.create({
          basePath: input.basePath,
        })

        const received = inspector.buildPathSteps({
          targetPath: input.targetPath,
        })

        expect(received)
          .toEqual(expected)
      })
    })
  })
})

describe('SymbolicLinkInspector', () => {
  describe('#isSymbolicLink()', () => {
    describe('when the path exists', () => {
      const cases = [
        {
          input: {
            filePath: '/repo/link',
            linkPaths: ['/repo/link'],
          },
          expected: true,
        },
        {
          input: {
            filePath: '/repo/file',
            linkPaths: ['/repo/link'],
          },
          expected: false,
        },
      ]

      test.each(cases)('filePath: $input.filePath, linkPaths: $input.linkPaths', ({ input, expected }) => {
        jest.spyOn(SymbolicLinkInspector, 'fs', 'get')
          .mockReturnValue({
            lstatSync: filePath => ({
              isSymbolicLink: () => input.linkPaths.includes(filePath),
            }),
          })

        const inspector = SymbolicLinkInspector.create({
          basePath: '/repo',
        })

        const received = inspector.isSymbolicLink({
          filePath: input.filePath,
        })

        expect(received)
          .toBe(expected)
      })
    })

    describe('when the path is absent', () => {
      const cases = [
        {
          input: {
            filePath: '/repo/absent',
          },
          expected: false,
        },
        {
          input: {
            filePath: '/repo/.hora/absent.json',
          },
          expected: false,
        },
      ]

      test.each(cases)('filePath: $input.filePath', ({ input, expected }) => {
        jest.spyOn(SymbolicLinkInspector, 'fs', 'get')
          .mockReturnValue({
            lstatSync: () => {
              throw new Error('ENOENT')
            },
          })

        const inspector = SymbolicLinkInspector.create({
          basePath: '/repo',
        })

        const received = inspector.isSymbolicLink({
          filePath: input.filePath,
        })

        expect(received)
          .toBe(expected)
      })
    })
  })
})

describe('SymbolicLinkInspector', () => {
  describe('#isReachedThroughSymbolicLink()', () => {
    describe('should tell whether any step of the path is a symbolic link', () => {
      const cases = [
        {
          input: {
            linkPaths: ['/repo/.hora'],
          },
          expected: true,
        },
        {
          input: {
            linkPaths: ['/repo/.hora/stack'],
          },
          expected: true,
        },
        {
          input: {
            linkPaths: ['/repo/.hora/stack/resolved.json'],
          },
          expected: true,
        },
        {
          input: {
            linkPaths: ['/repo/docs'],
          },
          expected: false,
        },
        {
          input: {
            linkPaths: ['/repo'],
          },
          expected: false,
        },
        {
          input: {
            linkPaths: [],
          },
          expected: false,
        },
      ]

      test.each(cases)('linkPaths: $input.linkPaths', ({ input, expected }) => {
        jest.spyOn(SymbolicLinkInspector, 'fs', 'get')
          .mockReturnValue({
            lstatSync: filePath => ({
              isSymbolicLink: () => input.linkPaths.includes(filePath),
            }),
          })

        const inspector = SymbolicLinkInspector.create({
          basePath: '/repo',
        })

        const received = inspector.isReachedThroughSymbolicLink({
          targetPath: '/repo/.hora/stack/resolved.json',
        })

        expect(received)
          .toBe(expected)
      })
    })

    describe('when the file system holds a real link', () => {
      const cases = [
        {
          input: {
            linkName: '.hora',
          },
          expected: true,
        },
        {
          input: {
            linkName: 'docs',
          },
          expected: false,
        },
      ]

      test.each(cases)('linkName: $input.linkName', ({ input, expected }) => {
        const workPath = fs.mkdtempSync(`${os.tmpdir()}/hora-links-`)
        const basePath = `${workPath}/repo`
        const outsidePath = `${workPath}/outside`

        fs.mkdirSync(basePath)
        fs.mkdirSync(outsidePath)
        fs.symlinkSync(
          outsidePath,
          `${basePath}/${input.linkName}`
        )

        const inspector = SymbolicLinkInspector.create({
          basePath,
        })

        const received = inspector.isReachedThroughSymbolicLink({
          targetPath: `${basePath}/.hora/stack/resolved.json`,
        })

        fs.rmSync(
          workPath,
          { recursive: true }
        )

        expect(received)
          .toBe(expected)
      })
    })
  })
})
