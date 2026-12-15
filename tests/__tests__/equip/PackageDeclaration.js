import PackageDeclaration from '../../../lib/equip/PackageDeclaration.js'
import ValueValidator from '../../../lib/equip/ValueValidator.js'
import VersionRange from '../../../lib/equip/VersionRange.js'

describe('PackageDeclaration', () => {
  describe('constructor', () => {
    describe('should keep property', () => {
      describe('#hash', () => {
        const cases = [
          {
            input: {
              hash: { kind: 'alpha-0001' },
            },
          },
          {
            input: {
              hash: null,
            },
          },
        ]

        test.each(cases)('hash: $input.hash', ({ input }) => {
          const declaration = new PackageDeclaration(input)

          expect(declaration)
            .toHaveProperty('hash', input.hash)
        })
      })
    })
  })
})

describe('PackageDeclaration', () => {
  describe('.create()', () => {
    describe('should be an instance of own class', () => {
      const cases = [
        {
          input: {
            hash: { kind: 'alpha-0001' },
          },
        },
        {
          input: {
            hash: [],
          },
        },
      ]

      test.each(cases)('hash: $input.hash', ({ input }) => {
        const received = PackageDeclaration.create(input)

        expect(received)
          .toBeInstanceOf(PackageDeclaration)
      })
    })

    describe('should call constructor', () => {
      const cases = [
        {
          tally: {
            hash: { kind: 'alpha-0001' },
          },
        },
        {
          tally: {
            hash: [],
          },
        },
      ]

      test.each(cases)('hash: $tally.hash', ({ tally }) => {
        const SpyClass = constructorSpy.spyOn(PackageDeclaration)

        SpyClass.create(tally)

        expect(SpyClass.__spy__)
          .toHaveBeenCalledWith(tally)
      })
    })
  })
})

describe('PackageDeclaration', () => {
  describe('.get:ValueValidatorCtor', () => {
    describe('when called as is', () => {
      test('should be fixed value', () => {
        const received = PackageDeclaration.ValueValidatorCtor

        expect(received)
          .toBe(ValueValidator) // same reference
      })
    })
  })
})

describe('PackageDeclaration', () => {
  describe('.get:VersionRangeCtor', () => {
    describe('when called as is', () => {
      test('should be fixed value', () => {
        const received = PackageDeclaration.VersionRangeCtor

        expect(received)
          .toBe(VersionRange) // same reference
      })
    })
  })
})

describe('PackageDeclaration', () => {
  describe('.get:commonKeys', () => {
    describe('when called as is', () => {
      test('should be fixed value', () => {
        const received = PackageDeclaration.commonKeys

        expect(received)
          .toEqual([
            'schemaVersion',
            'kind',
            'horaKit',
          ])
      })
    })
  })
})

describe('PackageDeclaration', () => {
  describe('.get:requiresKeys', () => {
    describe('when called as is', () => {
      test('should be fixed value', () => {
        const received = PackageDeclaration.requiresKeys

        expect(received)
          .toEqual([
            'datastores',
            'jobs',
          ])
      })
    })
  })
})

describe('PackageDeclaration', () => {
  describe('.get:requiredKeyHash', () => {
    describe('when called as is', () => {
      test('should be fixed value', () => {
        const received = PackageDeclaration.requiredKeyHash

        expect(received)
          .toEqual({
            origin: ['name', 'role', 'language', 'template', 'horaKit'],
            protocol: ['protocols', 'skillProtocols'],
            language: ['language'],
            principles: ['skillLanguages'],
          })
      })
    })
  })
})

describe('PackageDeclaration', () => {
  describe('.get:kindCheckHash', () => {
    describe('when called as is', () => {
      test('should hold the checks of every kind', () => {
        const received = PackageDeclaration.kindCheckHash

        expect(received)
          .toMatchObject({
            origin: { name: expect.any(Function), template: expect.any(Function) },
            protocol: { protocols: expect.any(Function) },
            language: { language: expect.any(Function) },
            principles: { skillLanguages: expect.any(Function) },
          })
      })
    })
  })
})

