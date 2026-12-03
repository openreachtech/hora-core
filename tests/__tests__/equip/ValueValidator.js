import ValueValidator from '../../../lib/equip/ValueValidator.js'

describe('ValueValidator', () => {
  describe('constructor', () => {
    describe('should keep property', () => {
      describe('#value', () => {
        const cases = [
          {
            input: {
              value: 'alpha-0001',
            },
            expected: 'alpha-0001',
          },
          {
            input: {
              value: ['beta-0002'],
            },
            expected: ['beta-0002'],
          },
        ]

        test.each(cases)('value: $input.value', ({ input, expected }) => {
          const validator = new ValueValidator(input)

          expect(validator)
            .toHaveProperty('value', expected)
        })
      })
    })
  })
})

describe('ValueValidator', () => {
  describe('.create()', () => {
    describe('should be an instance of own class', () => {
      const cases = [
        {
          input: {
            value: 'alpha-0001',
          },
        },
        {
          input: {
            value: null,
          },
        },
      ]

      test.each(cases)('value: $input.value', ({ input }) => {
        const received = ValueValidator.create(input)

        expect(received)
          .toBeInstanceOf(ValueValidator)
      })
    })

    describe('should call constructor', () => {
      const cases = [
        {
          tally: {
            value: 'alpha-0001',
          },
        },
        {
          tally: {
            value: null,
          },
        },
      ]

      test.each(cases)('value: $tally.value', ({ tally }) => {
        const SpyClass = constructorSpy.spyOn(ValueValidator)

        SpyClass.create(tally)

        expect(SpyClass.__spy__)
          .toHaveBeenCalledWith(tally)
      })
    })
  })
})

describe('ValueValidator', () => {
  describe('#get:Ctor', () => {
    class AlphaValueValidator extends ValueValidator {}

    class BetaValueValidator extends ValueValidator {}

    describe('should be constructor of instance', () => {
      const cases = [
        {
          input: {
            ValidatorCtor: ValueValidator,
          },
          expected: ValueValidator,
        },
        {
          input: {
            ValidatorCtor: AlphaValueValidator,
          },
          expected: AlphaValueValidator,
        },
        {
          input: {
            ValidatorCtor: BetaValueValidator,
          },
          expected: BetaValueValidator,
        },
      ]

      test.each(cases)('ValidatorCtor: $input.ValidatorCtor.name', ({ input, expected }) => {
        const validator = input.ValidatorCtor.create({
          value: 'alpha-0001',
        })

        const received = validator.Ctor

        expect(received)
          .toBe(expected)
      })
    })
  })
})

describe('ValueValidator', () => {
  describe('#isPlainObject()', () => {
    describe('should tell whether the value is a plain object', () => {
      const cases = [
        {
          input: { value: { key: 1 } },
          expected: true,
        },
        {
          input: { value: {} },
          expected: true,
        },
        {
          input: { value: [] },
          expected: false,
        },
        {
          input: { value: null },
          expected: false,
        },
        {
          input: { value: 'text-0001' },
          expected: false,
        },
      ]

      test.each(cases)('value: $input.value', ({ input, expected }) => {
        const validator = ValueValidator.create(input)

        const received = validator.isPlainObject()

        expect(received)
          .toBe(expected)
      })
    })
  })
})

describe('ValueValidator', () => {
  describe('#isFilledString()', () => {
    describe('should tell whether the value is a non-empty string', () => {
      const cases = [
        {
          input: { value: 'text-0001' },
          expected: true,
        },
        {
          input: { value: '' },
          expected: false,
        },
        {
          input: { value: 1 },
          expected: false,
        },
        {
          input: { value: null },
          expected: false,
        },
      ]

      test.each(cases)('value: $input.value', ({ input, expected }) => {
        const validator = ValueValidator.create(input)

        const received = validator.isFilledString()

        expect(received)
          .toBe(expected)
      })
    })
  })
})

describe('ValueValidator', () => {
  describe('#isName()', () => {
    describe('should tell whether the value is a name', () => {
      const cases = [
        {
          input: { value: 'acme-api' },
          expected: true,
        },
        {
          input: { value: 'Acme' },
          expected: false,
        },
        {
          input: { value: 'acme_api' },
          expected: false,
        },
        {
          input: { value: 1 },
          expected: false,
        },
      ]

      test.each(cases)('value: $input.value', ({ input, expected }) => {
        const validator = ValueValidator.create(input)

        const received = validator.isName()

        expect(received)
          .toBe(expected)
      })
    })
  })
})

describe('ValueValidator', () => {
  describe('#isProtocolId()', () => {
    describe('should tell whether the value is a protocol ID', () => {
      const cases = [
        {
          input: { value: 'graphql@1' },
          expected: true,
        },
        {
          input: { value: 'graphql' },
          expected: false,
        },
        {
          input: { value: 'graphql@0' },
          expected: false,
        },
        {
          input: { value: 1 },
          expected: false,
        },
      ]

      test.each(cases)('value: $input.value', ({ input, expected }) => {
        const validator = ValueValidator.create(input)

        const received = validator.isProtocolId()

        expect(received)
          .toBe(expected)
      })
    })
  })
})

