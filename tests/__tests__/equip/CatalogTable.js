import fs from 'node:fs'

import CatalogTable from '../../../lib/equip/CatalogTable.js'

import ResolveProjectFixture from '../../tools/ResolveProjectFixture.js'

describe('CatalogTable', () => {
  describe('constructor', () => {
    describe('should keep property', () => {
      describe('#text', () => {
        const cases = [
          {
            input: {
              text: '| Origin |\n|---|\n| acme-api |',
            },
            expected: '| Origin |\n|---|\n| acme-api |',
          },
          {
            input: {
              text: '',
            },
            expected: '',
          },
        ]

        test.each(cases)('text: $input.text', ({ input, expected }) => {
          const table = new CatalogTable(input)

          expect(table)
            .toHaveProperty('text', expected)
        })
      })
    })
  })
})

describe('CatalogTable', () => {
  describe('.create()', () => {
    describe('should be an instance of own class', () => {
      const cases = [
        {
          input: {
            filePath: '/tmp/acme/README.md',
          },
        },
        {
          input: {
            filePath: '/tmp/sample-app/README.md',
          },
        },
      ]

      test.each(cases)('filePath: $input.filePath', ({ input }) => {
        jest.spyOn(CatalogTable, 'readText')
          .mockReturnValue('')

        const received = CatalogTable.create(input)

        expect(received)
          .toBeInstanceOf(CatalogTable)
      })
    })

    describe('should call constructor', () => {
      const cases = [
        {
          input: {
            filePath: '/tmp/acme/README.md',
            text: '| Origin |',
          },
          tally: {
            text: '| Origin |',
          },
        },
        {
          input: {
            filePath: '/tmp/sample-app/README.md',
            text: '',
          },
          tally: {
            text: '',
          },
        },
      ]

      test.each(cases)('filePath: $input.filePath', ({ input, tally }) => {
        jest.spyOn(CatalogTable, 'readText')
          .mockReturnValue(input.text)

        const SpyClass = constructorSpy.spyOn(CatalogTable)

        SpyClass.create({
          filePath: input.filePath,
        })

        expect(SpyClass.__spy__)
          .toHaveBeenCalledWith(tally)
      })
    })
  })
})

describe('CatalogTable', () => {
  describe('.get:fs', () => {
    describe('when called as is', () => {
      test('should be fixed value', () => {
        const received = CatalogTable.fs

        expect(received)
          .toBe(fs) // same reference
      })
    })
  })
})

describe('CatalogTable', () => {
  describe('.readText()', () => {
    describe('should read the content, or nothing from an absent file', () => {
      const cases = [
        {
          input: {
            filePath: '/repo/docs/stack/README.md',
            presentPath: '/repo/docs/stack/README.md',
            text: '| Origin |',
          },
          expected: '| Origin |',
        },
        {
          input: {
            filePath: '/repo/docs/stack/README.md',
            presentPath: '/repo/docs/other.md',
            text: '| Origin |',
          },
          expected: '',
        },
      ]

      test.each(cases)('filePath: $input.filePath, presentPath: $input.presentPath', ({ input, expected }) => {
        jest.spyOn(CatalogTable, 'fs', 'get')
          .mockReturnValue({
            existsSync: filePath => filePath === input.presentPath,
            statSync: () => ({
              isDirectory: () => false,
            }),
            readFileSync: () => input.text,
          })

        const received = CatalogTable.readText({
          filePath: input.filePath,
        })

        expect(received)
          .toBe(expected)
      })
    })

    describe('should stop on a directory', () => {
      test('should name the path and say a file is expected', () => {
        const fixture = ResolveProjectFixture.create()

        fixture.writeText({
          relativePath: 'docs/stack/README.md/note.md',
          text: '# note\n',
        })

        const filePath = fixture.buildPath({ relativePath: 'docs/stack/README.md' })
        const receivedRead = () => CatalogTable.readText({ filePath })

        expect(receivedRead)
          .toThrow(`${filePath} is a directory, and a file is expected there`)

        fixture.remove()
      })
    })
  })
})