describe('PackageDeclaration', () => {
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
        const received = PackageDeclaration.createValueValidator(input)

        expect(received)
          .toStrictEqual(ValueValidator.create(input))
      })
    })
  })
})

describe('PackageDeclaration', () => {
  describe('.createVersionRange()', () => {
    describe('should create the range of the text', () => {
      const cases = [
        {
          input: {
            text: '>=1.0.0 <2.0.0',
          },
        },
        {
          input: {
            text: '>=0.1.0',
          },
        },
      ]

      test.each(cases)('text: $input.text', ({ input }) => {
        const received = PackageDeclaration.createVersionRange(input)

        expect(received)
          .toStrictEqual(VersionRange.create(input))
      })
    })
  })
})

describe('PackageDeclaration', () => {
  describe('.isTemplate()', () => {
    describe('should tell whether the value is a template or null', () => {
      const cases = [
        {
          input: { value: null },
          expected: true,
        },
        {
          input: { value: { repository: 'acme/api-template', tags: '>=1.0.0 <2.0.0' } },
          expected: true,
        },
        {
          input: { value: { repository: 'acme/api-template' } },
          expected: false,
        },
        {
          input: { value: 'acme/api-template' },
          expected: false,
        },
      ]

      test.each(cases)('value: $input.value', ({ input, expected }) => {
        const validator = ValueValidator.create(input)

        const received = PackageDeclaration.isTemplate({ validator })

        expect(received)
          .toBe(expected)
      })
    })
  })
})

describe('PackageDeclaration', () => {
  describe('.isTemplateHash()', () => {
    describe('should tell whether the object is a readable template', () => {
      const cases = [
        {
          input: { hash: { repository: 'acme/api-template', tags: '>=1.0.0' } },
          expected: true,
        },
        {
          input: { hash: { repository: 'acme', tags: '>=1.0.0' } },
          expected: false,
        },
        {
          input: { hash: { repository: 'acme/api-template', tags: '~1.0.0' } },
          expected: false,
        },
        {
          input: { hash: { repository: 'acme/api-template', tags: '>=1.0.0', extra: 1 } },
          expected: false,
        },
      ]

      test.each(cases)('hash: $input.hash', ({ input, expected }) => {
        const received = PackageDeclaration.isTemplateHash(input)

        expect(received)
          .toBe(expected)
      })
    })
  })
})

describe('PackageDeclaration', () => {
  describe('.isReadableRange()', () => {
    describe('should tell whether the text is a readable range', () => {
      const cases = [
        {
          input: { text: '>=1.0.0 <2.0.0' },
          expected: true,
        },
        {
          input: { text: '~1.0.0' },
          expected: false,
        },
      ]

      test.each(cases)('text: $input.text', ({ input, expected }) => {
        const received = PackageDeclaration.isReadableRange(input)

        expect(received)
          .toBe(expected)
      })
    })
  })
})

describe('PackageDeclaration', () => {
  describe('.isRequires()', () => {
    describe('should tell whether the value is a `requires` object', () => {
      const cases = [
        {
          input: { value: { datastores: ['postgres'], jobs: 'none' } },
          expected: true,
        },
        {
          input: { value: {} },
          expected: true,
        },
        {
          input: { value: { extra: 1 } },
          expected: false,
        },
        {
          input: { value: 'none' },
          expected: false,
        },
      ]

      test.each(cases)('value: $input.value', ({ input, expected }) => {
        const validator = ValueValidator.create(input)

        const received = PackageDeclaration.isRequires({ validator })

        expect(received)
          .toBe(expected)
      })
    })
  })
})

describe('PackageDeclaration', () => {
  describe('.isRequiresHash()', () => {
    describe('should tell whether the object holds only valid known keys', () => {
      const cases = [
        {
          input: { hash: { datastores: ['postgres', 'redis'], jobs: 'queue' } },
          expected: true,
        },
        {
          input: { hash: { datastores: ['postgres', 'postgres'] } },
          expected: false,
        },
        {
          input: { hash: { jobs: 'Queue' } },
          expected: false,
        },
        {
          input: { hash: { cache: 'redis' } },
          expected: false,
        },
      ]

      test.each(cases)('hash: $input.hash', ({ input, expected }) => {
        const received = PackageDeclaration.isRequiresHash(input)

        expect(received)
          .toBe(expected)
      })
    })
  })
})

