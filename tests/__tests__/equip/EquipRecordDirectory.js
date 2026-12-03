import fs from 'node:fs'
import os from 'node:os'
import path from 'node:path'

import EquipRecordDirectory from '../../../lib/equip/EquipRecordDirectory.js'
import JsonFile from '../../../lib/equip/JsonFile.js'

describe('EquipRecordDirectory', () => {
  describe('constructor', () => {
    describe('should keep property', () => {
      describe('#recordHash', () => {
        const cases = [
          {
            input: {
              recordHash: {
                pack: {
                  version: '1.0.0',
                },
              },
            },
            expected: {
              pack: {
                version: '1.0.0',
              },
            },
          },
          {
            input: {
              recordHash: {},
            },
            expected: {},
          },
        ]

        test.each(cases)('recordHash: $input.recordHash', ({ input, expected }) => {
          const directory = new EquipRecordDirectory(input)

          expect(directory)
            .toHaveProperty('recordHash', expected)
        })
      })
    })
  })
})

describe('EquipRecordDirectory', () => {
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
        jest.spyOn(EquipRecordDirectory, 'loadRecordHash')
          .mockReturnValue({})

        const received = EquipRecordDirectory.create(input)

        expect(received)
          .toBeInstanceOf(EquipRecordDirectory)
      })
    })

    describe('should call constructor', () => {
      const cases = [
        {
          input: {
            workingDirectoryPath: '/tmp/acme',
            recordHash: {
              pack: {
                version: '1.0.0',
              },
            },
          },
          tally: {
            recordHash: {
              pack: {
                version: '1.0.0',
              },
            },
          },
        },
        {
          input: {
            workingDirectoryPath: '/tmp/sample-app',
            recordHash: {},
          },
          tally: {
            recordHash: {},
          },
        },
      ]

      test.each(cases)('workingDirectoryPath: $input.workingDirectoryPath', ({ input, tally }) => {
        jest.spyOn(EquipRecordDirectory, 'loadRecordHash')
          .mockReturnValue(input.recordHash)

        const SpyClass = constructorSpy.spyOn(EquipRecordDirectory)

        SpyClass.create({
          workingDirectoryPath: input.workingDirectoryPath,
        })

        expect(SpyClass.__spy__)
          .toHaveBeenCalledWith(tally)
      })
    })

    describe('should load the records below the record directory of the working directory', () => {
      const cases = [
        {
          input: {
            workingDirectoryPath: '/tmp/acme',
          },
          expected: {
            directoryPath: '/tmp/acme/.hora',
          },
        },
        {
          input: {
            workingDirectoryPath: '/tmp/sample-app',
          },
          expected: {
            directoryPath: '/tmp/sample-app/.hora',
          },
        },
      ]

      test.each(cases)('workingDirectoryPath: $input.workingDirectoryPath', ({ input, expected }) => {
        jest.spyOn(EquipRecordDirectory, 'loadRecordHash')
          .mockImplementation(params => params)

        const directory = EquipRecordDirectory.create(input)

        expect(directory)
          .toHaveProperty('recordHash', expected)
      })
    })

    describe('when the records are on the file system', () => {
      const cases = [
        {
          input: {
            writtenName: 'pack.json',
            text: '{"version":"1.0.0"}',
          },
          expected: {
            pack: {
              version: '1.0.0',
            },
          },
        },
        {
          input: {
            writtenName: 'pack.json',
            text: '{broken',
          },
          expected: {
            pack: null,
          },
        },
      ]

      test.each(cases)('writtenName: $input.writtenName, text: $input.text', ({ input, expected }) => {
        const workPath = fs.mkdtempSync(`${os.tmpdir()}/hora-records-`)

        fs.mkdirSync(`${workPath}/.hora`)
        fs.writeFileSync(
          `${workPath}/.hora/${input.writtenName}`,
          input.text
        )

        const directory = EquipRecordDirectory.create({
          workingDirectoryPath: workPath,
        })

        fs.rmSync(
          workPath,
          { recursive: true }
        )

        expect(directory)
          .toHaveProperty('recordHash', expected)
      })

      test('should hold no record without a record directory', () => {
        const workPath = fs.mkdtempSync(`${os.tmpdir()}/hora-records-`)

        const directory = EquipRecordDirectory.create({
          workingDirectoryPath: workPath,
        })

        fs.rmSync(
          workPath,
          { recursive: true }
        )

        expect(directory)
          .toHaveProperty('recordHash', {})
      })
    })
  })
})