describe('CatalogTable', () => {
  describe('.cleanCellText()', () => {
    describe('should drop the marks of code and bold, unescape a pipe and trim', () => {
      const cases = [
        {
          input: {
            text: ' `acme-api` ',
          },
          expected: 'acme-api',
        },
        {
          input: {
            text: '**backend**',
          },
          expected: 'backend',
        },
        {
          input: {
            text: 'a \\| b',
          },
          expected: 'a | b',
        },
        {
          input: {
            text: 'acme/web\\_template',
          },
          expected: 'acme/web_template',
        },
        {
          input: {
            text: '\\*\\*not bold\\*\\*',
          },
          expected: '**not bold**',
        },
        {
          input: {
            text: 'C:\\\\acme',
          },
          expected: 'C:\\acme',
        },
        {
          input: {
            text: 'C:\\acme',
          },
          expected: 'C:\\acme',
        },
        {
          input: {
            text: '`web\\_template`',
          },
          expected: 'web\\_template',
        },
        {
          input: {
            text: 'plain',
          },
          expected: 'plain',
        },
        {
          input: {
            text: '',
          },
          expected: '',
        },
      ]

      test.each(cases)('text: $input.text', ({ input, expected }) => {
        const received = CatalogTable.cleanCellText(input)

        expect(received)
          .toBe(expected)
      })
    })
  })
})

describe('CatalogTable', () => {
  describe('.splitCells()', () => {
    describe('should split a table line into cleaned cells', () => {
      const cases = [
        {
          input: {
            line: '| acme-api | backend |',
          },
          expected: ['acme-api', 'backend'],
        },
        {
          input: {
            line: '| `acme-api` | **backend** |',
          },
          expected: ['acme-api', 'backend'],
        },
        {
          input: {
            line: '| acme-api | tail \\| |',
          },
          expected: ['acme-api', 'tail |'],
        },
        {
          input: {
            line: '  | acme-api |  ',
          },
          expected: ['acme-api'],
        },
        {
          input: {
            line: '',
          },
          expected: [''],
        },
      ]

      test.each(cases)('line: $input.line', ({ input, expected }) => {
        const received = CatalogTable.splitCells(input)

        expect(received)
          .toEqual(expected)
      })
    })
  })
})

describe('CatalogTable', () => {
  describe('.inferRole()', () => {
    describe('should name the role when the text names exactly one', () => {
      const cases = [
        {
          input: {
            text: 'backend: the API',
          },
          expected: 'backend',
        },
        {
          input: {
            text: 'a Web Frontend, frontend only',
          },
          expected: 'frontend',
        },
        {
          input: {
            text: 'fullstack app',
          },
          expected: 'fullstack',
        },
        {
          input: {
            text: 'backend and frontend',
          },
          expected: null,
        },
        {
          input: {
            text: 'a service',
          },
          expected: null,
        },
        {
          input: {
            text: '',
          },
          expected: null,
        },
      ]

      test.each(cases)('text: $input.text', ({ input, expected }) => {
        const received = CatalogTable.inferRole(input)

        expect(received)
          .toBe(expected)
      })
    })
  })
})

describe('CatalogTable', () => {
  describe('.isHeadingLine()', () => {
    describe('should tell whether the line starts a table whose first column is Origin', () => {
      const cases = [
        {
          input: {
            line: '| Origin | Role |',
          },
          expected: true,
        },
        {
          input: {
            line: '  | origin |',
          },
          expected: true,
        },
        {
          input: {
            line: '| Name | Role |',
          },
          expected: false,
        },
        {
          input: {
            line: 'Origin | Role',
          },
          expected: false,
        },
        {
          input: {
            line: '',
          },
          expected: false,
        },
      ]

      test.each(cases)('line: $input.line', ({ input, expected }) => {
        const received = CatalogTable.isHeadingLine(input)

        expect(received)
          .toBe(expected)
      })
    })
  })
})