describe('ValueValidator', () => {
  describe('#isRepository()', () => {
    describe('should tell whether the value is a repository', () => {
      const cases = [
        {
          input: { value: 'acme/api-template' },
          expected: true,
        },
        {
          input: { value: 'acme' },
          expected: false,
        },
        {
          input: { value: 'acme/api/template' },
          expected: false,
        },
        {
          input: { value: null },
          expected: false,
        },
      ]

      test.each(cases)('value: $input.value', ({ input, expected }) => {
        const validator = ValueValidator.create(input)

        const received = validator.isRepository()

        expect(received)
          .toBe(expected)
      })
    })
  })
})

describe('ValueValidator', () => {
  describe('#isEqualTo()', () => {
    describe('should tell whether the value is the expected one', () => {
      const cases = [
        {
          input: {
            value: 1,
            expected: 1,
          },
          expected: true,
        },
        {
          input: {
            value: 1,
            expected: 2,
          },
          expected: false,
        },
        {
          input: {
            value: '1',
            expected: 1,
          },
          expected: false,
        },
      ]

      test.each(cases)('value: $input.value, expected: $input.expected', ({ input, expected }) => {
        const validator = ValueValidator.create({
          value: input.value,
        })

        const received = validator.isEqualTo({
          expected: input.expected,
        })

        expect(received)
          .toBe(expected)
      })
    })
  })
})

describe('ValueValidator', () => {
  describe('#isOneOf()', () => {
    describe('should tell whether the candidates include the value', () => {
      const cases = [
        {
          input: {
            value: 'alpha-0001',
            candidates: ['alpha-0001', 'beta-0002'],
          },
          expected: true,
        },
        {
          input: {
            value: 'gamma-0003',
            candidates: ['alpha-0001', 'beta-0002'],
          },
          expected: false,
        },
        {
          input: {
            value: 'alpha-0001',
            candidates: [],
          },
          expected: false,
        },
      ]

      test.each(cases)('value: $input.value, candidates: $input.candidates', ({ input, expected }) => {
        const validator = ValueValidator.create({
          value: input.value,
        })

        const received = validator.isOneOf({
          candidates: input.candidates,
        })

        expect(received)
          .toBe(expected)
      })
    })
  })
})

describe('ValueValidator', () => {
  describe('#hasItems()', () => {
    describe('should tell whether the value is a non-empty list', () => {
      const cases = [
        {
          input: { value: ['alpha-0001'] },
          expected: true,
        },
        {
          input: { value: [] },
          expected: false,
        },
        {
          input: { value: 'alpha-0001' },
          expected: false,
        },
      ]

      test.each(cases)('value: $input.value', ({ input, expected }) => {
        const validator = ValueValidator.create(input)

        const received = validator.hasItems()

        expect(received)
          .toBe(expected)
      })
    })
  })
})

describe('ValueValidator', () => {
  describe('#isNames()', () => {
    describe('should tell whether the value is a list of distinct names', () => {
      const cases = [
        {
          input: { value: ['acme-api', 'acme-web'] },
          expected: true,
        },
        {
          input: { value: [] },
          expected: true,
        },
        {
          input: { value: ['acme-api', 'acme-api'] },
          expected: false,
        },
        {
          input: { value: ['Acme'] },
          expected: false,
        },
        {
          input: { value: 'acme-api' },
          expected: false,
        },
      ]

      test.each(cases)('value: $input.value', ({ input, expected }) => {
        const validator = ValueValidator.create(input)

        const received = validator.isNames()

        expect(received)
          .toBe(expected)
      })
    })
  })
})

describe('ValueValidator', () => {
  describe('#isDistinctListOf()', () => {
    describe('should tell whether the value is a list of distinct valid items', () => {
      const cases = [
        {
          input: {
            value: [1, 2],
            isMember: it => it > 0,
          },
          expected: true,
        },
        {
          input: {
            value: [1, 1],
            isMember: it => it > 0,
          },
          expected: false,
        },
        {
          input: {
            value: [0, 2],
            isMember: it => it > 0,
          },
          expected: false,
        },
        {
          input: {
            value: 'text-0001',
            isMember: it => it > 0,
          },
          expected: false,
        },
      ]

      test.each(cases)('value: $input.value', ({ input, expected }) => {
        const validator = ValueValidator.create({
          value: input.value,
        })

        const received = validator.isDistinctListOf({
          isMember: input.isMember,
        })

        expect(received)
          .toBe(expected)
      })
    })
  })
})

describe('ValueValidator', () => {
  describe('#hasDistinctItems()', () => {
    describe('should tell whether no item repeats', () => {
      const cases = [
        {
          input: { value: ['alpha-0001', 'beta-0002'] },
          expected: true,
        },
        {
          input: { value: [] },
          expected: true,
        },
        {
          input: { value: ['alpha-0001', 'alpha-0001'] },
          expected: false,
        },
      ]

      test.each(cases)('value: $input.value', ({ input, expected }) => {
        const validator = ValueValidator.create(input)

        const received = validator.hasDistinctItems()

        expect(received)
          .toBe(expected)
      })
    })
  })
})

