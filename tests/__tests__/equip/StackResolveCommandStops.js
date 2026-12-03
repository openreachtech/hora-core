import fs from 'node:fs'
import path from 'node:path'

import StackResolveCommand from '../../../lib/equip/StackResolveCommand.js'
import StackResolvedFile from '../../../lib/equip/StackResolvedFile.js'

import ResolveProjectFixture from '../../tools/ResolveProjectFixture.js'

describe('StackResolveCommand stops', () => {
  const fixture = ResolveProjectFixture.create()
  const resolvedRelativePath = '.hora/stack/resolved.json'
  const declarationRelativePath = 'node_modules/@openreachtech/hora-skills-sample-core/dist/hora-package.json'

  const runResolve = () => StackResolveCommand.create({
    workingDirectoryPath: fixture.rootPath,
    resolvedFile: StackResolvedFile.create({
      workingDirectoryPath: fixture.rootPath,
    }),
    logger: {
      log: jest.fn(),
      error: jest.fn(),
    },
    horaCoreVersion: '0.19.0',
  })
    .resolveStack()

  beforeEach(() => {
    fs.rmSync(fixture.rootPath, { recursive: true, force: true })
    fs.mkdirSync(fixture.rootPath, { recursive: true })
    fixture.installSampleProject()
    fixture.writeText({ relativePath: resolvedRelativePath, text: 'previous\n' })
  })

  afterAll(() => {
    fixture.remove()
  })

  describe('with a declaration that cannot be read', () => {
    const cases = [
      {
        input: { text: '{broken' },
        expected: '@openreachtech/hora-skills-sample-core has a dist/hora-package.json that is not valid JSON',
      },
      {
        input: { text: 'null' },
        expected: '@openreachtech/hora-skills-sample-core has a dist/hora-package.json that is not an object',
      },
      {
        input: { text: JSON.stringify({ schemaVersion: 1, kind: 'language' }) },
        expected: '@openreachtech/hora-skills-sample-core has a dist/hora-package.json that lacks language',
      },
    ]

    test.each(cases)('text: $input.text', ({ input, expected }) => {
      fixture.writeText({ relativePath: declarationRelativePath, text: input.text })

      expect(() => runResolve())
        .toThrow(expected)
      expect(fixture.readText({ relativePath: resolvedRelativePath }))
        .toBe('previous\n')
    })
  })

  describe('with two packages that declare the same origin', () => {
    test('should name both packages and keep the previous file', () => {
      fixture.installPackage({
        directoryName: 'hora-skills-sample-twin',
        declarationHash: {
          schemaVersion: 1,
          kind: 'origin',
          horaKit: '>=0.1.0 <1.0.0',
          name: 'acme-web',
          role: 'frontend',
          language: 'js-ts',
          template: null,
        },
      })

      expect(() => runResolve())
        .toThrow('acme-web')
      expect(fixture.readText({ relativePath: resolvedRelativePath }))
        .toBe('previous\n')
    })
  })

  describe('with a package installed through a symbolic link', () => {
    test('should read the package behind the link', () => {
      const linkedPath = fixture.buildPath({ relativePath: 'node_modules/@openreachtech/hora-skills-sample-api' })
      const realPath = path.join(fixture.rootPath, 'real-sample-api')

      fs.renameSync(linkedPath, realPath)
      fs.symlinkSync(realPath, linkedPath)

      const received = runResolve()

      expect(received)
        .toBe(0)
      expect(JSON.parse(fixture.readText({ relativePath: resolvedRelativePath })).stack.backend)
        .toBe('acme-api')
    })
  })
})
