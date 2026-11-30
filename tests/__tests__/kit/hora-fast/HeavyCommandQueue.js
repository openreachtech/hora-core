import {
  spawn,
  spawnSync,
} from 'node:child_process'
import {
  existsSync,
  mkdtempSync,
  readdirSync,
  readFileSync,
  rmSync,
  writeFileSync,
} from 'node:fs'
import {
  tmpdir,
} from 'node:os'
import {
  join,
} from 'node:path'
import {
  setTimeout as sleep,
} from 'node:timers/promises'

import HeavyCommandQueue from '../../../../kit/skills/hora-fast/scripts/HeavyCommandQueue.mjs'

const queueModuleUrl = new URL('../../../../kit/skills/hora-fast/scripts/HeavyCommandQueue.mjs', import.meta.url)

/**
 * Get the PID of a process that has already exited.
 *
 * @returns {number} PID nobody holds.
 */
function obtainDeadPid () {
  return spawnSync(process.execPath, ['-e', '']).pid
}

/**
 * Write a ticket by hand, as another caller would have left it.
 *
 * @param {{
 *   directoryPath: string
 *   ticketName: string
 *   pid: number
 * }} params - Parameters.
 */
function writeTicket ({
  directoryPath,
  ticketName,
  pid,
}) {
  writeFileSync(
    join(directoryPath, ticketName),
    JSON.stringify({
      pid,
      command: 'npx jest',
      startedAt: '2026-11-30T00:00:00.000Z',
    })
  )
}

/**
 * Start a caller in its own process that holds the queue for a while.
 *
 * @param {{
 *   directoryPath: string
 *   logPath: string
 *   label: string
 * }} params - Parameters.
 * @returns {Promise<number>} Exit code of the caller.
 */
function runCaller ({
  directoryPath,
  logPath,
  label,
}) {
  const code = `
    import { appendFileSync } from 'node:fs'
    import { setTimeout as sleep } from 'node:timers/promises'
    import HeavyCommandQueue from ${JSON.stringify(queueModuleUrl.href)}

    const queue = HeavyCommandQueue.create({
      directoryPath: ${JSON.stringify(directoryPath)},
      command: ${JSON.stringify(label)},
      pollMilliseconds: 50,
    })

    await queue.enter()
    appendFileSync(${JSON.stringify(logPath)}, 'start ${label}\\n')
    await sleep(400)
    appendFileSync(${JSON.stringify(logPath)}, 'end ${label}\\n')
    queue.leave()
  `

  return new Promise(resolve => {
    spawn(process.execPath, ['--input-type=module', '-e', code], { stdio: 'inherit' })
      .on('exit', resolve)
  })
}

/**
 * Wait until a directory holds at least one ticket.
 *
 * @param {string} directoryPath - Directory to watch.
 * @returns {Promise<void>} Resolves once a ticket is there.
 */
async function waitForTicket (directoryPath) {
  if (existsSync(directoryPath) && readdirSync(directoryPath)
    .some(it => it.endsWith('.json'))) {
    return
  }

  await sleep(20)
  await waitForTicket(directoryPath)
}

describe('HeavyCommandQueue', () => {
  const sandbox = {
    directoryPath: '',
  }

  beforeEach(() => {
    sandbox.directoryPath = mkdtempSync(join(tmpdir(), 'hora-heavy-test-'))
  })

  afterEach(() => {
    rmSync(sandbox.directoryPath, { recursive: true, force: true })
  })

  describe('#enter()', () => {
    describe('when two callers arrive together', () => {
      test('should run them one after the other, in arrival order', async () => {
        const queuePath = join(sandbox.directoryPath, 'hora-heavy.lock')
        const logPath = join(sandbox.directoryPath, 'order.log')

        const first = runCaller({ directoryPath: queuePath, logPath, label: 'A' })

        await waitForTicket(queuePath)

        const second = runCaller({ directoryPath: queuePath, logPath, label: 'B' })

        await expect(Promise.all([first, second]))
          .resolves
          .toEqual([0, 0])

        expect(readFileSync(logPath, 'utf8'))
          .toBe('start A\nend A\nstart B\nend B\n')
        expect(readdirSync(queuePath))
          .toEqual([])
      })
    })

    describe('when the holder or a waiter ahead has died', () => {
      const cases = [
        {
          title: 'a dead holder',
          sequences: ['000000000001'],
        },
        {
          title: 'a dead holder and a dead waiter',
          sequences: [
            '000000000001',
            '000000000002',
          ],
        },
      ]

      test.each(cases)('should treat $title as free', async ({ sequences }) => {
        const deadPid = obtainDeadPid()

        sequences.forEach(sequence => {
          writeTicket({ directoryPath: sandbox.directoryPath, ticketName: `${sequence}-${deadPid}.json`, pid: deadPid })
        })

        const queue = HeavyCommandQueue.create({
          directoryPath: sandbox.directoryPath,
          command: 'npx jest',
          pollMilliseconds: 50,
        })

        await queue.enter()

        expect(readdirSync(sandbox.directoryPath))
          .toHaveLength(1)

        queue.leave()

        expect(readdirSync(sandbox.directoryPath))
          .toEqual([])
      })
    })

    describe('when a live ticket already sits in the queue', () => {
      test('should wait behind it, whatever number it carries', async () => {
        const holderName = `999999999999-${process.pid}.json`

        writeTicket({
          directoryPath: sandbox.directoryPath,
          ticketName: holderName,
          pid: process.pid,
        })

        const state = {
          isEntered: false,
        }
        const queue = HeavyCommandQueue.create({
          directoryPath: sandbox.directoryPath,
          command: 'npm ci',
          pollMilliseconds: 50,
        })

        const entered = queue.enter()
          .then(() => {
            state.isEntered = true
          })

        await sleep(200)

        expect(state.isEntered)
          .toBe(false)

        rmSync(join(sandbox.directoryPath, holderName))
        await entered
        queue.leave()
      })
    })

    describe('when a live caller holds the queue', () => {
      test('should report the holder while it waits', async () => {
        writeTicket({
          directoryPath: sandbox.directoryPath,
          ticketName: `000000000001-${process.pid}.json`,
          pid: process.pid,
        })

        const holders = []
        const queue = HeavyCommandQueue.create({
          directoryPath: sandbox.directoryPath,
          command: 'npm ci',
          pollMilliseconds: 50,
          onWait: holder => holders.push(holder),
        })

        const entered = queue.enter()

        await sleep(200)
        rmSync(join(sandbox.directoryPath, `000000000001-${process.pid}.json`))
        await entered
        queue.leave()

        expect(holders)
          .toEqual([
            {
              pid: process.pid,
              command: 'npx jest',
              startedAt: '2026-11-30T00:00:00.000Z',
            },
          ])
      })
    })
  })
})
