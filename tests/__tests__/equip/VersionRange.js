import VersionRange from '../../../lib/equip/VersionRange.js'

describe('VersionRange', () => {
  describe('#isReadable()', () => {
    const cases = [
      { input: { text: '>=1.0.0 <2.0.0' }, expected: true },
      { input: { text: '1.2.3' }, expected: true },
      { input: { text: '>=0.1.0 <0.3.0 || >=1.0.0' }, expected: true },
      { input: { text: '^0.1.0' }, expected: false },
      { input: { text: '~1.2.0' }, expected: false },
      { input: { text: '1.x' }, expected: false },
      { input: { text: '>=1.0.0-beta.1' }, expected: false },
      { input: { text: '' }, expected: false },
      { input: { text: '>=1.0.0 ||' }, expected: false },
    ]

    test.each(cases)('text: $input.text', ({ input, expected }) => {
      const range = VersionRange.create({ text: input.text })

      const received = range.isReadable()

      expect(received)
        .toBe(expected)
    })
  })

  describe('#includesVersion()', () => {
    const cases = [
      { input: { text: '>=1.0.0 <2.0.0', version: '1.0.0' }, expected: true },
      { input: { text: '>=1.0.0 <2.0.0', version: '1.9.12' }, expected: true },
      { input: { text: '>=1.0.0 <2.0.0', version: '2.0.0' }, expected: false },
      { input: { text: '>=1.0.0 <2.0.0', version: '0.19.0' }, expected: false },
      { input: { text: '>0.19.0', version: '0.19.0' }, expected: false },
      { input: { text: '<=0.19.0', version: '0.19.0' }, expected: true },
      { input: { text: '0.19.0', version: '0.19.0' }, expected: true },
      { input: { text: '=0.19.0', version: '0.19.1' }, expected: false },
      { input: { text: '>=0.10.0', version: '0.9.0' }, expected: false },
      { input: { text: '<0.2.0 || >=1.0.0', version: '1.4.0' }, expected: true },
      { input: { text: '<0.2.0 || >=1.0.0', version: '0.5.0' }, expected: false },
      { input: { text: '^1.0.0', version: '1.0.0' }, expected: false },
      { input: { text: '>=1.0.0', version: 'not-a-version' }, expected: false },
    ]

    test.each(cases)('text: $input.text, version: $input.version', ({ input, expected }) => {
      const range = VersionRange.create({ text: input.text })

      const received = range.includesVersion({ version: input.version })

      expect(received)
        .toBe(expected)
    })
  })
})