describe('CatalogTable', () => {
  describe('.isSeparatorLine()', () => {
    describe('should tell whether the line separates the heading from the rows', () => {
      const cases = [
        {
          input: {
            line: '|---|---|',
          },
          expected: true,
        },
        {
          input: {
            line: '| :-- | --: |',
          },
          expected: true,
        },
        {
          input: {
            line: '|   |',
          },
          expected: false,
        },
        {
          input: {
            line: '| acme-api |',
          },
          expected: false,
        },
        {
          input: {
            line: '',
          },
          expected: false,
        },
      ]

      test.each(cases)('line: $input.line', ({ input, expected }) => {
        const received = CatalogTable.isSeparatorLine(input)

        expect(received)
          .toBe(expected)
      })
    })
  })
})

describe('CatalogTable', () => {
  describe('#get:Ctor', () => {
    class AlphaCatalogTable extends CatalogTable {}

    class BetaCatalogTable extends CatalogTable {}

    describe('should be constructor of instance', () => {
      const cases = [
        {
          input: {
            TableCtor: CatalogTable,
          },
          expected: CatalogTable,
        },
        {
          input: {
            TableCtor: AlphaCatalogTable,
          },
          expected: AlphaCatalogTable,
        },
        {
          input: {
            TableCtor: BetaCatalogTable,
          },
          expected: BetaCatalogTable,
        },
      ]

      test.each(cases)('TableCtor: $input.TableCtor.name', ({ input, expected }) => {
        const table = new input.TableCtor({
          text: '',
        })

        const received = table.Ctor

        expect(received)
          .toBe(expected)
      })
    })
  })
})

describe('CatalogTable', () => {
  describe('#collectRows()', () => {
    describe('should collect the rows of the origin table', () => {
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
            {
              name: 'acme-api',
              cells: {
                Origin: 'acme-api',
                Boilerplate: 'acme/api-template',
                Role: 'backend',
              },
            },
            {
              name: 'acme-web',
              cells: {
                Origin: 'acme-web',
                Boilerplate: 'none',
                Role: 'a web frontend',
              },
            },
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
            {
              name: 'acme-api',
              cells: {
                Origin: 'acme-api',
                Role: 'backend',
              },
            },
          ],
        },
        {
          input: {
            text: '| Origin | Role |\n|---|---|\n| acme-api |\n',
          },
          expected: [
            {
              name: 'acme-api',
              cells: {
                Origin: 'acme-api',
              },
            },
          ],
        },
        {
          input: {
            text: '| Origin | Role |\n|---|---|\n| acme-api | a \\| b |\n| acme-web | tail \\| |\n',
          },
          expected: [
            {
              name: 'acme-api',
              cells: {
                Origin: 'acme-api',
                Role: 'a | b',
              },
            },
            {
              name: 'acme-web',
              cells: {
                Origin: 'acme-web',
                Role: 'tail |',
              },
            },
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
        const table = new CatalogTable({
          text: input.text,
        })

        const received = table.collectRows()

        expect(received)
          .toEqual(expected)
      })
    })
  })
})

describe('CatalogTable', () => {
  describe('#buildRow()', () => {
    describe('should build a row with the cells by column heading', () => {
      const cases = [
        {
          input: {
            headings: ['Origin', 'Role'],
            line: '| acme-api | backend |',
          },
          expected: {
            name: 'acme-api',
            cells: {
              Origin: 'acme-api',
              Role: 'backend',
            },
          },
        },
        {
          input: {
            headings: ['Origin', 'Role'],
            line: '| acme-api |',
          },
          expected: {
            name: 'acme-api',
            cells: {
              Origin: 'acme-api',
            },
          },
        },
        {
          input: {
            headings: ['Origin'],
            line: '| acme-api | backend |',
          },
          expected: {
            name: 'acme-api',
            cells: {
              Origin: 'acme-api',
            },
          },
        },
        {
          input: {
            headings: ['Origin', 'Role'],
            line: '|',
          },
          expected: {
            name: '',
            cells: {
              Origin: '',
            },
          },
        },
      ]

      test.each(cases)('headings: $input.headings, line: $input.line', ({ input, expected }) => {
        const table = new CatalogTable({
          text: '',
        })

        const received = table.buildRow(input)

        expect(received)
          .toEqual(expected)
      })
    })
  })
})