describe('EquipRecordDirectory', () => {
  describe('.get:fs', () => {
    describe('when called as is', () => {
      test('should be fixed value', () => {
        const received = EquipRecordDirectory.fs

        expect(received)
          .toBe(fs) // same reference
      })
    })
  })
})

describe('EquipRecordDirectory', () => {
  describe('.get:path', () => {
    describe('when called as is', () => {
      test('should be fixed value', () => {
        const received = EquipRecordDirectory.path

        expect(received)
          .toBe(path) // same reference
      })
    })
  })
})

describe('EquipRecordDirectory', () => {
  describe('.get:JsonFileCtor', () => {
    describe('when called as is', () => {
      test('should be fixed value', () => {
        const received = EquipRecordDirectory.JsonFileCtor

        expect(received)
          .toBe(JsonFile) // same reference
      })
    })
  })
})

describe('EquipRecordDirectory', () => {
  describe('.createJsonFile()', () => {
    describe('should create the JSON file of the path', () => {
      const cases = [
        {
          input: {
            filePath: '/tmp/acme/.hora/pack.json',
          },
        },
        {
          input: {
            filePath: '/tmp/sample-app/.hora/other.json',
          },
        },
      ]

      test.each(cases)('filePath: $input.filePath', ({ input }) => {
        const received = EquipRecordDirectory.createJsonFile(input)

        expect(received)
          .toBeInstanceOf(JsonFile)
        expect(received)
          .toHaveProperty('filePath', input.filePath)
      })
    })
  })
})

describe('EquipRecordDirectory', () => {
  describe('.loadRecordHash()', () => {
    describe('should load every JSON record by record name', () => {
      const cases = [
        {
          input: {
            directoryPath: '/repo/.hora',
            fileNames: ['pack.json', 'notes.txt', 'core.json'],
          },
          expected: {
            'pack.json': 9,
            'core.json': 9,
          },
        },
        {
          input: {
            directoryPath: '/repo/.hora',
            fileNames: [],
          },
          expected: {},
        },
      ]

      test.each(cases)('fileNames: $input.fileNames', ({ input, expected }) => {
        jest.spyOn(EquipRecordDirectory, 'fs', 'get')
          .mockReturnValue({
            existsSync: () => true,
            readdirSync: () => input.fileNames,
          })
        jest.spyOn(EquipRecordDirectory, 'loadRecordEntry')
          .mockImplementation(({ fileName }) => [fileName, fileName.length])

        const received = EquipRecordDirectory.loadRecordHash({
          directoryPath: input.directoryPath,
        })

        expect(received)
          .toEqual(expected)
      })
    })

    describe('when the directory is absent', () => {
      test('should be an empty record hash', () => {
        jest.spyOn(EquipRecordDirectory, 'fs', 'get')
          .mockReturnValue({
            existsSync: () => false,
          })

        const received = EquipRecordDirectory.loadRecordHash({
          directoryPath: '/repo/.hora',
        })

        expect(received)
          .toEqual({})
      })
    })
  })
})

