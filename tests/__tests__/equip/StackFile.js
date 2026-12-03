import path from 'node:path'

import StackFile from '../../../lib/equip/StackFile.js'
import JsonFile from '../../../lib/equip/JsonFile.js'
import ValueValidator from '../../../lib/equip/ValueValidator.js'

describe('StackFile', () => {
  describe('constructor', () => {
    describe('should keep property', () => {
      describe('#jsonFile', () => {
        const cases = [
          {
            input: {
              jsonFile: JsonFile.create({
                filePath: '/tmp/alpha-0001/hora.stack.json',
              }),
            },
          },
          {
            input: {
              jsonFile: JsonFile.create({
                filePath: '/tmp/beta-0002/hora.stack.json',
              }),
            },
          },
        ]

        test.each(cases)('filePath: $input.jsonFile.filePath', ({ input }) => {
          const stackFile = new StackFile(input)

          expect(stackFile)
            .toHaveProperty('jsonFile', input.jsonFile)
        })
      })
    })
  })
})

describe('StackFile', () => {
  describe('.create()', () => {
    describe('should be an instance of own class', () => {
      const cases = [
        {
          input: {
            workingDirectoryPath: '/tmp/alpha-0001',
          },
        },
        {
          input: {
            workingDirectoryPath: '/tmp/beta-0002',
          },
        },
      ]

      test.each(cases)('workingDirectoryPath: $input.workingDirectoryPath', ({ input }) => {
        const received = StackFile.create(input)

        expect(received)
          .toBeInstanceOf(StackFile)
      })
    })

    describe('should call constructor', () => {
      const cases = [
        {
          input: {
            workingDirectoryPath: '/tmp/alpha-0001',
          },
          tally: {
            jsonFile: expect.any(JsonFile),
          },
        },
        {
          input: {
            workingDirectoryPath: '/tmp/beta-0002',
          },
          tally: {
            jsonFile: expect.any(JsonFile),
          },
        },
      ]

      test.each(cases)('workingDirectoryPath: $input.workingDirectoryPath', ({ input, tally }) => {
        const SpyClass = constructorSpy.spyOn(StackFile)

        SpyClass.create(input)

        expect(SpyClass.__spy__)
          .toHaveBeenCalledWith(tally)
      })
    })

    describe('should read the stack file of the working directory', () => {
      const cases = [
        {
          input: {
            workingDirectoryPath: '/tmp/alpha-0001',
          },
          expected: '/tmp/alpha-0001/hora.stack.json',
        },
        {
          input: {
            workingDirectoryPath: '/tmp/beta-0002',
          },
          expected: '/tmp/beta-0002/hora.stack.json',
        },
      ]

      test.each(cases)('workingDirectoryPath: $input.workingDirectoryPath', ({ input, expected }) => {
        const stackFile = StackFile.create(input)

        const received = stackFile.jsonFile.filePath

        expect(received)
          .toBe(expected)
      })
    })
  })
})

describe('StackFile', () => {
  describe('.get:path', () => {
    describe('when called as is', () => {
      test('should be fixed value', () => {
        const received = StackFile.path

        expect(received)
          .toBe(path) // same reference
      })
    })
  })
})

describe('StackFile', () => {
  describe('.get:JsonFileCtor', () => {
    describe('when called as is', () => {
      test('should be fixed value', () => {
        const received = StackFile.JsonFileCtor

        expect(received)
          .toBe(JsonFile) // same reference
      })
    })
  })
})

describe('StackFile', () => {
  describe('.get:ValueValidatorCtor', () => {
    describe('when called as is', () => {
      test('should be fixed value', () => {
        const received = StackFile.ValueValidatorCtor

        expect(received)
          .toBe(ValueValidator) // same reference
      })
    })
  })
})

describe('StackFile', () => {
  describe('.get:keyCheckHash', () => {
    describe('when called as is', () => {
      test('should hold a check for every key of the file', () => {
        const received = StackFile.keyCheckHash

        expect(received)
          .toEqual({
            schemaVersion: expect.any(Function),
            topology: expect.any(Function),
            backend: expect.any(Function),
            frontends: expect.any(Function),
            defaultProtocol: expect.any(Function),
            layout: expect.any(Function),
          })
      })
    })
  })
})

describe('StackFile', () => {
  describe('.createJsonFile()', () => {
    describe('should create the file of the path', () => {
      const cases = [
        {
          input: {
            filePath: '/tmp/alpha-0001/hora.stack.json',
          },
        },
        {
          input: {
            filePath: '/tmp/beta-0002/hora.stack.json',
          },
        },
      ]

      test.each(cases)('filePath: $input.filePath', ({ input }) => {
        const received = StackFile.createJsonFile(input)

        expect(received)
          .toStrictEqual(JsonFile.create(input))
      })
    })
  })
})

