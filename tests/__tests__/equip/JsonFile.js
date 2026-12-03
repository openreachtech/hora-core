import fs from 'node:fs'
import os from 'node:os'

import JsonFile from '../../../lib/equip/JsonFile.js'

describe('JsonFile', () => {
  describe('constructor', () => {
    describe('should keep property', () => {
      describe('#filePath', () => {
        const cases = [
          {
            input: {
              filePath: '/tmp/acme/sample.json',
            },
            expected: '/tmp/acme/sample.json',
          },
          {
            input: {
              filePath: 'relative/other.json',
            },
            expected: 'relative/other.json',
          },
        ]

        test.each(cases)('filePath: $input.filePath', ({ input, expected }) => {
          const jsonFile = new JsonFile(input)

          expect(jsonFile)
            .toHaveProperty('filePath', expected)
        })
      })
    })
  })
})

describe('JsonFile', () => {
  describe('.create()', () => {
    describe('should be an instance of own class', () => {
      const cases = [
        {
          input: {
            filePath: '/tmp/acme/sample.json',
          },
        },
        {
          input: {
            filePath: 'relative/other.json',
          },
        },
      ]

      test.each(cases)('filePath: $input.filePath', ({ input }) => {
        const received = JsonFile.create(input)

        expect(received)
          .toBeInstanceOf(JsonFile)
      })
    })

    describe('should call constructor', () => {
      const cases = [
        {
          tally: {
            filePath: '/tmp/acme/sample.json',
          },
        },
        {
          tally: {
            filePath: 'relative/other.json',
          },
        },
      ]

      test.each(cases)('filePath: $tally.filePath', ({ tally }) => {
        const SpyClass = constructorSpy.spyOn(JsonFile)

        SpyClass.create(tally)

        expect(SpyClass.__spy__)
          .toHaveBeenCalledWith(tally)
      })
    })
  })
})

describe('JsonFile', () => {
  describe('.get:fs', () => {
    describe('when called as is', () => {
      test('should be fixed value', () => {
        const received = JsonFile.fs

        expect(received)
          .toBe(fs) // same reference
      })
    })
  })
})

describe('JsonFile', () => {
  describe('#get:Ctor', () => {
    class AlphaJsonFile extends JsonFile {}

    class BetaJsonFile extends JsonFile {}

    describe('should be constructor of instance', () => {
      const cases = [
        {
          input: {
            FileCtor: JsonFile,
          },
          expected: JsonFile,
        },
        {
          input: {
            FileCtor: AlphaJsonFile,
          },
          expected: AlphaJsonFile,
        },
        {
          input: {
            FileCtor: BetaJsonFile,
          },
          expected: BetaJsonFile,
        },
      ]

      test.each(cases)('FileCtor: $input.FileCtor.name', ({ input, expected }) => {
        const jsonFile = input.FileCtor.create({
          filePath: '/tmp/acme/sample.json',
        })

        const received = jsonFile.Ctor

        expect(received)
          .toBe(expected)
      })
    })
  })
})

describe('JsonFile', () => {
  describe('#isPresent()', () => {
    describe('should tell whether the file exists', () => {
      const cases = [
        {
          input: {
            writtenName: 'sample.json',
            checkedName: 'sample.json',
          },
          expected: true,
        },
        {
          input: {
            writtenName: 'sample.json',
            checkedName: 'absent.json',
          },
          expected: false,
        },
      ]

      test.each(cases)('writtenName: $input.writtenName, checkedName: $input.checkedName', ({ input, expected }) => {
        const directoryPath = fs.mkdtempSync(`${os.tmpdir()}/hora-json-file-`)

        fs.writeFileSync(
          `${directoryPath}/${input.writtenName}`,
          ''
        )

        const jsonFile = JsonFile.create({
          filePath: `${directoryPath}/${input.checkedName}`,
        })

        const received = jsonFile.isPresent()

        fs.rmSync(
          directoryPath,
          { recursive: true }
        )

        expect(received)
          .toBe(expected)
      })
    })
  })
})

describe('JsonFile', () => {
  describe('#loadContent()', () => {
    describe('should load the parsed content and whether it could be read', () => {
      const cases = [
        {
          input: {
            text: '{"key":1}',
            loadedName: 'sample.json',
          },
          expected: {
            hash: {
              key: 1,
            },
            isReadable: true,
          },
        },
        {
          input: {
            text: 'null',
            loadedName: 'sample.json',
          },
          expected: {
            hash: null,
            isReadable: true,
          },
        },
        {
          input: {
            text: '{broken',
            loadedName: 'sample.json',
          },
          expected: {
            hash: null,
            isReadable: false,
          },
        },
        {
          input: {
            text: '',
            loadedName: 'sample.json',
          },
          expected: {
            hash: null,
            isReadable: false,
          },
        },
        {
          input: {
            text: '{"key":1}',
            loadedName: 'absent.json',
          },
          expected: {
            hash: null,
            isReadable: false,
          },
        },
      ]

      test.each(cases)('text: $input.text, loadedName: $input.loadedName', ({ input, expected }) => {
        const directoryPath = fs.mkdtempSync(`${os.tmpdir()}/hora-json-file-`)

        fs.writeFileSync(
          `${directoryPath}/sample.json`,
          input.text
        )

        const jsonFile = JsonFile.create({
          filePath: `${directoryPath}/${input.loadedName}`,
        })

        const received = jsonFile.loadContent()

        fs.rmSync(
          directoryPath,
          { recursive: true }
        )

        expect(received)
          .toEqual(expected)
      })
    })
  })
})
