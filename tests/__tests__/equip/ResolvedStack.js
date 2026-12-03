import ResolvedStack from '../../../lib/equip/ResolvedStack.js'

describe('ResolvedStack', () => {
  const apiOrigin = {
    name: 'acme-api',
    role: 'backend',
    package: '@openreachtech/hora-skills-sample-api',
    serves: ['graphql@1', 'rest@1'],
    consumes: [],
    defaultProtocol: 'graphql@1',
  }
  const webOrigin = {
    name: 'acme-web',
    role: 'frontend',
    package: '@openreachtech/hora-skills-sample-web',
    serves: [],
    consumes: ['graphql@1'],
    defaultProtocol: 'graphql@1',
  }
  const rowOnlyOrigin = {
    name: 'acme-row',
    role: null,
    package: null,
    serves: [],
    consumes: [],
    defaultProtocol: null,
  }
  const stackHash = {
    schemaVersion: 1,
    topology: 'spa',
    backend: 'acme-api',
    frontends: ['acme-web'],
    defaultProtocol: 'graphql@1',
    layout: 'shared-repo',
  }

  describe('#toHash()', () => {
    const cases = [
      {
        input: { stackHash: null, origins: [apiOrigin, webOrigin] },
        expected: {
          source: 'installed-origins',
          topology: 'spa',
          layout: 'multi-repo',
          backend: 'acme-api',
          frontends: ['acme-web'],
          defaultProtocol: 'graphql@1',
        },
      },
      {
        input: { stackHash: null, origins: [] },
        expected: {
          source: 'installed-origins',
          topology: 'spa',
          layout: 'multi-repo',
          backend: null,
          frontends: [],
          defaultProtocol: null,
        },
      },
      {
        input: { stackHash, origins: [apiOrigin, webOrigin] },
        expected: {
          source: 'hora.stack.json',
          topology: 'spa',
          layout: 'shared-repo',
          backend: 'acme-api',
          frontends: ['acme-web'],
          defaultProtocol: 'graphql@1',
        },
      },
    ]

    test.each(cases)('stackHash: $input.stackHash', ({ input, expected }) => {
      const received = ResolvedStack.create(input)
        .toHash()

      expect(received)
        .toEqual(expected)
    })
  })

  describe('#collectProblems()', () => {
    const cases = [
      {
        input: { stackHash: null, origins: [apiOrigin, webOrigin] },
        expected: [],
      },
      {
        input: { stackHash: null, origins: [apiOrigin, { ...apiOrigin, name: 'acme-other' }] },
        expected: ['More than one backend origin is installed (acme-api, acme-other). Name the one to use in hora.stack.json'],
      },
      {
        input: { stackHash: null, origins: [apiOrigin, { ...webOrigin, consumes: ['rest@1'] }] },
        expected: ['graphql@1 is not consumed by acme-web, a frontend'],
      },
      {
        input: { stackHash: null, origins: [{ ...apiOrigin, defaultProtocol: null, serves: [] }, webOrigin] },
        expected: [],
      },
      {
        input: { stackHash, origins: [apiOrigin, webOrigin] },
        expected: [],
      },
      {
        input: { stackHash, origins: [webOrigin] },
        expected: ['acme-api is not an installed origin'],
      },
      {
        input: { stackHash: { ...stackHash, frontends: ['acme-api'] }, origins: [apiOrigin, webOrigin] },
        expected: [
          'acme-api is the frontend in hora.stack.json, and its role is backend',
          'graphql@1 is not consumed by acme-api, a frontend',
        ],
      },
      {
        input: { stackHash: { ...stackHash, defaultProtocol: 'rest@1' }, origins: [apiOrigin, webOrigin] },
        expected: ['rest@1 is not consumed by acme-web, a frontend'],
      },
      {
        input: { stackHash: { ...stackHash, defaultProtocol: 'json-rpc@1' }, origins: [apiOrigin, webOrigin] },
        expected: [
          'json-rpc@1 is not served by acme-api, the backend',
          'json-rpc@1 is not consumed by acme-web, a frontend',
        ],
      },
      {
        input: { stackHash: { ...stackHash, frontends: ['acme-row'], defaultProtocol: 'json-rpc@1' }, origins: [{ ...apiOrigin, serves: ['json-rpc@1'] }, rowOnlyOrigin] },
        expected: [],
      },
    ]

    test.each(cases)('stackHash: $input.stackHash, expected: $expected', ({ input, expected }) => {
      const received = ResolvedStack.create(input)
        .collectProblems()

      expect(received)
        .toEqual(expected)
    })
  })
})
