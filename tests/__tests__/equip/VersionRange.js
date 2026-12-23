import VersionRange from '../../../lib/equip/VersionRange.js'

describe('VersionRange', () => {
  describe('constructor', () => {
    describe('should keep property', () => {
      describe('#alternatives', () => {
        const cases = [
          {
            input: {
              alternatives: [
                [
                  {
                    operator: '>=',
                    numbers: [1, 0, 0],
                  },
                ],
              ],
            },
            expected: [
              [
                {
                  operator: '>=',
                  numbers: [1, 0, 0],
                },
              ],
            ],
          },
          {
            input: {
              alternatives: null,
            },
            expected: null,
          },
        ]

        test.each(cases)('alternatives: $input.alternatives', ({ input, expected }) => {
          const range = new VersionRange(input)

          expect(range)
            .toHaveProperty('alternatives', expected)
        })
      })
    })
  })
})

describe('VersionRange', () => {
  describe('.create()', () => {
    describe('should be an instance of own class', () => {
      const cases = [
        {
          input: {
            text: '>=1.0.0 <2.0.0',
          },
        },
        {
          input: {
            text: '^1.0.0',
          },
        },
      ]

      test.each(cases)('text: $input.text', ({ input }) => {
        const received = VersionRange.create(input)

        expect(received)
          .toBeInstanceOf(VersionRange)
      })
    })

    describe('should call constructor', () => {
      const cases = [
        {
          input: {
            text: '>=1.0.0 <2.0.0',
          },
          tally: {
            alternatives: [
              [
                {
                  operator: '>=',
                  numbers: [1, 0, 0],
                },
                {
                  operator: '<',
                  numbers: [2, 0, 0],
                },
              ],
            ],
          },
        },
        {
          input: {
            text: '^1.0.0',
          },
          tally: {
            alternatives: null,
          },
        },
      ]

      test.each(cases)('text: $input.text', ({ input, tally }) => {
        const SpyClass = constructorSpy.spyOn(VersionRange)

        SpyClass.create(input)

        expect(SpyClass.__spy__)
          .toHaveBeenCalledWith(tally)
      })
    })
  })
})

describe('VersionRange', () => {
  describe('.get:comparatorPattern', () => {
    describe('should match a comparator of a plain version', () => {
      const cases = [
        {
          input: {
            token: '>=1.0.0',
          },
          expected: true,
        },
        {
          input: {
            token: '0.19.0',
          },
          expected: true,
        },
        {
          input: {
            token: '^1.0.0',
          },
          expected: false,
        },
        {
          input: {
            token: '1.0.0-beta.1',
          },
          expected: false,
        },
        {
          input: {
            token: '>=1.0.0+build.2',
          },
          expected: true,
        },
        {
          input: {
            token: '>=01.0.0',
          },
          expected: false,
        },
      ]

      test.each(cases)('token: $input.token', ({ input, expected }) => {
        const received = VersionRange.comparatorPattern.test(input.token)

        expect(received)
          .toBe(expected)
      })
    })
  })
})

describe('VersionRange', () => {
  describe('.parseAlternatives()', () => {
    describe('should parse the alternatives of a range', () => {
      const cases = [
        {
          input: {
            text: '<0.2.0 || >=1.0.0',
          },
          expected: [
            [
              {
                operator: '<',
                numbers: [0, 2, 0],
              },
            ],
            [
              {
                operator: '>=',
                numbers: [1, 0, 0],
              },
            ],
          ],
        },
        {
          input: {
            text: '>=1.0.0 ||',
          },
          expected: null,
        },
        {
          input: {
            text: '~1.2.0',
          },
          expected: null,
        },
      ]

      test.each(cases)('text: $input.text', ({ input, expected }) => {
        const received = VersionRange.parseAlternatives(input)

        expect(received)
          .toEqual(expected)
      })
    })
  })
})

describe('VersionRange', () => {
  describe('.parseComparators()', () => {
    describe('should parse the comparators of one alternative', () => {
      const cases = [
        {
          input: {
            text: ' >=1.0.0   <2.0.0 ',
          },
          expected: [
            {
              operator: '>=',
              numbers: [1, 0, 0],
            },
            {
              operator: '<',
              numbers: [2, 0, 0],
            },
          ],
        },
        {
          input: {
            text: '   ',
          },
          expected: null,
        },
        {
          input: {
            text: '>=1.0.0 1.x',
          },
          expected: null,
        },
      ]

      test.each(cases)('text: $input.text', ({ input, expected }) => {
        const received = VersionRange.parseComparators(input)

        expect(received)
          .toEqual(expected)
      })
    })
  })
})