describe('StackFile', () => {
  describe('.createValueValidator()', () => {
    describe('should create the validator of the value', () => {
      const cases = [
        {
          input: {
            value: 'alpha-0001',
          },
        },
        {
          input: {
            value: ['beta-0002'],
          },
        },
      ]

      test.each(cases)('value: $input.value', ({ input }) => {
        const received = StackFile.createValueValidator(input)

        expect(received)
          .toStrictEqual(ValueValidator.create(input))
      })
    })
  })
})

describe('StackFile', () => {
  describe('#get:Ctor', () => {
    class AlphaStackFile extends StackFile {}

    class BetaStackFile extends StackFile {}

    describe('should be constructor of instance', () => {
      const cases = [
        {
          input: {
            StackFileCtor: StackFile,
          },
          expected: StackFile,
        },
        {
          input: {
            StackFileCtor: AlphaStackFile,
          },
          expected: AlphaStackFile,
        },
        {
          input: {
            StackFileCtor: BetaStackFile,
          },
          expected: BetaStackFile,
        },
      ]

      test.each(cases)('StackFileCtor: $input.StackFileCtor.name', ({ input, expected }) => {
        const stackFile = input.StackFileCtor.create({
          workingDirectoryPath: '/tmp/alpha-0001',
        })

        const received = stackFile.Ctor

        expect(received)
          .toBe(expected)
      })
    })
  })
})

describe('StackFile', () => {
  describe('#readStack()', () => {
    const validHash = {
      schemaVersion: 1,
      topology: 'spa',
      backend: 'acme-api',
      frontends: ['acme-web'],
      defaultProtocol: 'graphql@1',
      layout: 'multi-repo',
    }

    describe('should return nothing and no problem without the file', () => {
      test('should be null content and empty problems', () => {
        const stackFile = new StackFile({
          jsonFile: {
            isPresent: () => false,
          },
        })

        const received = stackFile.readStack()

        expect(received)
          .toEqual({
            hash: null,
            problems: [],
          })
      })
    })

    describe('should return the content of a valid file', () => {
      test('should be the content and empty problems', () => {
        const stackFile = new StackFile({
          jsonFile: {
            isPresent: () => true,
            loadContent: () => ({ hash: validHash, isReadable: true }),
          },
        })

        const received = stackFile.readStack()

        expect(received)
          .toEqual({
            hash: validHash,
            problems: [],
          })
      })
    })

    describe('should name what breaks of a present file', () => {
      const cases = [
        {
          input: {
            hash: null,
            isReadable: false,
          },
          expected: ['hora.stack.json is not valid JSON'],
        },
        {
          input: {
            hash: [],
            isReadable: true,
          },
          expected: ['hora.stack.json is not an object'],
        },
        {
          input: {
            hash: {
              ...validHash,
              layout: 'tree',
            },
            isReadable: true,
          },
          expected: ['hora.stack.json has an invalid layout'],
        },
      ]

      test.each(cases)('expected: $expected', ({ input, expected }) => {
        const stackFile = new StackFile({
          jsonFile: {
            isPresent: () => true,
            loadContent: () => input,
          },
        })

        const received = stackFile.readStack()

        expect(received)
          .toEqual({
            hash: null,
            problems: expected,
          })
      })
    })
  })
})

describe('StackFile', () => {
  describe('#readPresentStack()', () => {
    describe('should read the file that exists', () => {
      const cases = [
        {
          input: {
            hash: null,
            isReadable: false,
          },
          expected: {
            hash: null,
            problems: ['hora.stack.json is not valid JSON'],
          },
        },
        {
          input: {
            hash: 'text-0001',
            isReadable: true,
          },
          expected: {
            hash: null,
            problems: ['hora.stack.json is not an object'],
          },
        },
      ]

      test.each(cases)('hash: $input.hash, isReadable: $input.isReadable', ({ input, expected }) => {
        const stackFile = new StackFile({
          jsonFile: {
            loadContent: () => input,
          },
        })

        const received = stackFile.readPresentStack()

        expect(received)
          .toEqual(expected)
      })
    })
  })
})

