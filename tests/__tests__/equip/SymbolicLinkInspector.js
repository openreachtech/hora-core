import fs from 'node:fs'
import os from 'node:os'
import path from 'node:path'

import SymbolicLinkInspector from '../../../lib/equip/SymbolicLinkInspector.js'

describe('SymbolicLinkInspector', () => {
  describe('#buildPathSteps()', () => {
    const cases = [
      {
        input: { basePath: '/repo', targetPath: '/repo/.hora/stack/resolved.json' },
        expected: ['/repo/.hora', '/repo/.hora/stack', '/repo/.hora/stack/resolved.json'],
      },
      {
        input: { basePath: '/repo', targetPath: '/repo' },
        expected: [],
      },
    ]

    test.each(cases)('targetPath: $input.targetPath', ({ input, expected }) => {
      const inspector = SymbolicLinkInspector.create({ basePath: input.basePath })

      const received = inspector.buildPathSteps({ targetPath: input.targetPath })

      expect(received)
        .toEqual(expected)
    })
  })

  describe('#isReachedThroughSymbolicLink()', () => {
    const rootPath = fs.mkdtempSync(path.join(os.tmpdir(), 'hora-links-'))
    const outsidePath = fs.mkdtempSync(path.join(os.tmpdir(), 'hora-outside-'))

    beforeEach(() => {
      fs.rmSync(rootPath, { recursive: true, force: true })
      fs.mkdirSync(rootPath, { recursive: true })
    })

    afterAll(() => {
      fs.rmSync(rootPath, { recursive: true, force: true })
      fs.rmSync(outsidePath, { recursive: true, force: true })
    })

    test('should be true when a directory above the target is a link', () => {
      fs.symlinkSync(outsidePath, path.join(rootPath, '.hora'))

      const received = SymbolicLinkInspector.create({ basePath: rootPath })
        .isReachedThroughSymbolicLink({ targetPath: path.join(rootPath, '.hora', 'stack', 'resolved.json') })

      expect(received)
        .toBe(true)
    })

    test('should be true when the target itself is a link', () => {
      fs.mkdirSync(path.join(rootPath, '.hora', 'stack'), { recursive: true })
      fs.symlinkSync(path.join(outsidePath, 'x.json'), path.join(rootPath, '.hora', 'stack', 'resolved.json'))

      const received = SymbolicLinkInspector.create({ basePath: rootPath })
        .isReachedThroughSymbolicLink({ targetPath: path.join(rootPath, '.hora', 'stack', 'resolved.json') })

      expect(received)
        .toBe(true)
    })

    test('should be false when nothing is a link or the path is absent', () => {
      const received = SymbolicLinkInspector.create({ basePath: rootPath })
        .isReachedThroughSymbolicLink({ targetPath: path.join(rootPath, '.hora', 'stack', 'resolved.json') })

      expect(received)
        .toBe(false)
    })
  })
})