describe('PackageDeclaration', () => {
  describe('#get:Ctor', () => {
    class AlphaPackageDeclaration extends PackageDeclaration {}

    class BetaPackageDeclaration extends PackageDeclaration {}

    describe('should be constructor of instance', () => {
      const cases = [
        {
          input: {
            DeclarationCtor: PackageDeclaration,
          },
          expected: PackageDeclaration,
        },
        {
          input: {
            DeclarationCtor: AlphaPackageDeclaration,
          },
          expected: AlphaPackageDeclaration,
        },
        {
          input: {
            DeclarationCtor: BetaPackageDeclaration,
          },
          expected: BetaPackageDeclaration,
        },
      ]

      test.each(cases)('DeclarationCtor: $input.DeclarationCtor.name', ({ input, expected }) => {
        const declaration = input.DeclarationCtor.create({
          hash: { kind: 'language' },
        })

        const received = declaration.Ctor

        expect(received)
          .toBe(expected)
      })
    })
  })
})

describe('PackageDeclaration', () => {
  describe('#get:kind', () => {
    describe('should be the declared kind, or null without one', () => {
      const cases = [
        {
          input: { hash: { kind: 'origin' } },
          expected: 'origin',
        },
        {
          input: { hash: {} },
          expected: null,
        },
        {
          input: { hash: null },
          expected: null,
        },
      ]

      test.each(cases)('hash: $input.hash', ({ input, expected }) => {
        const declaration = PackageDeclaration.create(input)

        const received = declaration.kind

        expect(received)
          .toBe(expected)
      })
    })
  })
})

describe('PackageDeclaration', () => {
  describe('#get:horaKitRange', () => {
    describe('should be the declared range, or null without one', () => {
      const cases = [
        {
          input: { hash: { horaKit: '>=0.1.0 <1.0.0' } },
          expected: '>=0.1.0 <1.0.0',
        },
        {
          input: { hash: { kind: 'language' } },
          expected: null,
        },
        {
          input: { hash: null },
          expected: null,
        },
      ]

      test.each(cases)('hash: $input.hash', ({ input, expected }) => {
        const declaration = PackageDeclaration.create(input)

        const received = declaration.horaKitRange

        expect(received)
          .toBe(expected)
      })
    })
  })
})

