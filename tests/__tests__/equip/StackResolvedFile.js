import { randomUUID } from 'node:crypto'
import fs from 'node:fs'
import path from 'node:path'

import StackResolvedFile from '../../../lib/equip/StackResolvedFile.js'
import SymbolicLinkInspector from '../../../lib/equip/SymbolicLinkInspector.js'

import ResolveProjectFixture from '../../tools/ResolveProjectFixture.js'

describe('StackResolvedFile', () => {
  describe('constructor', () => {
    describe('should keep property', () => {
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
          const file = new StackResolvedFile(input)

          expect(file)
            .toHaveProperty('workingDirectoryPath', expected)
        })
      })

      describe('#initialText', () => {
        const cases = [
          {
            input: {
              initialText: '{}\n',
            },
            expected: '{}\n',
          },
          {
            input: {
              initialText: null,
            },
            expected: null,
          },
        ]

        test.each(cases)('initialText: $input.initialText', ({ input, expected }) => {
          const file = new StackResolvedFile({
            workingDirectoryPath: '/tmp/acme',
            ...input,
          })

          expect(file)
            .toHaveProperty('initialText', expected)
        })
      })
    })
  })
})

describe('StackResolvedFile', () => {
  describe('.create()', () => {
    describe('should be an instance of own class', () => {
      const cases = [
        {
          input: {
            workingDirectoryPath: '/tmp/acme',
          },
        },
        {
          input: {
            workingDirectoryPath: '/tmp/sample-app',
          },
        },
      ]

      test.each(cases)('workingDirectoryPath: $input.workingDirectoryPath', ({ input }) => {
        const received = StackResolvedFile.create(input)

        expect(received)
          .toBeInstanceOf(StackResolvedFile)
      })
    })

    describe('should call constructor', () => {
      const cases = [
        {
          input: {
            previousTexts: [],
          },
          expected: null,
        },
        {
          input: {
            previousTexts: ['previous\n'],
          },
          expected: 'previous\n',
        },
      ]

      test.each(cases)('previousTexts: $input.previousTexts', ({ input, expected }) => {
        const fixture = ResolveProjectFixture.create()

        input.previousTexts.forEach(it => {
          fixture.writeText({
            relativePath: '.hora/stack/resolved.json',
            text: it,
          })
        })

        const SpyClass = constructorSpy.spyOn(StackResolvedFile)

        SpyClass.create({
          workingDirectoryPath: fixture.rootPath,
        })

        fixture.remove()

        expect(SpyClass.__spy__)
          .toHaveBeenCalledWith({
            workingDirectoryPath: fixture.rootPath,
            initialText: expected,
          })
      })
    })
  })
})

describe('StackResolvedFile', () => {
  describe('.get:SymbolicLinkInspectorCtor', () => {
    describe('when called as is', () => {
      test('should be fixed value', () => {
        const received = StackResolvedFile.SymbolicLinkInspectorCtor

        expect(received)
          .toBe(SymbolicLinkInspector) // same reference
      })
    })
  })
})

describe('StackResolvedFile', () => {
  describe('.get:fs', () => {
    describe('when called as is', () => {
      test('should be fixed value', () => {
        const received = StackResolvedFile.fs

        expect(received)
          .toBe(fs) // same reference
      })
    })
  })
})

describe('StackResolvedFile', () => {
  describe('.get:path', () => {
    describe('when called as is', () => {
      test('should be fixed value', () => {
        const received = StackResolvedFile.path

        expect(received)
          .toBe(path) // same reference
      })
    })
  })
})

describe('StackResolvedFile', () => {
  describe('.get:randomUUID', () => {
    describe('when called as is', () => {
      test('should be fixed value', () => {
        const received = StackResolvedFile.randomUUID

        expect(received)
          .toBe(randomUUID) // same reference
      })
    })
  })
})

describe('StackResolvedFile', () => {
  describe('.createSymbolicLinkInspector()', () => {
    describe('should make an inspector of the base path', () => {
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
        const received = StackResolvedFile.createSymbolicLinkInspector(input)

        expect(received)
          .toBeInstanceOf(SymbolicLinkInspector)
        expect(received)
          .toHaveProperty('basePath', input.basePath)
      })
    })
  })
})

describe('StackResolvedFile', () => {
  describe('.serialize()', () => {
    describe('should indent by two spaces and end with a newline', () => {
      const cases = [
        {
          input: {
            resolvedDocument: {
              key: [1],
            },
          },
          expected: '{\n  "key": [\n    1\n  ]\n}\n',
        },
        {
          input: {
            resolvedDocument: {},
          },
          expected: '{}\n',
        },
      ]

      test.each(cases)('resolvedDocument: $input.resolvedDocument', ({ input, expected }) => {
        const received = StackResolvedFile.serialize(input)

        expect(received)
          .toBe(expected)
      })
    })
  })
})

