import fs from 'node:fs'
import os from 'node:os'
import path from 'node:path'

import EquipRecordDirectory from '../../../lib/equip/EquipRecordDirectory.js'

describe('EquipRecordDirectory', () => {
  const rootPath = fs.mkdtempSync(path.join(os.tmpdir(), 'hora-records-'))

  const writeRecord = ({ name, text }) => {
    fs.mkdirSync(path.join(rootPath, '.hora'), { recursive: true })
    fs.writeFileSync(path.join(rootPath, '.hora', `${name}.json`), text)
  }

  beforeEach(() => {
    fs.rmSync(path.join(rootPath, '.hora'), { recursive: true, force: true })
  })

  afterAll(() => {
    fs.rmSync(rootPath, { recursive: true, force: true })
  })

  describe('#isEquipped()', () => {
    const cases = [
      {
        input: { name: 'pack', text: JSON.stringify({ installations: { '.claude/skills': { skillNames: ['a'] } } }) },
        expected: true,
      },
      {
        input: { name: 'pack', text: JSON.stringify({ installations: { '.claude/skills': { entryNames: ['a'] } } }) },
        expected: true,
      },
      {
        input: { name: 'pack', text: JSON.stringify({ installations: { '.claude/skills': { skillNames: [] } } }) },
        expected: false,
      },
      {
        input: { name: 'pack', text: JSON.stringify({ installations: {} }) },
        expected: false,
      },
      {
        input: { name: 'pack', text: JSON.stringify({ installations: null }) },
        expected: false,
      },
      {
        input: { name: 'pack', text: JSON.stringify({ installations: { '.claude/skills': { skillNames: 'a' } } }) },
        expected: false,
      },
      {
        input: { name: 'pack', text: '{broken' },
        expected: false,
      },
      {
        input: { name: 'other', text: JSON.stringify({ installations: { '.claude/skills': { skillNames: ['a'] } } }) },
        expected: false,
      },
    ]

    test.each(cases)('name: $input.name, text: $input.text', ({ input, expected }) => {
      writeRecord(input)

      const received = EquipRecordDirectory.create({ workingDirectoryPath: rootPath })
        .isEquipped({ recordName: 'pack' })

      expect(received)
        .toBe(expected)
    })

    test('should be false without a .hora directory', () => {
      const received = EquipRecordDirectory.create({ workingDirectoryPath: rootPath })
        .isEquipped({ recordName: 'pack' })

      expect(received)
        .toBe(false)
    })
  })

  describe('#collectAllNames()', () => {
    test('should gather the names of every record and installation', () => {
      writeRecord({ name: 'equip-core', text: JSON.stringify({ installations: { first: { entryNames: ['hora'] } } }) })
      writeRecord({ name: 'pack', text: JSON.stringify({ installations: { first: { skillNames: ['x', 'y'] }, second: { skillNames: ['z'] } } }) })

      const received = EquipRecordDirectory.create({ workingDirectoryPath: rootPath })
        .collectAllNames()
        .toSorted()

      expect(received)
        .toEqual(['hora', 'x', 'y', 'z'])
    })
  })
})