describe('VersionRange', () => {
  describe('.parseComparator()', () => {
    describe('should parse one comparator', () => {
      const cases = [
        {
          input: {
            token: '>=0.10.0',
          },
          expected: {
            operator: '>=',
            numbers: [0, 10, 0],
          },
        },
        {
          input: {
            token: '1.2.3',
          },
          expected: {
            operator: '=',
            numbers: [1, 2, 3],
          },
        },
        {
          input: {
            token: '^1.2.3',
          },
          expected: null,
        },
      ]

      test.each(cases)('token: $input.token', ({ input, expected }) => {
        const received = VersionRange.parseComparator(input)

        expect(received)
          .toEqual(expected)
      })
    })
  })
})

describe('VersionRange', () => {
  describe('.parseNumbers()', () => {
    describe('should parse the three numbers of a plain version', () => {
      const cases = [
        {
          input: {
            version: '0.19.0',
          },
          expected: [0, 19, 0],
        },
        {
          input: {
            version: '12.0.345',
          },
          expected: [12, 0, 345],
        },
        {
          input: {
            version: '1.0',
          },
          expected: null,
        },
        {
          input: {
            version: '1.0.0-beta.1',
          },
          expected: null,
        },
        {
          input: {
            version: 'not-a-version',
          },
          expected: null,
        },
        {
          input: {
            version: '1.0.0+build.2',
          },
          expected: [1, 0, 0],
        },
        {
          input: {
            version: '1.0.0+',
          },
          expected: null,
        },
        {
          input: {
            version: '01.0.0',
          },
          expected: null,
        },
        {
          input: {
            version: '1.00.0',
          },
          expected: null,
        },
        {
          input: {
            version: '1.0.01',
          },
          expected: null,
        },
      ]

      test.each(cases)('version: $input.version', ({ input, expected }) => {
        const received = VersionRange.parseNumbers(input)

        expect(received)
          .toEqual(expected)
      })
    })
  })
})

describe('VersionRange', () => {
  describe('.compareNumbers()', () => {
    describe('should be negative, zero or positive as left is below, equal to or above right', () => {
      const cases = [
        {
          input: {
            left: [1, 0, 0],
            right: [2, 0, 0],
          },
          expected: -1,
        },
        {
          input: {
            left: [1, 2, 3],
            right: [1, 2, 3],
          },
          expected: 0,
        },
        {
          input: {
            left: [0, 10, 0],
            right: [0, 9, 0],
          },
          expected: 1,
        },
        {
          input: {
            left: [1, 0, 5],
            right: [1, 0, 2],
          },
          expected: 3,
        },
        {
          input: {
            left: [1, 9, 0],
            right: [2, 0, 0],
          },
          expected: -1,
        },
      ]

      test.each(cases)('left: $input.left, right: $input.right', ({ input, expected }) => {
        const received = VersionRange.compareNumbers(input)

        expect(received)
          .toBe(expected)
      })
    })
  })
})

describe('VersionRange', () => {
  describe('#get:Ctor', () => {
    class AlphaVersionRange extends VersionRange {}

    class BetaVersionRange extends VersionRange {}

    describe('should be constructor of instance', () => {
      const cases = [
        {
          input: {
            RangeCtor: VersionRange,
          },
          expected: VersionRange,
        },
        {
          input: {
            RangeCtor: AlphaVersionRange,
          },
          expected: AlphaVersionRange,
        },
        {
          input: {
            RangeCtor: BetaVersionRange,
          },
          expected: BetaVersionRange,
        },
      ]

      test.each(cases)('RangeCtor: $input.RangeCtor.name', ({ input, expected }) => {
        const range = input.RangeCtor.create({
          text: '>=1.0.0',
        })

        const received = range.Ctor

        expect(received)
          .toBe(expected)
      })
    })
  })
})

