import StackResolveCommand from '../../../lib/equip/StackResolveCommand.js'
import StackResolvedFile from '../../../lib/equip/StackResolvedFile.js'

import ResolveProjectFixture from '../../tools/ResolveProjectFixture.js'

const resolvedRelativePath = '.hora/stack/resolved.json'

const runResolve = ({ fixture, logger }) => StackResolveCommand.create({
  workingDirectoryPath: fixture.rootPath,
  resolvedFile: StackResolvedFile.create({
    workingDirectoryPath: fixture.rootPath,
  }),
  logger,
  horaCoreVersion: '0.19.0',
})
  .resolveStack()

const createLogger = () => ({
  log: jest.fn(),
  error: jest.fn(),
  warn: jest.fn(),
})

describe('StackResolveCommand', () => {
  describe('#resolveStack()', () => {
    describe('with a project skill that shadows a skill a package ships', () => {
      test('should warn, write the file, and exit zero', () => {
        const fixture = ResolveProjectFixture.create()
        const logger = createLogger()

        fixture.installSampleProject()
        fixture.writeText({
          relativePath: 'kit/skills/hora/SKILL.md',
          text: '# hora\n',
        })

        const received = runResolve({ fixture, logger })
        const resolvedText = fixture.readText({ relativePath: resolvedRelativePath })

        fixture.remove()

        expect(received)
          .toBe(0)
        expect(resolvedText)
          .not.toBeNull()
        expect(logger.warn.mock.calls)
          .toEqual([
            ['kit/skills/hora replaces the hora skill that @openreachtech/hora ships, so the shipped skill never runs. Remove the project copy to use the shipped one.'],
          ])
        expect(logger.error)
          .not.toHaveBeenCalled()
      })
    })

    describe('with no project skill that shadows one', () => {
      test('should not warn', () => {
        const fixture = ResolveProjectFixture.create()
        const logger = createLogger()

        fixture.installSampleProject()
        fixture.writeText({
          relativePath: 'kit/skills/own-skill/SKILL.md',
          text: '# own-skill\n',
        })

        const received = runResolve({ fixture, logger })

        fixture.remove()

        expect(received)
          .toBe(0)
        expect(logger.warn)
          .not.toHaveBeenCalled()
      })
    })

    describe('with a kit/skills that is a plain file', () => {
      test('should write the file, not warn, and exit zero', () => {
        const fixture = ResolveProjectFixture.create()
        const logger = createLogger()

        fixture.installSampleProject()
        fixture.writeText({
          relativePath: 'kit/skills',
          text: 'not a directory\n',
        })

        const received = runResolve({ fixture, logger })
        const resolvedText = fixture.readText({ relativePath: resolvedRelativePath })

        fixture.remove()

        expect(received)
          .toBe(0)
        expect(resolvedText)
          .not.toBeNull()
        expect(logger.warn)
          .not.toHaveBeenCalled()
      })
    })

    describe('with a shadowing skill and a stack that cannot be resolved', () => {
      test('should stop with the reasons and write nothing', () => {
        const fixture = ResolveProjectFixture.create()
        const logger = createLogger()

        fixture.installSampleProject()
        fixture.writeText({
          relativePath: 'kit/skills/hora/SKILL.md',
          text: '# hora\n',
        })
        fixture.writeText({
          relativePath: 'hora.stack.json',
          text: '{broken',
        })

        const act = () => runResolve({ fixture, logger })

        expect(act)
          .toThrow('hora.stack.json is not valid JSON')
        expect(fixture.readText({ relativePath: resolvedRelativePath }))
          .toBeNull()

        fixture.remove()
      })
    })
  })
})