describe('StackResolvedFile', () => {
  describe('#get:Ctor', () => {
    class AlphaStackResolvedFile extends StackResolvedFile {}

    class BetaStackResolvedFile extends StackResolvedFile {}

    describe('should be constructor of instance', () => {
      const cases = [
        {
          input: {
            FileCtor: StackResolvedFile,
          },
          expected: StackResolvedFile,
        },
        {
          input: {
            FileCtor: AlphaStackResolvedFile,
          },
          expected: AlphaStackResolvedFile,
        },
        {
          input: {
            FileCtor: BetaStackResolvedFile,
          },
          expected: BetaStackResolvedFile,
        },
      ]

      test.each(cases)('FileCtor: $input.FileCtor.name', ({ input, expected }) => {
        const file = input.FileCtor.create({
          workingDirectoryPath: '/tmp/acme',
        })

        const received = file.Ctor

        expect(received)
          .toBe(expected)
      })
    })
  })
})

describe('StackResolvedFile', () => {
  describe('#buildFilePath()', () => {
    describe('should place the file under the working directory', () => {
      const cases = [
        {
          input: {
            workingDirectoryPath: '/tmp/acme',
          },
          expected: '/tmp/acme/.hora/stack/resolved.json',
        },
        {
          input: {
            workingDirectoryPath: '/tmp/sample-app/',
          },
          expected: '/tmp/sample-app/.hora/stack/resolved.json',
        },
      ]

      test.each(cases)('workingDirectoryPath: $input.workingDirectoryPath', ({ input, expected }) => {
        const file = StackResolvedFile.create(input)

        const received = file.buildFilePath()

        expect(received)
          .toBe(expected)
      })
    })
  })
})

describe('StackResolvedFile', () => {
  describe('#readText()', () => {
    describe('should read the text the file holds', () => {
      const cases = [
        {
          input: {
            texts: [],
          },
          expected: null,
        },
        {
          input: {
            texts: ['previous\n'],
          },
          expected: 'previous\n',
        },
      ]

      test.each(cases)('texts: $input.texts', ({ input, expected }) => {
        const fixture = ResolveProjectFixture.create()

        input.texts.forEach(it => {
          fixture.writeText({
            relativePath: '.hora/stack/resolved.json',
            text: it,
          })
        })

        const file = StackResolvedFile.create({
          workingDirectoryPath: fixture.rootPath,
        })

        const received = file.readText()

        fixture.remove()

        expect(received)
          .toBe(expected)
      })
    })
  })
})