describe('VersionRange', () => {
  describe('#isReadable()', () => {
    describe('should tell whether the range could be read', () => {
      const cases = [
        {
          input: {
            text: '>=1.0.0 <2.0.0',
          },
          expected: true,
        },
        {
          input: {
            text: '1.2.3',
          },
          expected: true,
        },
        {
          input: {
            text: '>=0.1.0 <0.3.0 || >=1.0.0',
          },
          expected: true,
        },
        {
          input: {
            text: '^0.1.0',
          },
          expected: false,
        },
        {
          input: {
            text: '~1.2.0',
          },
          expected: false,
        },
        {
          input: {
            text: '1.x',
          },
          expected: false,
        },
        {
          input: {
            text: '>=1.0.0-beta.1',
          },
          expected: false,
        },
        {
          input: {
            text: '',
          },
          expected: false,
        },
        {
          input: {
            text: '>=1.0.0 ||',
          },
          expected: false,
        },
      ]

      test.each(cases)('text: $input.text', ({ input, expected }) => {
        const range = VersionRange.create(input)

        const received = range.isReadable()

        expect(received)
          .toBe(expected)
      })
    })
  })
})

describe('VersionRange', () => {
  describe('#includesVersion()', () => {
    describe('should tell whether the version is inside the range', () => {
      const cases = [
        {
          input: {
            text: '>=1.0.0 <2.0.0',
            version: '1.0.0',
          },
          expected: true,
        },
        {
          input: {
            text: '>=1.0.0 <2.0.0',
            version: '1.9.12',
          },
          expected: true,
        },
        {
          input: {
            text: '>=1.0.0 <2.0.0',
            version: '2.0.0',
          },
          expected: false,
        },
        {
          input: {
            text: '>=1.0.0 <2.0.0',
            version: '0.19.0',
          },
          expected: false,
        },
        {
          input: {
            text: '>0.19.0',
            version: '0.19.0',
          },
          expected: false,
        },
        {
          input: {
            text: '<=0.19.0',
            version: '0.19.0',
          },
          expected: true,
        },
        {
          input: {
            text: '0.19.0',
            version: '0.19.0',
          },
          expected: true,
        },
        {
          input: {
            text: '=0.19.0',
            version: '0.19.1',
          },
          expected: false,
        },
        {
          input: {
            text: '>=0.10.0',
            version: '0.9.0',
          },
          expected: false,
        },
        {
          input: {
            text: '<0.2.0 || >=1.0.0',
            version: '1.4.0',
          },
          expected: true,
        },
        {
          input: {
            text: '<0.2.0 || >=1.0.0',
            version: '0.5.0',
          },
          expected: false,
        },
        {
          input: {
            text: '^1.0.0',
            version: '1.0.0',
          },
          expected: false,
        },
        {
          input: {
            text: '>=1.0.0',
            version: 'not-a-version',
          },
          expected: false,
        },
      ]

      test.each(cases)('text: $input.text, version: $input.version', ({ input, expected }) => {
        const range = VersionRange.create({
          text: input.text,
        })

        const received = range.includesVersion({
          version: input.version,
        })

        expect(received)
          .toBe(expected)
      })
    })
  })
})

describe('VersionRange', () => {
  describe('#isSatisfiedBy()', () => {
    describe('should tell whether the numbers satisfy the comparator', () => {
      const cases = [
        {
          input: {
            operator: '>=',
            numbers: [1, 0, 0],
          },
          expected: true,
        },
        {
          input: {
            operator: '<=',
            numbers: [0, 9, 0],
          },
          expected: false,
        },
        {
          input: {
            operator: '>',
            numbers: [1, 0, 0],
          },
          expected: false,
        },
        {
          input: {
            operator: '<',
            numbers: [1, 0, 1],
          },
          expected: true,
        },
        {
          input: {
            operator: '=',
            numbers: [1, 0, 0],
          },
          expected: true,
        },
        {
          input: {
            operator: '=',
            numbers: [1, 0, 1],
          },
          expected: false,
        },
      ]

      test.each(cases)('operator: $input.operator, numbers: $input.numbers', ({ input, expected }) => {
        const range = VersionRange.create({
          text: '>=1.0.0',
        })

        const received = range.isSatisfiedBy({
          comparator: input,
          numbers: [1, 0, 0],
        })

        expect(received)
          .toBe(expected)
      })
    })
  })
})
