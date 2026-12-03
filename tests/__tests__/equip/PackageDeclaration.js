import PackageDeclaration from '../../../lib/equip/PackageDeclaration.js'

describe('PackageDeclaration', () => {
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

  describe('#collectProblems()', () => {
    describe('should be empty for a valid declaration', () => {
      const cases = [
        { input: { hash: originHash } },
        { input: { hash: { ...originHash, template: null, requires: { datastores: ['postgres'], jobs: 'none' } } } },
        { input: { hash: { schemaVersion: 1, kind: 'protocol', horaKit: '>=1.0.0 <2.0.0', protocols: ['graphql@1'], skillProtocols: { 'sample-graphql': 'graphql@1' } } } },
        { input: { hash: { schemaVersion: 1, kind: 'language', horaKit: '>=1.0.0 <2.0.0', language: 'python' } } },
        { input: { hash: { schemaVersion: 1, kind: 'principles', horaKit: '>=1.0.0 <2.0.0', skillLanguages: { 'hoc-jest': 'js-ts', 'hoc-naming': 'any' } } } },
      ]

      test.each(cases)('kind: $input.hash.kind', ({ input }) => {
        const declaration = PackageDeclaration.create({ hash: input.hash })

        const received = declaration.collectProblems()

        expect(received)
          .toEqual([])
      })
    })

    describe('should name what the declaration breaks', () => {
      const cases = [
        { input: { hash: [] }, expected: ['is not an object'] },
        { input: { hash: { ...originHash, schemaVersion: 2 } }, expected: ['has schemaVersion 2, and 1 is the one read'] },
        { input: { hash: { ...originHash, kind: 'addon' } }, expected: ['has the unknown kind addon'] },
        { input: { hash: { ...originHash, name: undefined } }, expected: ['has an invalid name'] },
        { input: { hash: { ...originHash, role: 'edge' } }, expected: ['has an invalid role'] },
        { input: { hash: { ...originHash, extra: 1 } }, expected: ['has the unknown key extra'] },
        { input: { hash: { ...originHash, constructor: 1 } }, expected: ['has the unknown key constructor'] },
        { input: { hash: { ...originHash, horaKit: '' } }, expected: ['has an invalid horaKit'] },
        { input: { hash: { ...originHash, template: { repository: 'acme/api-template' } } }, expected: ['has an invalid template'] },
        { input: { hash: { ...originHash, template: { repository: 'acme/api-template', tags: '~1.0.0' } } }, expected: ['has an invalid template'] },
        { input: { hash: { ...originHash, serves: ['graphql@1', 'graphql@1'] } }, expected: ['has an invalid serves'] },
        { input: { hash: { ...originHash, defaultProtocol: 'action-call@1' } }, expected: ['has the defaultProtocol action-call@1, which its backend role does not offer'] },
        { input: { hash: { schemaVersion: 1, kind: 'protocol', horaKit: '>=1.0.0' } }, expected: ['lacks protocols', 'lacks skillProtocols'] },
        { input: { hash: { schemaVersion: 1, kind: 'principles', horaKit: '>=1.0.0', skillLanguages: { 'hoc-jest': '' } } }, expected: ['has an invalid skillLanguages'] },
      ]

      test.each(cases)('$expected', ({ input, expected }) => {
        const declaration = PackageDeclaration.create({ hash: input.hash })

        const received = declaration.collectProblems()

        expect(received)
          .toEqual(expected)
      })
    })
  })

  describe('#extractDefaultProtocol()', () => {
    const cases = [
      { input: { hash: originHash }, expected: 'rest@1' },
      { input: { hash: { ...originHash, defaultProtocol: undefined } }, expected: 'graphql@1' },
      { input: { hash: { ...originHash, defaultProtocol: undefined, role: 'frontend', serves: [], consumes: ['rest@1'] } }, expected: 'rest@1' },
      { input: { hash: { ...originHash, defaultProtocol: undefined, serves: [] } }, expected: null },
    ]

    test.each(cases)('should be $expected', ({ input, expected }) => {
      const declaration = PackageDeclaration.create({ hash: input.hash })

      const received = declaration.extractDefaultProtocol()

      expect(received)
        .toBe(expected)
    })
  })

  describe('#horaKitRange', () => {
    const cases = [
      { input: { hash: originHash }, expected: '>=0.1.0 <1.0.0' },
      { input: { hash: { kind: 'language' } }, expected: null },
      { input: { hash: null }, expected: null },
    ]

    test.each(cases)('should be $expected', ({ input, expected }) => {
      const declaration = PackageDeclaration.create({ hash: input.hash })

      const received = declaration.horaKitRange

      expect(received)
        .toBe(expected)
    })
  })
})
