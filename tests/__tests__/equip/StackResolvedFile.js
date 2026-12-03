import fs from 'node:fs'
import os from 'node:os'
import path from 'node:path'

import StackResolvedFile from '../../../lib/equip/StackResolvedFile.js'

describe('StackResolvedFile', () => {
  const rootPath = fs.mkdtempSync(path.join(os.tmpdir(), 'hora-resolved-file-'))
  const outsidePath = fs.mkdtempSync(path.join(os.tmpdir(), 'hora-resolved-outside-'))
  const filePath = path.join(rootPath, '.hora', 'stack', 'resolved.json')

  beforeEach(() => {
    fs.rmSync(rootPath, { recursive: true, force: true })
    fs.mkdirSync(rootPath, { recursive: true })
  })

  afterEach(() => {
    jest.restoreAllMocks()
  })

  afterAll(() => {
    fs.rmSync(rootPath, { recursive: true, force: true })
    fs.rmSync(outsidePath, { recursive: true, force: true })
  })

  describe('.serialize()', () => {
    test('should indent by two spaces and end with a newline', () => {
      const received = StackResolvedFile.serialize({ resolvedDocument: { key: [1] } })

      expect(received)
        .toBe('{\n  "key": [\n    1\n  ]\n}\n')
    })
  })

  describe('#readText()', () => {
    test('should be null for an absent file', () => {
      const received = StackResolvedFile.create({ workingDirectoryPath: rootPath })
        .readText()

      expect(received)
        .toBeNull()
    })
  })

  describe('#writeResolved()', () => {
    test('should create the file and the directories above it', () => {
      const file = StackResolvedFile.create({ workingDirectoryPath: rootPath })

      const received = file.writeResolved({ resolvedDocument: { key: 1 } })

      expect(received)
        .toEqual({ isWritten: true })
      expect(fs.readFileSync(filePath, 'utf8'))
        .toBe('{\n  "key": 1\n}\n')
      expect(fs.readdirSync(path.dirname(filePath)))
        .toEqual(['resolved.json'])
    })

    test('should replace a file that holds other content', () => {
      fs.mkdirSync(path.dirname(filePath), { recursive: true })
      fs.writeFileSync(filePath, 'previous\n')

      const received = StackResolvedFile.create({ workingDirectoryPath: rootPath })
        .writeResolved({ resolvedDocument: { key: 2 } })

      expect(received)
        .toEqual({ isWritten: true })
      expect(fs.readFileSync(filePath, 'utf8'))
        .toBe('{\n  "key": 2\n}\n')
    })

    test('should not touch a file that already holds the document', () => {
      const file = StackResolvedFile.create({ workingDirectoryPath: rootPath })

      file.writeResolved({ resolvedDocument: { key: 3 } })

      const renameSpy = jest.spyOn(fs, 'renameSync')
      const received = file.writeResolved({ resolvedDocument: { key: 3 } })

      expect(received)
        .toEqual({ isWritten: false })
      expect(renameSpy)
        .not
        .toHaveBeenCalled()
    })

    test('should refuse a directory that is a symbolic link and write nothing', () => {
      fs.symlinkSync(outsidePath, path.join(rootPath, '.hora'))

      expect(() => StackResolvedFile.create({ workingDirectoryPath: rootPath })
        .writeResolved({ resolvedDocument: { key: 4 } }))
        .toThrow('is reached through a symbolic link')
      expect(fs.readdirSync(outsidePath))
        .toEqual([])
    })

    test('should refuse a file that is a symbolic link and keep its target', () => {
      const targetPath = path.join(outsidePath, 'target.json')

      fs.writeFileSync(targetPath, 'outside\n')
      fs.mkdirSync(path.dirname(filePath), { recursive: true })
      fs.symlinkSync(targetPath, filePath)

      expect(() => StackResolvedFile.create({ workingDirectoryPath: rootPath })
        .writeResolved({ resolvedDocument: { key: 5 } }))
        .toThrow('is reached through a symbolic link')
      expect(fs.readFileSync(targetPath, 'utf8'))
        .toBe('outside\n')
    })

    test('should keep the previous file and leave no temporary file when the rename fails', () => {
      fs.mkdirSync(path.dirname(filePath), { recursive: true })
      fs.writeFileSync(filePath, 'previous\n')
      jest.spyOn(fs, 'renameSync')
        .mockImplementation(() => {
          throw new Error('disk full')
        })

      expect(() => StackResolvedFile.create({ workingDirectoryPath: rootPath })
        .writeResolved({ resolvedDocument: { key: 6 } }))
        .toThrow('disk full')
      expect(fs.readFileSync(filePath, 'utf8'))
        .toBe('previous\n')
      expect(fs.readdirSync(path.dirname(filePath)))
        .toEqual(['resolved.json'])
    })
  })
})
