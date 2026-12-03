import fs from 'node:fs'
import os from 'node:os'
import path from 'node:path'

import StackFile from '../../../lib/equip/StackFile.js'

describe('StackFile', () => {
  const rootPath = fs.mkdtempSync(path.join(os.tmpdir(), 'hora-stack-file-'))
  const valid = {
    schemaVersion: 1,
    topology: 'spa',
    backend: 'acme-api',
    frontends: ['acme-web'],
    defaultProtocol: 'graphql@1',
    layout: 'multi-repo',
  }

  const writeStack = ({ text }) => {
    fs.writeFileSync(path.join(rootPath, 'hora.stack.json'), text)
  }

  beforeEach(() => {
    fs.rmSync(path.join(rootPath, 'hora.stack.json'), { force: true })
  })

  afterAll(() => {
    fs.rmSync(rootPath, { recursive: true, force: true })
  })

  describe('#readStack()', () => {
    test('should return nothing and no problem without the file', () => {
      const received = StackFile.create({ workingDirectoryPath: rootPath })
        .readStack()

      expect(received)
        .toEqual({ hash: null, problems: [] })
    })

    test('should return the content of a valid file', () => {
      writeStack({ text: JSON.stringify(valid) })

      const received = StackFile.create({ workingDirectoryPath: rootPath })
        .readStack()

      expect(received)
        .toEqual({ hash: valid, problems: [] })
    })

    const cases = [
      { input: { text: 'nope' }, expected: ['hora.stack.json is not valid JSON'] },
      { input: { text: '[]' }, expected: ['hora.stack.json is not an object'] },
      { input: { text: JSON.stringify({ ...valid, schemaVersion: 2 }) }, expected: ['hora.stack.json has an invalid schemaVersion'] },
      { input: { text: JSON.stringify({ ...valid, topology: 'mpa' }) }, expected: ['hora.stack.json has an invalid topology'] },
      { input: { text: JSON.stringify({ ...valid, backend: 'Acme' }) }, expected: ['hora.stack.json has an invalid backend'] },
      { input: { text: JSON.stringify({ ...valid, frontends: [] }) }, expected: ['hora.stack.json has an invalid frontends'] },
      { input: { text: JSON.stringify({ ...valid, frontends: ['a', 'a'] }) }, expected: ['hora.stack.json has an invalid frontends'] },
      { input: { text: JSON.stringify({ ...valid, defaultProtocol: 'graphql' }) }, expected: ['hora.stack.json has an invalid defaultProtocol'] },
      { input: { text: JSON.stringify({ ...valid, layout: 'tree' }) }, expected: ['hora.stack.json has an invalid layout'] },
      { input: { text: JSON.stringify({ ...valid, extra: true }) }, expected: ['hora.stack.json has the unknown key extra'] },
      { input: { text: JSON.stringify({ schemaVersion: 1 }) }, expected: ['hora.stack.json lacks topology', 'hora.stack.json lacks backend', 'hora.stack.json lacks frontends', 'hora.stack.json lacks defaultProtocol', 'hora.stack.json lacks layout'] },
    ]

    test.each(cases)('should name what breaks: $expected', ({ input, expected }) => {
      writeStack({ text: input.text })

      const received = StackFile.create({ workingDirectoryPath: rootPath })
        .readStack()

      expect(received)
        .toEqual({ hash: null, problems: expected })
    })
  })
})
