import CatalogTable from '../../../lib/equip/CatalogTable.js'

describe('CatalogTable', () => {
  describe('#collectRows()', () => {
    const cases = [
      {
        input: {
          text: [
            '# Handbook',
            '',
            '| Origin | Boilerplate | Role |',
            '|---|---|---|',
            '| `acme-api` | `acme/api-template` | **backend** |',
            '| `acme-web` | none | a web frontend |',
            '',
            'Text after the table.',
            '| `acme-late` | x | y |',
          ].join('\n'),
        },
        expected: [
          { name: 'acme-api', cells: { Origin: 'acme-api', Boilerplate: 'acme/api-template', Role: 'backend' } },
          { name: 'acme-web', cells: { Origin: 'acme-web', Boilerplate: 'none', Role: 'a web frontend' } },
        ],
      },
      {
        input: {
          text: '| Name | Role |\n|---|---|\n| `acme-api` | backend |\n',
        },
        expected: [],
      },
      {
        input: {
          text: '| Origin | Role |\n| `acme-api` | backend |\n',
        },
        expected: [],
      },
      {
        input: {
          text: '| Origin | Role |\r\n|---|---|\r\n| acme-api | backend |\r\n| Not A Name | x |\r\n| acme-api | frontend |\r\n',
        },
        expected: [
          { name: 'acme-api', cells: { Origin: 'acme-api', Role: 'backend' } },
        ],
      },
      {
        input: {
          text: '| Origin | Role |\n|---|---|\n| acme-api |\n',
        },
        expected: [
          { name: 'acme-api', cells: { Origin: 'acme-api' } },
        ],
      },
      {
        input: {
          text: '| Origin | Role |\n|---|---|\n| acme-api | a \\| b |\n| acme-web | tail \\| |\n',
        },
        expected: [
          { name: 'acme-api', cells: { Origin: 'acme-api', Role: 'a | b' } },
          { name: 'acme-web', cells: { Origin: 'acme-web', Role: 'tail |' } },
        ],
      },
      {
        input: {
          text: '',
        },
        expected: [],
      },
    ]

    test.each(cases)('text: $input.text', ({ input, expected }) => {
      const table = new CatalogTable({ text: input.text })

      const received = table.collectRows()

      expect(received)
        .toEqual(expected)
    })
  })

  describe('.inferRole()', () => {
    const cases = [
      { input: { text: 'backend: the API' }, expected: 'backend' },
      { input: { text: 'a Web Frontend, frontend only' }, expected: 'frontend' },
      { input: { text: 'backend and frontend' }, expected: null },
      { input: { text: 'a service' }, expected: null },
      { input: { text: '' }, expected: null },
    ]

    test.each(cases)('text: $input.text', ({ input, expected }) => {
      const received = CatalogTable.inferRole({ text: input.text })

      expect(received)
        .toBe(expected)
    })
  })

  describe('.create()', () => {
    test('should read nothing from a file that is absent', () => {
      const table = CatalogTable.create({ filePath: '/nonexistent/docs/stack/README.md' })

      const received = table.collectRows()

      expect(received)
        .toEqual([])
    })
  })
})