describe('StackResolvedFile', () => {
  describe('#writeResolved()', () => {
    const resolvedRelativePath = '.hora/stack/resolved.json'

    describe('should write the document and tell that it changed', () => {
      const cases = [
        {
          input: {
            previousTexts: [],
            resolvedDocument: {
              key: 1,
            },
          },
          expected: '{\n  "key": 1\n}\n',
        },
        {
          input: {
            previousTexts: ['previous\n'],
            resolvedDocument: {
              key: 2,
            },
          },
          expected: '{\n  "key": 2\n}\n',
        },
      ]

      test.each(cases)('previousTexts: $input.previousTexts', ({ input, expected }) => {
        const fixture = ResolveProjectFixture.create()

        input.previousTexts.forEach(it => {
          fixture.writeText({
            relativePath: resolvedRelativePath,
            text: it,
          })
        })

        const file = StackResolvedFile.create({
          workingDirectoryPath: fixture.rootPath,
        })

        const received = file.writeResolved({
          resolvedDocument: input.resolvedDocument,
        })
        const text = fixture.readText({ relativePath: resolvedRelativePath })
        const entryNames = fs.readdirSync(path.dirname(fixture.buildPath({ relativePath: resolvedRelativePath })))

        fixture.remove()

        expect(received)
          .toEqual({ isWritten: true })
        expect(text)
          .toBe(expected)
        expect(entryNames)
          .toEqual(['resolved.json'])
      })
    })

    describe('should leave a file that already holds the document', () => {
      test('should not rename anything', () => {
        const fixture = ResolveProjectFixture.create()
        const file = StackResolvedFile.create({
          workingDirectoryPath: fixture.rootPath,
        })

        file.writeResolved({
          resolvedDocument: {
            key: 3,
          },
        })

        const renameSpy = jest.spyOn(fs, 'renameSync')
        const received = file.writeResolved({
          resolvedDocument: {
            key: 3,
          },
        })

        fixture.remove()

        expect(received)
          .toEqual({ isWritten: false })
        expect(renameSpy)
          .not
          .toHaveBeenCalled()
      })
    })

    describe('should refuse to replace what another run wrote meanwhile', () => {
      const cases = [
        {
          input: {
            previousTexts: [],
          },
        },
        {
          input: {
            previousTexts: ['previous\n'],
          },
        },
      ]

      test.each(cases)('previousTexts: $input.previousTexts', ({ input }) => {
        const fixture = ResolveProjectFixture.create()

        input.previousTexts.forEach(it => {
          fixture.writeText({
            relativePath: resolvedRelativePath,
            text: it,
          })
        })

        const file = StackResolvedFile.create({
          workingDirectoryPath: fixture.rootPath,
        })

        fixture.writeText({
          relativePath: resolvedRelativePath,
          text: 'another run\n',
        })

        const receivedWrite = () => file.writeResolved({
          resolvedDocument: {
            key: 5,
          },
        })

        expect(receivedWrite)
          .toThrow('.hora/stack/resolved.json was changed by another run of hora-core resolve. Nothing was changed, so run it again')

        const text = fixture.readText({ relativePath: resolvedRelativePath })

        fixture.remove()

        expect(text)
          .toBe('another run\n')
      })

      test('should pass when the other run wrote the same document', () => {
        const fixture = ResolveProjectFixture.create()
        const file = StackResolvedFile.create({
          workingDirectoryPath: fixture.rootPath,
        })

        fixture.writeJson({
          relativePath: resolvedRelativePath,
          hash: {
            key: 6,
          },
        })

        const received = file.writeResolved({
          resolvedDocument: {
            key: 6,
          },
        })

        fixture.remove()

        expect(received)
          .toEqual({ isWritten: false })
      })
    })

    describe('should refuse a path reached through a symbolic link', () => {
      test('should write nothing for a directory that is a link', () => {
        const fixture = ResolveProjectFixture.create()
        const outside = ResolveProjectFixture.create()

        fs.symlinkSync(
          outside.rootPath,
          fixture.buildPath({ relativePath: '.hora' })
        )

        const file = StackResolvedFile.create({
          workingDirectoryPath: fixture.rootPath,
        })
        const write = () => file.writeResolved({
          resolvedDocument: {
            key: 4,
          },
        })

        expect(write)
          .toThrow('is reached through a symbolic link')

        const outsideNames = fs.readdirSync(outside.rootPath)

        expect(outsideNames)
          .toEqual([])

        fixture.remove()
        outside.remove()
      })

      test('should keep the target of a file that is a link', () => {
        const fixture = ResolveProjectFixture.create()
        const outside = ResolveProjectFixture.create()

        outside.writeText({
          relativePath: 'target.json',
          text: 'outside\n',
        })
        fixture.writeText({
          relativePath: '.hora/stack/.keep',
          text: '',
        })
        fs.symlinkSync(
          outside.buildPath({ relativePath: 'target.json' }),
          fixture.buildPath({ relativePath: resolvedRelativePath })
        )

        const file = StackResolvedFile.create({
          workingDirectoryPath: fixture.rootPath,
        })
        const write = () => file.writeResolved({
          resolvedDocument: {
            key: 5,
          },
        })

        expect(write)
          .toThrow('is reached through a symbolic link')

        const targetText = outside.readText({ relativePath: 'target.json' })

        expect(targetText)
          .toBe('outside\n')

        fixture.remove()
        outside.remove()
      })
    })
  })
})

describe('StackResolvedFile', () => {
  describe('#replaceWith()', () => {
    const resolvedRelativePath = '.hora/stack/resolved.json'

    describe('should replace the file through a temporary file', () => {
      test('should leave only the file', () => {
        const fixture = ResolveProjectFixture.create()
        const file = StackResolvedFile.create({
          workingDirectoryPath: fixture.rootPath,
        })

        file.replaceWith({ text: 'next\n' })

        const text = fixture.readText({ relativePath: resolvedRelativePath })
        const entryNames = fs.readdirSync(path.dirname(fixture.buildPath({ relativePath: resolvedRelativePath })))

        fixture.remove()

        expect(text)
          .toBe('next\n')
        expect(entryNames)
          .toEqual(['resolved.json'])
      })
    })

    describe('when the rename fails', () => {
      test('should keep the previous file and leave no temporary file', () => {
        const fixture = ResolveProjectFixture.create()

        fixture.writeText({
          relativePath: resolvedRelativePath,
          text: 'previous\n',
        })
        jest.spyOn(fs, 'renameSync')
          .mockImplementation(() => {
            throw new Error('disk full')
          })

        const file = StackResolvedFile.create({
          workingDirectoryPath: fixture.rootPath,
        })
        const replace = () => file.replaceWith({ text: 'next\n' })

        expect(replace)
          .toThrow('disk full')

        const text = fixture.readText({ relativePath: resolvedRelativePath })
        const entryNames = fs.readdirSync(path.dirname(fixture.buildPath({ relativePath: resolvedRelativePath })))

        fixture.remove()

        expect(text)
          .toBe('previous\n')
        expect(entryNames)
          .toEqual(['resolved.json'])
      })
    })
  })
})
