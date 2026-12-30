import JestLaunch from '../../../../kit/skills/hora-fast/scripts/JestLaunch.mjs'

describe('JestLaunch', () => {
  describe('#findInBandFlag()', () => {
    const cases = [
      { jestArgs: ['--runInBand'], expected: '--runInBand' },
      { jestArgs: ['tests/a.js', '-i'], expected: '-i' },
      { jestArgs: ['--runInBand=true'], expected: '--runInBand=true' },
      { jestArgs: ['-is'], expected: '-is' },
      { jestArgs: ['-bi'], expected: '-bi' },
      { jestArgs: ['-tinit'], expected: null },
      { jestArgs: ['--runInBand=false'], expected: null },
      { jestArgs: ['--runInBand', 'false'], expected: null },
      { jestArgs: ['--maxWorkers=2'], expected: null },
      { jestArgs: [], expected: null },
    ]

    test.each(cases)('should find $expected in $jestArgs', ({ jestArgs, expected }) => {
      const received = JestLaunch.create({
        jestArgs,
        nodeFlags: [],
      })
        .findInBandFlag()

      expect(received)
        .toBe(expected)
    })
  })
})
