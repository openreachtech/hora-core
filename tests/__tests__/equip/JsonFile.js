import fs from 'node:fs'
import os from 'node:os'
import path from 'node:path'

import JsonFile from '../../../lib/equip/JsonFile.js'

describe('JsonFile', () => {
  const directoryPath = fs.mkdtempSync(path.join(os.tmpdir(), 'hora-json-file-'))

  afterAll(() => {
    fs.rmSync(directoryPath, { recursive: true, force: true })
  })

  describe('#isPresent()', () => {
    test('should be false for an absent file', () => {
      const file = JsonFile.create({ filePath: path.join(directoryPath, 'absent.json') })

      const received = file.isPresent()

      expect(received)
        .toBe(false)
    })
  })

  describe('#loadContent()', () => {
    const cases = [
      { input: { text: '{"key":1}' }, expected: { hash: { key: 1 }, isReadable: true } },
      { input: { text: 'null' }, expected: { hash: null, isReadable: true } },
      { input: { text: '{broken' }, expected: { hash: null, isReadable: false } },
      { input: { text: '' }, expected: { hash: null, isReadable: false } },
    ]

    test.each(cases)('text: $input.text', ({ input, expected }) => {
      const filePath = path.join(directoryPath, 'sample.json')

      fs.writeFileSync(filePath, input.text)

      const received = JsonFile.create({ filePath })
        .loadContent()

      expect(received)
        .toEqual(expected)
    })

    test('should report an absent file as unreadable', () => {
      const file = JsonFile.create({ filePath: path.join(directoryPath, 'absent.json') })

      const received = file.loadContent()

      expect(received)
        .toEqual({ hash: null, isReadable: false })
    })
  })
})
