import fs from 'node:fs'

import StackResolveCommand from '../../../lib/equip/StackResolveCommand.js'
import StackResolvedFile from '../../../lib/equip/StackResolvedFile.js'

import ResolveProjectFixture from '../../tools/ResolveProjectFixture.js'

const resolvedRelativePath = '.hora/stack/resolved.json'
const declarationRelativePath = 'node_modules/@openreachtech/hora-skills-sample-core/dist/hora-package.json'

const runResolve = ({ fixture }) => StackResolveCommand.create({
  workingDirectoryPath: fixture.rootPath,
  resolvedFile: StackResolvedFile.create({
    workingDirectoryPath: fixture.rootPath,
  }),
  logger: {
    log: () => {},
    error: () => {},
  },
  horaCoreVersion: '0.19.0',
})
  .resolveStack()

const buildStackHash = (overrides = {}) => ({
  schemaVersion: 1,
  topology: 'spa',
  backend: 'acme-api',
  frontends: ['acme-web'],
  defaultProtocol: 'graphql@1',
  layout: 'multi-repo',
  ...overrides,
})

describe('StackResolveCommand', () => {
  describe('#resolveStack()', () => {
    describe('with a declaration that cannot be read', () => {
      const cases = [
        {
          input: {
            text: '{broken',
          },
          expected: '@openreachtech/hora-skills-sample-core has a dist/hora-package.json that is not valid JSON',
        },
        {
          input: {
            text: 'null',
          },
          expected: '@openreachtech/hora-skills-sample-core has a dist/hora-package.json that is not an object',
        },
        {
          input: {
            text: JSON.stringify({
              schemaVersion: 1,
              kind: 'language',
            }),
          },
          expected: '@openreachtech/hora-skills-sample-core has a dist/hora-package.json that lacks language',
        },
      ]

      test.each(cases)('text: $input.text', ({ input, expected }) => {
        const fixture = ResolveProjectFixture.create()

        fixture.installSampleProject()
        fixture.writeText({
          relativePath: resolvedRelativePath,
          text: 'previous\n',
        })
        fixture.writeText({
          relativePath: declarationRelativePath,
          text: input.text,
        })

        const resolve = () => runResolve({ fixture })

        expect(resolve)
          .toThrow(expected)

        const text = fixture.readText({ relativePath: resolvedRelativePath })

        fixture.remove()

        expect(text)
          .toBe('previous\n')
      })
    })

    describe('with a declaration that does not fit', () => {
      const cases = [
        {
          input: {
            horaKit: '>=1.0.0 <2.0.0',
          },
          expected: '@openreachtech/hora-skills-sample-core requires hora-core >=1.0.0 <2.0.0',
        },
        {
          input: {
            horaKit: '^0.1.0',
          },
          expected: '@openreachtech/hora-skills-sample-core has a horaKit range that cannot be read: ^0.1.0',
        },
      ]

      test.each(cases)('horaKit: $input.horaKit', ({ input, expected }) => {
        const fixture = ResolveProjectFixture.create()

        fixture.installSampleProject()
        fixture.installPackage({
          directoryName: 'hora-skills-sample-core',
          declarationHash: {
            schemaVersion: 1,
            kind: 'principles',
            horaKit: input.horaKit,
            skillLanguages: {},
          },
          skillNames: ['sample-principles-js', 'sample-principles-any'],
        })
        fixture.writeText({
          relativePath: resolvedRelativePath,
          text: 'previous\n',
        })

        const resolve = () => runResolve({ fixture })

        expect(resolve)
          .toThrow(expected)

        const text = fixture.readText({ relativePath: resolvedRelativePath })

        fixture.remove()

        expect(text)
          .toBe('previous\n')
      })
    })

    describe('with a package that is installed but not equipped', () => {
      test('should name the install command and keep the previous file', () => {
        const fixture = ResolveProjectFixture.create()

        fixture.installSampleProject()
        fixture.installPackage({
          directoryName: 'hora-skills-sample-extra',
          skillNames: ['sample-extra'],
          isEquipped: false,
        })
        fixture.writeText({
          relativePath: resolvedRelativePath,
          text: 'previous\n',
        })

        const resolve = () => runResolve({ fixture })

        expect(resolve)
          .toThrow('@openreachtech/hora-skills-sample-extra is installed but not equipped. Add `hora-skills-sample-extra install`')

        const text = fixture.readText({ relativePath: resolvedRelativePath })

        fixture.remove()

        expect(text)
          .toBe('previous\n')
      })
    })

    describe('with a package that is not equipped, in a project whose package.json carries the init script', () => {
      const cases = [
        {
          input: {
            scriptHash: { 'hora:init': 'sh scripts/hora-init.sh' },
          },
          expected: '@openreachtech/hora-skills-sample-extra is installed but not equipped. Run `npm run hora:init`, which has to run `hora-skills-sample-extra install`.',
        },
        {
          input: {
            scriptHash: { lint: 'eslint .' },
          },
          expected: "@openreachtech/hora-skills-sample-extra is installed but not equipped. Add `hora-skills-sample-extra install` to the project's install step and run it.",
        },
      ]

      test.each(cases)('scriptHash: $input.scriptHash', ({ input, expected }) => {
        const fixture = ResolveProjectFixture.create()

        fixture.installSampleProject()
        fixture.installPackage({
          directoryName: 'hora-skills-sample-extra',
          skillNames: ['sample-extra'],
          isEquipped: false,
        })
        fixture.writeJson({
          relativePath: 'package.json',
          hash: {
            name: 'sample-app',
            scripts: input.scriptHash,
          },
        })
        fixture.writeText({
          relativePath: resolvedRelativePath,
          text: 'previous\n',
        })

        const resolve = () => runResolve({ fixture })

        expect(resolve)
          .toThrow(expected)

        const text = fixture.readText({ relativePath: resolvedRelativePath })

        fixture.remove()

        expect(text)
          .toBe('previous\n')
      })
    })

    describe('with a package upgraded after its installer last ran, in a project whose package.json carries the init script', () => {
      test('should name the init script and keep the previous file', () => {
        const fixture = ResolveProjectFixture.create()

        fixture.installSampleProject()
        fixture.installPackage({
          directoryName: 'hora-skills-sample-extra',
          version: '1.1.0',
          recordVersion: '1.0.0',
          skillNames: ['sample-extra'],
        })
        fixture.writeJson({
          relativePath: 'package.json',
          hash: {
            name: 'sample-app',
            scripts: { 'hora:init': 'sh scripts/hora-init.sh' },
          },
        })
        fixture.writeText({
          relativePath: resolvedRelativePath,
          text: 'previous\n',
        })

        const resolve = () => runResolve({ fixture })

        expect(resolve)
          .toThrow('@openreachtech/hora-skills-sample-extra is 1.1.0, and its installer last ran for 1.0.0. Run `npm run hora:init`, which has to run `hora-skills-sample-extra install`.')

        const text = fixture.readText({ relativePath: resolvedRelativePath })

        fixture.remove()

        expect(text)
          .toBe('previous\n')
      })
    })

    describe('with a package upgraded after its installer last ran', () => {
      test('should name the install command and keep the previous file', () => {
        const fixture = ResolveProjectFixture.create()

        fixture.installSampleProject()
        fixture.installPackage({
          directoryName: 'hora-skills-sample-extra',
          version: '1.1.0',
          recordVersion: '1.0.0',
          skillNames: ['sample-extra'],
        })
        fixture.writeText({
          relativePath: resolvedRelativePath,
          text: 'previous\n',
        })

        const resolve = () => runResolve({ fixture })

        expect(resolve)
          .toThrow('@openreachtech/hora-skills-sample-extra is 1.1.0, and its installer last ran for 1.0.0. Run `hora-skills-sample-extra install` again.')

        const text = fixture.readText({ relativePath: resolvedRelativePath })

        fixture.remove()

        expect(text)
          .toBe('previous\n')
      })
    })

    describe('with a skill removed after its installer ran', () => {
      test('should name the install command and keep the previous file', () => {
        const fixture = ResolveProjectFixture.create()

        fixture.installSampleProject()
        fixture.installPackage({
          directoryName: 'hora-skills-sample-extra',
          skillNames: ['sample-extra'],
        })
        fs.rmSync(
          fixture.buildPath({ relativePath: '.claude/skills/sample-extra' }),
          { recursive: true }
        )
        fixture.writeText({
          relativePath: resolvedRelativePath,
          text: 'previous\n',
        })

        const resolve = () => runResolve({ fixture })

        expect(resolve)
          .toThrow('@openreachtech/hora-skills-sample-extra is recorded as equipped, but .claude/skills/sample-extra is missing. Run `hora-skills-sample-extra install` again, with the same `--dir` if one was given.')

        const text = fixture.readText({ relativePath: resolvedRelativePath })

        fixture.remove()

        expect(text)
          .toBe('previous\n')
      })
    })

    describe('with origins that cannot make one stack', () => {
      const cases = [
        {
          input: {
            directoryName: 'hora-skills-sample-twin',
            originName: 'acme-web',
            role: 'frontend',
            language: 'js-ts',
          },
          expected: 'acme-web is declared by more than one package',
        },
        {
          input: {
            directoryName: 'hora-skills-sample-other',
            originName: 'acme-other',
            role: 'backend',
            language: 'python',
          },
          expected: 'acme-api, acme-other',
        },
      ]

      test.each(cases)('originName: $input.originName', ({ input, expected }) => {
        const fixture = ResolveProjectFixture.create()

        fixture.installSampleProject()
        fixture.installPackage({
          directoryName: input.directoryName,
          declarationHash: {
            schemaVersion: 1,
            kind: 'origin',
            horaKit: '>=0.1.0 <1.0.0',
            name: input.originName,
            role: input.role,
            language: input.language,
            template: null,
          },
        })
        fixture.writeText({
          relativePath: resolvedRelativePath,
          text: 'previous\n',
        })

        const resolve = () => runResolve({ fixture })

        expect(resolve)
          .toThrow(expected)

        const text = fixture.readText({ relativePath: resolvedRelativePath })

        fixture.remove()

        expect(text)
          .toBe('previous\n')
      })
    })

    describe('with a hora.stack.json that cannot be used', () => {
      const cases = [
        {
          input: {
            text: 'not json',
          },
          expected: 'hora.stack.json is not valid JSON',
        },
        {
          input: {
            text: JSON.stringify(buildStackHash({ layout: 'tree' })),
          },
          expected: 'layout',
        },
        {
          input: {
            text: JSON.stringify(buildStackHash({ frontends: [] })),
          },
          expected: 'frontends',
        },
        {
          input: {
            text: JSON.stringify(buildStackHash({ extra: true })),
          },
          expected: 'extra',
        },
        {
          input: {
            text: JSON.stringify(buildStackHash({ frontends: ['acme-missing'] })),
          },
          expected: 'acme-missing is not an installed origin',
        },
        {
          input: {
            text: JSON.stringify(buildStackHash({ defaultProtocol: 'json-rpc@1' })),
          },
          expected: 'json-rpc@1',
        },
        {
          input: {
            text: JSON.stringify(buildStackHash({ backend: 'acme-web', frontends: ['acme-api'] })),
          },
          expected: 'acme-web',
        },
      ]

      test.each(cases)('should stop on: $expected', ({ input, expected }) => {
        const fixture = ResolveProjectFixture.create()

        fixture.installSampleProject()
        fixture.writeText({
          relativePath: 'hora.stack.json',
          text: input.text,
        })
        fixture.writeText({
          relativePath: resolvedRelativePath,
          text: 'previous\n',
        })

        const resolve = () => runResolve({ fixture })

        expect(resolve)
          .toThrow(expected)

        const text = fixture.readText({ relativePath: resolvedRelativePath })

        fixture.remove()

        expect(text)
          .toBe('previous\n')
      })
    })

    describe('when the rename fails', () => {
      test('should remove the temporary file and keep the previous file', () => {
        const fixture = ResolveProjectFixture.create()

        fixture.installSampleProject()
        fixture.writeText({
          relativePath: resolvedRelativePath,
          text: 'previous\n',
        })
        jest.spyOn(fs, 'renameSync')
          .mockImplementation(() => {
            throw new Error('disk full')
          })

        const resolve = () => runResolve({ fixture })

        expect(resolve)
          .toThrow('disk full')

        const text = fixture.readText({ relativePath: resolvedRelativePath })
        const entryNames = fs.readdirSync(fixture.buildPath({ relativePath: '.hora/stack' }))

        fixture.remove()

        expect(text)
          .toBe('previous\n')
        expect(entryNames)
          .toEqual(['resolved.json'])
      })
    })
  })
})
