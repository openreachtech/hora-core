import fs from 'node:fs'

import HoraCoreCli from '../../../lib/equip/HoraCoreCli.js'
import StackResolveCommand from '../../../lib/equip/StackResolveCommand.js'

import ResolveProjectFixture from '../../tools/ResolveProjectFixture.js'

describe('HoraCoreCli resolve', () => {
  const fixture = ResolveProjectFixture.create()
  const resolvedRelativePath = '.hora/stack/resolved.json'

  const runCli = ({ logger }) => HoraCoreCli.create({
    args: ['resolve'],
    workingDirectoryPath: fixture.rootPath,
    logger,
  })
    .run()

  beforeEach(() => {
    fs.rmSync(fixture.rootPath, { recursive: true, force: true })
    fs.mkdirSync(fixture.rootPath, { recursive: true })
    jest.spyOn(StackResolveCommand, 'readHoraCoreVersion')
      .mockReturnValue('0.19.0')
  })

  afterEach(() => {
    jest.restoreAllMocks()
  })

  afterAll(() => {
    fixture.remove()
  })

  test('should write the resolved file and exit with 0', () => {
    const logger = { log: jest.fn(), error: jest.fn() }

    fixture.installSampleProject()

    const received = runCli({ logger })

    expect(received)
      .toBe(0)
    expect(JSON.parse(fixture.readText({ relativePath: resolvedRelativePath })).stack.backend)
      .toBe('acme-api')
    expect(logger.error)
      .not
      .toHaveBeenCalled()
  })

  test('should report a stop, exit with 1 and keep the previous file', () => {
    const logger = { log: jest.fn(), error: jest.fn() }

    fixture.installSampleProject()
    fixture.installPackage({
      directoryName: 'hora-skills-sample-extra',
      skillNames: ['sample-extra'],
      isEquipped: false,
    })
    fixture.writeText({ relativePath: resolvedRelativePath, text: 'previous\n' })

    const received = runCli({ logger })

    expect(received)
      .toBe(1)
    expect(logger.error)
      .toHaveBeenCalledWith(expect.stringContaining('hora-skills-sample-extra install'))
    expect(fixture.readText({ relativePath: resolvedRelativePath }))
      .toBe('previous\n')
  })

  test('should list resolve in the usage', () => {
    const logger = { log: jest.fn(), error: jest.fn() }

    HoraCoreCli.create({
      args: ['help'],
      workingDirectoryPath: fixture.rootPath,
      logger,
    })
      .run()

    expect(logger.log)
      .toHaveBeenCalledWith(expect.stringContaining('resolve'))
  })
})
