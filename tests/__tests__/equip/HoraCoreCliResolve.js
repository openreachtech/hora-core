import HoraCoreCli from '../../../lib/equip/HoraCoreCli.js'
import StackResolveCommand from '../../../lib/equip/StackResolveCommand.js'
import StackResolvedFile from '../../../lib/equip/StackResolvedFile.js'

import ResolveProjectFixture from '../../tools/ResolveProjectFixture.js'

const resolvedRelativePath = '.hora/stack/resolved.json'

const buildLogger = () => ({
  log: () => {},
  error: () => {},
})

const runCli = ({ fixture, logger, args }) => HoraCoreCli.create({
  args,
  workingDirectoryPath: fixture.rootPath,
  logger,
})
  .run()

describe('HoraCoreCli', () => {
  describe('.createStackResolvedFile()', () => {
    describe('should make a resolved file of the working directory', () => {
      const cases = [
        {
          input: {
            workingDirectoryPath: '/tmp/acme',
          },
        },
        {
          input: {
            workingDirectoryPath: '/tmp/sample-app',
          },
        },
      ]

      test.each(cases)('workingDirectoryPath: $input.workingDirectoryPath', ({ input }) => {
        const received = HoraCoreCli.createStackResolvedFile(input)

        expect(received)
          .toBeInstanceOf(StackResolvedFile)
        expect(received)
          .toHaveProperty('workingDirectoryPath', input.workingDirectoryPath)
      })
    })
  })
})

describe('HoraCoreCli', () => {
  describe('#runResolve()', () => {
    describe('when the stack resolves', () => {
      test('should write the resolved file and exit with 0', () => {
        const fixture = ResolveProjectFixture.create()
        const logger = buildLogger()
        const errorSpy = jest.spyOn(logger, 'error')

        jest.spyOn(StackResolveCommand, 'readHoraCoreVersion')
          .mockReturnValue('0.19.0')
        fixture.installSampleProject()

        const received = runCli({
          fixture,
          logger,
          args: ['resolve'],
        })
        const text = fixture.readText({ relativePath: resolvedRelativePath })

        fixture.remove()

        expect(received)
          .toBe(0)
        expect(JSON.parse(text).stack.backend)
          .toBe('acme-api')
        expect(errorSpy)
          .not
          .toHaveBeenCalled()
      })
    })

    describe('when a package is installed but not equipped', () => {
      test('should report the stop, exit with 1 and keep the previous file', () => {
        const fixture = ResolveProjectFixture.create()
        const logger = buildLogger()
        const errorSpy = jest.spyOn(logger, 'error')

        jest.spyOn(StackResolveCommand, 'readHoraCoreVersion')
          .mockReturnValue('0.19.0')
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

        const received = runCli({
          fixture,
          logger,
          args: ['resolve'],
        })
        const text = fixture.readText({ relativePath: resolvedRelativePath })

        fixture.remove()

        expect(received)
          .toBe(1)
        expect(errorSpy)
          .toHaveBeenCalledWith(expect.stringContaining('hora-skills-sample-extra install'))
        expect(text)
          .toBe('previous\n')
      })
    })

    describe('when the usage is asked for', () => {
      test('should list resolve', () => {
        const fixture = ResolveProjectFixture.create()
        const logger = buildLogger()
        const logSpy = jest.spyOn(logger, 'log')

        runCli({
          fixture,
          logger,
          args: ['help'],
        })

        fixture.remove()

        expect(logSpy)
          .toHaveBeenCalledWith(expect.stringContaining('resolve'))
      })
    })
  })
})