describe('EquipRecordDirectory', () => {
  describe('.loadRecordEntry()', () => {
    describe('should load the record name and the content of the file', () => {
      const cases = [
        {
          input: {
            directoryPath: '/repo/.hora',
            fileName: 'pack.json',
            loadedContent: {
              hash: {
                version: '1.0.0',
              },
              isReadable: true,
            },
          },
          expected: [
            'pack',
            {
              version: '1.0.0',
            },
          ],
        },
        {
          input: {
            directoryPath: '/repo/.hora',
            fileName: 'equip-core.json',
            loadedContent: {
              hash: null,
              isReadable: false,
            },
          },
          expected: ['equip-core', null],
        },
      ]

      test.each(cases)('fileName: $input.fileName', ({ input, expected }) => {
        jest.spyOn(EquipRecordDirectory, 'createJsonFile')
          .mockReturnValue({
            loadContent: () => input.loadedContent,
          })

        const received = EquipRecordDirectory.loadRecordEntry({
          directoryPath: input.directoryPath,
          fileName: input.fileName,
        })

        expect(received)
          .toEqual(expected)
      })
    })

    describe('should create the JSON file below the directory', () => {
      const cases = [
        {
          input: {
            directoryPath: '/repo/.hora',
            fileName: 'pack.json',
          },
          expected: ['pack', '/repo/.hora/pack.json'],
        },
      ]

      test.each(cases)('directoryPath: $input.directoryPath, fileName: $input.fileName', ({ input, expected }) => {
        jest.spyOn(EquipRecordDirectory, 'createJsonFile')
          .mockImplementation(({ filePath }) => ({
            loadContent: () => ({
              hash: filePath,
            }),
          }))

        const received = EquipRecordDirectory.loadRecordEntry(input)

        expect(received)
          .toEqual(expected)
      })
    })
  })
})

describe('EquipRecordDirectory', () => {
  describe('.pickStrings()', () => {
    describe('should pick the strings of a list', () => {
      const cases = [
        {
          input: {
            value: ['a', 'b'],
          },
          expected: ['a', 'b'],
        },
        {
          input: {
            value: ['a', 1, null, 'b'],
          },
          expected: ['a', 'b'],
        },
        {
          input: {
            value: 'a',
          },
          expected: [],
        },
        {
          input: {
            value: null,
          },
          expected: [],
        },
      ]

      test.each(cases)('value: $input.value', ({ input, expected }) => {
        const received = EquipRecordDirectory.pickStrings(input)

        expect(received)
          .toEqual(expected)
      })
    })
  })
})

describe('EquipRecordDirectory', () => {
  describe('#get:Ctor', () => {
    class AlphaEquipRecordDirectory extends EquipRecordDirectory {}

    class BetaEquipRecordDirectory extends EquipRecordDirectory {}

    describe('should be constructor of instance', () => {
      const cases = [
        {
          input: {
            DirectoryCtor: EquipRecordDirectory,
          },
          expected: EquipRecordDirectory,
        },
        {
          input: {
            DirectoryCtor: AlphaEquipRecordDirectory,
          },
          expected: AlphaEquipRecordDirectory,
        },
        {
          input: {
            DirectoryCtor: BetaEquipRecordDirectory,
          },
          expected: BetaEquipRecordDirectory,
        },
      ]

      test.each(cases)('DirectoryCtor: $input.DirectoryCtor.name', ({ input, expected }) => {
        const directory = new input.DirectoryCtor({
          recordHash: {},
        })

        const received = directory.Ctor

        expect(received)
          .toBe(expected)
      })
    })
  })
})

describe('EquipRecordDirectory', () => {
  describe('#collectNames()', () => {
    describe('should collect the names every installation of the record wrote', () => {
      const cases = [
        {
          input: {
            recordHash: {
              pack: {
                installations: {
                  first: {
                    skillNames: ['x', 'y'],
                  },
                  second: {
                    entryNames: ['z'],
                  },
                },
              },
            },
            recordName: 'pack',
          },
          expected: ['x', 'y', 'z'],
        },
        {
          input: {
            recordHash: {
              pack: {
                installations: {
                  first: {
                    skillNames: ['x', 1],
                    entryNames: 'z',
                  },
                },
              },
            },
            recordName: 'pack',
          },
          expected: ['x'],
        },
        {
          input: {
            recordHash: {
              pack: {
                installations: {},
              },
            },
            recordName: 'pack',
          },
          expected: [],
        },
        {
          input: {
            recordHash: {
              pack: {
                installations: null,
              },
            },
            recordName: 'pack',
          },
          expected: [],
        },
        {
          input: {
            recordHash: {
              pack: null,
            },
            recordName: 'pack',
          },
          expected: [],
        },
        {
          input: {
            recordHash: {
              pack: {
                installations: {
                  first: {
                    skillNames: ['x'],
                  },
                },
              },
            },
            recordName: 'other',
          },
          expected: [],
        },
      ]

      test.each(cases)('recordHash: $input.recordHash, recordName: $input.recordName', ({ input, expected }) => {
        const directory = new EquipRecordDirectory({
          recordHash: input.recordHash,
        })

        const received = directory.collectNames({
          recordName: input.recordName,
        })

        expect(received)
          .toEqual(expected)
      })
    })
  })
})