describe('ValueValidator', () => {
  describe('#isProtocolIds()', () => {
    describe('should tell whether the value is a list of distinct protocol IDs', () => {
      const cases = [
        {
          input: { value: ['graphql@1', 'rest@1'] },
          expected: true,
        },
        {
          input: { value: ['graphql@1', 'graphql@1'] },
          expected: false,
        },
        {
          input: { value: ['graphql'] },
          expected: false,
        },
        {
          input: { value: null },
          expected: false,
        },
      ]

      test.each(cases)('value: $input.value', ({ input, expected }) => {
        const validator = ValueValidator.create(input)

        const received = validator.isProtocolIds()

        expect(received)
          .toBe(expected)
      })
    })
  })
})

describe('ValueValidator', () => {
  describe('#isProtocolIdMap()', () => {
    describe('should tell whether the value maps names to protocol IDs', () => {
      const cases = [
        {
          input: { value: { 'sample-rest': 'rest@1' } },
          expected: true,
        },
        {
          input: { value: {} },
          expected: true,
        },
        {
          input: { value: { 'sample-rest': 'rest' } },
          expected: false,
        },
        {
          input: { value: { Sample: 'rest@1' } },
          expected: false,
        },
        {
          input: { value: ['rest@1'] },
          expected: false,
        },
      ]

      test.each(cases)('value: $input.value', ({ input, expected }) => {
        const validator = ValueValidator.create(input)

        const received = validator.isProtocolIdMap()

        expect(received)
          .toBe(expected)
      })
    })
  })
})

describe('ValueValidator', () => {
  describe('#isMapOf()', () => {
    describe('should tell whether the value maps names to valid values', () => {
      const cases = [
        {
          input: {
            value: { alpha: 1 },
            isEntryValue: it => it > 0,
          },
          expected: true,
        },
        {
          input: {
            value: { alpha: 0 },
            isEntryValue: it => it > 0,
          },
          expected: false,
        },
        {
          input: {
            value: { Alpha: 1 },
            isEntryValue: it => it > 0,
          },
          expected: false,
        },
        {
          input: {
            value: [1],
            isEntryValue: it => it > 0,
          },
          expected: false,
        },
      ]

      test.each(cases)('value: $input.value', ({ input, expected }) => {
        const validator = ValueValidator.create({
          value: input.value,
        })

        const received = validator.isMapOf({
          isEntryValue: input.isEntryValue,
        })

        expect(received)
          .toBe(expected)
      })
    })
  })
})

describe('ValueValidator', () => {
  describe('#isLanguageMap()', () => {
    describe('should tell whether the value maps names to languages or any', () => {
      const cases = [
        {
          input: { value: { 'sample-core': 'js-ts', 'sample-base': 'any' } },
          expected: true,
        },
        {
          input: { value: { 'sample-core': '' } },
          expected: false,
        },
        {
          input: { value: { Sample: 'js-ts' } },
          expected: false,
        },
        {
          input: { value: null },
          expected: false,
        },
      ]

      test.each(cases)('value: $input.value', ({ input, expected }) => {
        const validator = ValueValidator.create(input)

        const received = validator.isLanguageMap()

        expect(received)
          .toBe(expected)
      })
    })
  })
})

describe('ValueValidator', () => {
  describe('#isLanguageOrAny()', () => {
    describe('should tell whether the value is a language or any', () => {
      const cases = [
        {
          input: { value: 'js-ts' },
          expected: true,
        },
        {
          input: { value: 'any' },
          expected: true,
        },
        {
          input: { value: 'Python' },
          expected: false,
        },
        {
          input: { value: 1 },
          expected: false,
        },
      ]

      test.each(cases)('value: $input.value', ({ input, expected }) => {
        const validator = ValueValidator.create(input)

        const received = validator.isLanguageOrAny()

        expect(received)
          .toBe(expected)
      })
    })
  })
})

describe('ValueValidator', () => {
  describe('#collectKeyProblem()', () => {
    describe('should collect what the value breaks as the value of one key', () => {
      const cases = [
        {
          input: {
            value: 'acme-api',
            key: 'backend',
          },
          expected: [],
        },
        {
          input: {
            value: 'Acme',
            key: 'backend',
          },
          expected: ['has an invalid backend'],
        },
        {
          input: {
            value: 'acme-api',
            key: 'extra',
          },
          expected: ['has the unknown key extra'],
        },
        {
          input: {
            value: 'acme-api',
            key: 'constructor',
          },
          expected: ['has the unknown key constructor'],
        },
      ]

      test.each(cases)('key: $input.key, value: $input.value', ({ input, expected }) => {
        const validator = ValueValidator.create({
          value: input.value,
        })

        const received = validator.collectKeyProblem({
          checkHash: {
            backend: it => it.isName(),
          },
          key: input.key,
        })

        expect(received)
          .toEqual(expected)
      })
    })
  })
})