describe('PackageDeclaration', () => {
  describe('#collectProblems()', () => {
    const originHash = {
      schemaVersion: 1,
      kind: 'origin',
      horaKit: '>=0.1.0 <1.0.0',
      name: 'acme-api',
      role: 'backend',
      language: 'js-ts',
      serves: ['graphql@1', 'rest@1'],
      consumes: [],
      defaultProtocol: 'rest@1',
      template: {
        repository: 'acme/api-template',
        tags: '>=1.0.0 <2.0.0',
      },
    }

    describe('should be empty for a valid declaration', () => {
      const cases = [
        {
          input: {
            hash: originHash,
          },
        },
        {
          input: {
            hash: {
              ...originHash,
              template: null,
              requires: { datastores: ['postgres'], jobs: 'none' },
            },
          },
        },
        {
          input: {
            hash: {
              ...originHash,
              role: 'fullstack',
              serves: ['graphql@1'],
              consumes: ['rest@1'],
              defaultProtocol: 'graphql@1',
            },
          },
        },
        {
          input: {
            hash: {
              schemaVersion: 1,
              kind: 'protocol',
              horaKit: '>=1.0.0 <2.0.0',
              protocols: ['graphql@1'],
              skillProtocols: { 'sample-graphql': 'graphql@1' },
            },
          },
        },
        {
          input: {
            hash: {
              schemaVersion: 1,
              kind: 'language',
              horaKit: '>=1.0.0 <2.0.0',
              language: 'python',
            },
          },
        },
        {
          input: {
            hash: {
              schemaVersion: 1,
              kind: 'principles',
              horaKit: '>=1.0.0 <2.0.0',
              skillLanguages: { 'sample-core': 'js-ts', 'sample-base': 'any' },
            },
          },
        },
      ]

      test.each(cases)('kind: $input.hash.kind', ({ input }) => {
        const declaration = PackageDeclaration.create(input)

        const received = declaration.collectProblems()

        expect(received)
          .toEqual([])
      })
    })

    describe('should name what the declaration breaks', () => {
      const cases = [
        {
          override: { schemaVersion: 2 },
          expected: ['has schemaVersion 2, and 1 is the one read'],
        },
        {
          override: { kind: 'addon' },
          expected: ['has the unknown kind addon'],
        },
        {
          override: { name: undefined },
          expected: ['has an invalid name'],
        },
        {
          override: { role: 'edge' },
          expected: ['has an invalid role'],
        },
        {
          override: { extra: 1 },
          expected: ['has the unknown key extra'],
        },
        {
          override: { constructor: 1 },
          expected: ['has the unknown key constructor'],
        },
        {
          override: { horaKit: '' },
          expected: ['has an invalid horaKit'],
        },
        {
          override: { template: { repository: 'acme/api-template' } },
          expected: ['has an invalid template'],
        },
        {
          override: { serves: ['graphql@1', 'graphql@1'] },
          expected: ['has an invalid serves'],
        },
        {
          override: { defaultProtocol: 'action-call@1' },
          expected: ['has the defaultProtocol action-call@1, which its backend role does not offer'],
        },
        {
          override: {
            role: 'fullstack',
            serves: ['graphql@1'],
            consumes: ['rest@1'],
            defaultProtocol: 'rest@1',
          },
          expected: ['has the defaultProtocol rest@1, which its fullstack role does not offer'],
        },
      ]

      test.each(cases)('expected: $expected', ({ override, expected }) => {
        const declaration = PackageDeclaration.create({
          hash: {
            ...originHash,
            ...override,
          },
        })

        const received = declaration.collectProblems()

        expect(received)
          .toEqual(expected)
      })
    })

    describe('should name what a declaration of another shape breaks', () => {
      const cases = [
        {
          input: { hash: [] },
          expected: ['is not an object'],
        },
        {
          input: { hash: { schemaVersion: 1, kind: 'protocol', horaKit: '>=1.0.0' } },
          expected: ['lacks protocols', 'lacks skillProtocols'],
        },
        {
          input: { hash: { schemaVersion: 1, kind: 'principles', horaKit: '>=1.0.0', skillLanguages: { 'sample-core': '' } } },
          expected: ['has an invalid skillLanguages'],
        },
      ]

      test.each(cases)('expected: $expected', ({ input, expected }) => {
        const declaration = PackageDeclaration.create(input)

        const received = declaration.collectProblems()

        expect(received)
          .toEqual(expected)
      })
    })
  })
})

describe('PackageDeclaration', () => {
  describe('#decideDefaultProtocol()', () => {
    describe('should be the declared default, else the first offered protocol, else null', () => {
      const cases = [
        {
          input: {
            hash: {
              role: 'backend',
              serves: ['graphql@1', 'rest@1'],
              defaultProtocol: 'rest@1',
            },
          },
          expected: 'rest@1',
        },
        {
          input: {
            hash: {
              role: 'backend',
              serves: ['graphql@1', 'rest@1'],
            },
          },
          expected: 'graphql@1',
        },
        {
          input: {
            hash: {
              role: 'frontend',
              consumes: ['rest@1'],
            },
          },
          expected: 'rest@1',
        },
        {
          input: {
            hash: {
              role: 'fullstack',
              serves: ['graphql@1'],
              consumes: ['rest@1'],
            },
          },
          expected: 'graphql@1',
        },
        {
          input: {
            hash: {
              role: 'fullstack',
              serves: [],
              consumes: ['rest@1'],
            },
          },
          expected: null,
        },
        {
          input: {
            hash: {
              role: 'backend',
              serves: [],
            },
          },
          expected: null,
        },
      ]

      test.each(cases)('hash: $input.hash', ({ input, expected }) => {
        const declaration = PackageDeclaration.create(input)

        const received = declaration.decideDefaultProtocol()

        expect(received)
          .toBe(expected)
      })
    })
  })
})