describe('StackFile', () => {
  describe('#checkStack()', () => {
    describe('should keep the content only without a problem', () => {
      const cases = [
        {
          input: {
            hash: {
              schemaVersion: 1,
              topology: 'spa',
              backend: 'acme-api',
              frontends: ['acme-web'],
              defaultProtocol: 'graphql@1',
              layout: 'monorepo',
            },
          },
          expected: {
            hash: {
              schemaVersion: 1,
              topology: 'spa',
              backend: 'acme-api',
              frontends: ['acme-web'],
              defaultProtocol: 'graphql@1',
              layout: 'monorepo',
            },
            problems: [],
          },
        },
        {
          input: {
            hash: {
              schemaVersion: 2,
            },
          },
          expected: {
            hash: null,
            problems: [
              'hora.stack.json lacks topology',
              'hora.stack.json lacks backend',
              'hora.stack.json lacks frontends',
              'hora.stack.json lacks defaultProtocol',
              'hora.stack.json lacks layout',
              'hora.stack.json has an invalid schemaVersion',
            ],
          },
        },
      ]

      test.each(cases)('hash: $input.hash', ({ input, expected }) => {
        const stackFile = StackFile.create({
          workingDirectoryPath: '/tmp/alpha-0001',
        })

        const received = stackFile.checkStack(input)

        expect(received)
          .toEqual(expected)
      })
    })
  })
})

describe('StackFile', () => {
  describe('#collectProblems()', () => {
    describe('should name what the content breaks', () => {
      const cases = [
        {
          input: {
            hash: [],
          },
          expected: ['hora.stack.json is not an object'],
        },
        {
          input: {
            hash: null,
          },
          expected: ['hora.stack.json is not an object'],
        },
        {
          input: {
            hash: {
              schemaVersion: 1,
              topology: 'spa',
              backend: 'Acme',
              frontends: ['acme-web'],
              defaultProtocol: 'graphql@1',
              layout: 'multi-repo',
            },
          },
          expected: ['hora.stack.json has an invalid backend'],
        },
      ]

      test.each(cases)('expected: $expected', ({ input, expected }) => {
        const stackFile = StackFile.create({
          workingDirectoryPath: '/tmp/alpha-0001',
        })

        const received = stackFile.collectProblems(input)

        expect(received)
          .toEqual(expected)
      })
    })
  })
})

describe('StackFile', () => {
  describe('#collectObjectProblems()', () => {
    const validHash = {
      schemaVersion: 1,
      topology: 'spa',
      backend: 'acme-api',
      frontends: ['acme-web'],
      defaultProtocol: 'graphql@1',
      layout: 'multi-repo',
    }

    describe('should name what the object breaks', () => {
      const cases = [
        {
          override: {},
          expected: [],
        },
        {
          override: {
            schemaVersion: 2,
          },
          expected: ['hora.stack.json has an invalid schemaVersion'],
        },
        {
          override: {
            topology: 'mpa',
          },
          expected: ['hora.stack.json has an invalid topology'],
        },
        {
          override: {
            frontends: [],
          },
          expected: ['hora.stack.json has an invalid frontends'],
        },
        {
          override: {
            frontends: ['acme-web', 'acme-web'],
          },
          expected: ['hora.stack.json has an invalid frontends'],
        },
        {
          override: {
            defaultProtocol: 'graphql',
          },
          expected: ['hora.stack.json has an invalid defaultProtocol'],
        },
        {
          override: {
            extra: true,
          },
          expected: ['hora.stack.json has the unknown key extra'],
        },
      ]

      test.each(cases)('override: $override', ({ override, expected }) => {
        const stackFile = StackFile.create({
          workingDirectoryPath: '/tmp/alpha-0001',
        })

        const received = stackFile.collectObjectProblems({
          hash: {
            ...validHash,
            ...override,
          },
        })

        expect(received)
          .toEqual(expected)
      })
    })
  })
})

describe('StackFile', () => {
  describe('#collectKeyProblem()', () => {
    describe('should collect what one key breaks', () => {
      const cases = [
        {
          input: {
            key: 'backend',
            value: 'acme-api',
          },
          expected: [],
        },
        {
          input: {
            key: 'backend',
            value: 'Acme',
          },
          expected: ['has an invalid backend'],
        },
        {
          input: {
            key: 'extra',
            value: 'acme-api',
          },
          expected: ['has the unknown key extra'],
        },
      ]

      test.each(cases)('key: $input.key, value: $input.value', ({ input, expected }) => {
        const stackFile = StackFile.create({
          workingDirectoryPath: '/tmp/alpha-0001',
        })

        const received = stackFile.collectKeyProblem({
          checkHash: StackFile.keyCheckHash,
          key: input.key,
          value: input.value,
        })

        expect(received)
          .toEqual(expected)
      })
    })
  })
})