describe('EquipRecordDirectory', () => {
  describe('#readRecordedVersion()', () => {
    describe('should read the version of the record, or null when it names none', () => {
      const cases = [
        {
          input: {
            recordHash: {
              pack: {
                version: '1.0.0',
              },
            },
            recordName: 'pack',
          },
          expected: '1.0.0',
        },
        {
          input: {
            recordHash: {
              pack: {
                version: 1,
              },
            },
            recordName: 'pack',
          },
          expected: null,
        },
        {
          input: {
            recordHash: {
              pack: {},
            },
            recordName: 'pack',
          },
          expected: null,
        },
      ]

      test.each(cases)('recordHash: $input.recordHash, recordName: $input.recordName', ({ input, expected }) => {
        const directory = new EquipRecordDirectory({
          recordHash: input.recordHash,
        })

        const received = directory.readRecordedVersion({
          recordName: input.recordName,
        })

        expect(received)
          .toBe(expected)
      })
    })
  })
})

describe('EquipRecordDirectory', () => {
  describe('#collectAllNames()', () => {
    describe('should gather the names of every record and installation', () => {
      const cases = [
        {
          input: {
            recordHash: {
              'equip-core': {
                installations: {
                  first: {
                    entryNames: ['hora'],
                  },
                },
              },
              pack: {
                installations: {
                  first: {
                    skillNames: ['x', 'y'],
                  },
                  second: {
                    skillNames: ['z'],
                  },
                },
              },
            },
          },
          expected: ['hora', 'x', 'y', 'z'],
        },
      ]

      test.each(cases)('recordHash: $input.recordHash', ({ input, expected }) => {
        const directory = new EquipRecordDirectory({
          recordHash: input.recordHash,
        })

        const received = directory.collectAllNames()
          .toSorted()

        expect(received)
          .toEqual(expected)
      })
    })
  })
})

describe('EquipRecordDirectory', () => {
  describe('#isEquipped()', () => {
    describe('should tell whether the record names at least one entry', () => {
      const cases = [
        {
          input: {
            recordHash: {
              pack: {
                installations: {
                  first: {
                    skillNames: ['a'],
                  },
                },
              },
            },
            recordName: 'pack',
          },
          expected: true,
        },
        {
          input: {
            recordHash: {
              pack: {
                installations: {
                  first: {
                    entryNames: ['a'],
                  },
                },
              },
            },
            recordName: 'pack',
          },
          expected: true,
        },
        {
          input: {
            recordHash: {
              pack: {
                installations: {
                  first: {
                    skillNames: [],
                  },
                },
              },
            },
            recordName: 'pack',
          },
          expected: false,
        },
        {
          input: {
            recordHash: {
              pack: {
                installations: {},
              },
            },
            recordName: 'pack',
          },
          expected: false,
        },
        {
          input: {
            recordHash: {
              pack: {
                installations: null,
              },
            },
            recordName: 'pack',
          },
          expected: false,
        },
        {
          input: {
            recordHash: {
              pack: {
                installations: {
                  first: {
                    skillNames: 'a',
                  },
                },
              },
            },
            recordName: 'pack',
          },
          expected: false,
        },
        {
          input: {
            recordHash: {
              other: {
                installations: {
                  first: {
                    skillNames: ['a'],
                  },
                },
              },
            },
            recordName: 'pack',
          },
          expected: false,
        },
      ]

      test.each(cases)('recordHash: $input.recordHash, recordName: $input.recordName', ({ input, expected }) => {
        const directory = new EquipRecordDirectory({
          recordHash: input.recordHash,
        })

        const received = directory.isEquipped({
          recordName: input.recordName,
        })

        expect(received)
          .toBe(expected)
      })
    })
  })
})
