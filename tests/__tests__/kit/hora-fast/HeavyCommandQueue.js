import {
  execFileSync,
  spawn,
  spawnSync,
} from 'node:child_process'
import {
  chmodSync,
  existsSync,
  mkdirSync,
  mkdtempSync,
  readdirSync,
  readFileSync,
  rmSync,
  symlinkSync,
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
 * Read the start time ps reports for a running process.
 *
 * @param {number} pid - Process to read.
 * @returns {string} Its start time.
 */
function readStartTime (pid) {
  return execFileSync('ps', ['-o', 'lstart=', '-p', String(pid)], {
    encoding: 'utf8',
    env: {
      ...process.env,
      LC_ALL: 'C',
      TZ: 'UTC',
    },
  })
    .trim()
}

/**
 * Leave a process group whose only member is a zombie, by forking a child that its parent never reaps.
 *
 * @returns {Promise<{ zombiePid: number, parent: import('node:child_process').ChildProcess }>} The zombie and its parent.
 */
function startZombieGroup () {
  const parent = spawn('perl', ['-e', '$| = 1; my $pid = fork(); if ($pid == 0) { setpgrp(0, 0); exit 0 } print "$pid\\n"; sleep 10'])

  return new Promise(resolve => {
    parent.stdout.once('data', chunk => {
      resolve({
        zombiePid: Number(String(chunk)
          .trim()),
        parent,
      })
    })
  })
}

/**
 * Write a ticket by hand, as another caller would have left it.
 *
 * @param {{
 *   directoryPath: string
 *   ticketName: string
 *   pid: number
 *   pidStartTime?: string
 *   isHolding?: boolean
 *   childGroupId?: number | null
 *   childStartTime?: string | null
 * }} params - Parameters.
 */
function writeTicket ({
  directoryPath,
  ticketName,
  pid,
  pidStartTime = readStartTime(process.pid),
  isHolding = true,
  childGroupId = null,
  childStartTime = null,
}) {
  writeFileSync(
    join(directoryPath, ticketName),
    JSON.stringify({
      pid,
      pidStartTime,
      isHolding,
      childGroupId,
      childStartTime,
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
 *   holdMilliseconds?: number
 *   startPath?: string | null
 *   timeZone?: string
 * }} params - Parameters.
 * @returns {Promise<number>} Exit code of the caller.
 */
function runCaller ({
  directoryPath,
  logPath,
  label,
  holdMilliseconds = 400,
  startPath = null,
  timeZone = 'UTC',
}) {
  const code = `
    import { appendFileSync, existsSync } from 'node:fs'
    import { setTimeout as sleep } from 'node:timers/promises'
    import HeavyCommandQueue from ${JSON.stringify(queueModuleUrl.href)}

    const startPath = ${JSON.stringify(startPath)}
    const waitForStart = async () => {
      if (startPath === null || existsSync(startPath)) {
        return
      }

      await sleep(1)
      await waitForStart()
    }

    await waitForStart()

    const queue = HeavyCommandQueue.create({
      directoryPath: ${JSON.stringify(directoryPath)},
      command: ${JSON.stringify(label)},
      pollMilliseconds: 50,
    })

    await queue.enter()
    appendFileSync(${JSON.stringify(logPath)}, 'start ${label}\\n')
    await sleep(${holdMilliseconds})
    appendFileSync(${JSON.stringify(logPath)}, 'end ${label}\\n')
    queue.leave()
  `

  return new Promise(resolve => {
    spawn(process.execPath, ['--input-type=module', '-e', code], {
      stdio: 'inherit',
      env: {
        ...process.env,
        TZ: timeZone,
      },
    })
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

    describe('when many callers start at the same instant', () => {
      test('should never let two of them run at once', async () => {
        const queuePath = join(sandbox.directoryPath, 'hora-heavy.lock')
        const logPath = join(sandbox.directoryPath, 'order.log')
        const startPath = join(sandbox.directoryPath, 'start')
        const labels = ['A', 'B', 'C', 'D', 'E', 'F', 'G', 'H']

        const callers = labels.map(label => runCaller({
          directoryPath: queuePath,
          logPath,
          label,
          holdMilliseconds: 30,
          startPath,
        }))

        await sleep(1000)
        writeFileSync(startPath, '')
        await Promise.all(callers)

        const lines = readFileSync(logPath, 'utf8')
          .trimEnd()
          .split('\n')
        const overlaps = lines
          .filter((line, index) => index % 2 === 0)
          .filter((line, pairIndex) => lines[(pairIndex * 2) + 1] !== line.replace('start', 'end'))

        expect(lines)
          .toHaveLength(labels.length * 2)
        expect(overlaps)
          .toEqual([])
      }, 20000)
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
          writeTicket({ directoryPath: sandbox.directoryPath, ticketName: `${sequence}.json`, pid: deadPid })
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
        const holderName = '999999999999.json'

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

    describe('when a caller stalls between reading the queue and claiming its number', () => {
      test('should not take a freed number ahead of the live holder', async () => {
        writeTicket({
          directoryPath: sandbox.directoryPath,
          ticketName: '000000000002.json',
          pid: process.pid,
        })

        const queue = HeavyCommandQueue.create({
          directoryPath: sandbox.directoryPath,
          command: 'npm ci',
          pollMilliseconds: 50,
        })

        jest.spyOn(queue, 'listTickets')
          .mockReturnValueOnce([])

        const state = {
          isEntered: false,
        }
        const entered = queue.enter()
          .then(() => {
            state.isEntered = true
          })

        await sleep(200)

        expect(state.isEntered)
          .toBe(false)

        rmSync(join(sandbox.directoryPath, '000000000002.json'))
        await entered
        queue.leave()
      })
    })

    describe('when a ticket names a PID that another process has since taken', () => {
      test('should treat the ticket as free', async () => {
        writeTicket({
          directoryPath: sandbox.directoryPath,
          ticketName: '000000000001.json',
          pid: process.pid,
          pidStartTime: 'Thu Jan  1 00:00:00 1970',
        })

        const queue = HeavyCommandQueue.create({
          directoryPath: sandbox.directoryPath,
          command: 'npm ci',
          pollMilliseconds: 50,
        })

        const outcome = await Promise.race([
          queue.enter()
            .then(() => 'entered'),
          sleep(500)
            .then(() => 'still waiting'),
        ])

        queue.leave()

        expect(outcome)
          .toBe('entered')
        expect(readdirSync(sandbox.directoryPath))
          .toEqual([])
      })
    })

    describe('when a caller that read the queue first claims a number below a waiting caller', () => {
      test('should keep its place ahead of the waiting caller', async () => {
        writeTicket({
          directoryPath: sandbox.directoryPath,
          ticketName: '000000000002.json',
          pid: process.pid,
          isHolding: false,
        })

        const queue = HeavyCommandQueue.create({
          directoryPath: sandbox.directoryPath,
          command: 'npm ci',
          pollMilliseconds: 50,
        })

        jest.spyOn(queue, 'listTickets')
          .mockReturnValueOnce([])

        const entered = queue.enter()
        const outcome = await Promise.race([
          entered
            .then(() => 'entered'),
          sleep(500)
            .then(() => 'still waiting'),
        ])

        queue.leave()

        expect(outcome)
          .toBe('entered')
        expect(readdirSync(sandbox.directoryPath))
          .toEqual(['000000000002.json'])
      })
    })

    describe('when a stale claim lands ahead of a caller as it starts', () => {
      test('should wait until the stale claim is gone', async () => {
        const queue = HeavyCommandQueue.create({
          directoryPath: sandbox.directoryPath,
          command: 'npm ci',
          pollMilliseconds: 50,
        })
        const markHolding = queue.markHolding.bind(queue)

        jest.spyOn(queue, 'markHolding')
          .mockImplementationOnce(() => {
            markHolding()
            writeTicket({
              directoryPath: sandbox.directoryPath,
              ticketName: '000000000000.json',
              pid: process.pid,
              isHolding: false,
            })
          })

        const state = {
          isEntered: false,
        }
        const entered = queue.enter()
          .then(() => {
            state.isEntered = true
          })

        await sleep(200)

        expect(state.isEntered)
          .toBe(false)

        rmSync(join(sandbox.directoryPath, '000000000000.json'))
        await entered
        queue.leave()
      })
    })

    describe('when the holder runs under another time zone', () => {
      test('should still wait behind it', async () => {
        const queuePath = join(sandbox.directoryPath, 'hora-heavy.lock')
        const holder = runCaller({
          directoryPath: queuePath,
          logPath: join(sandbox.directoryPath, 'order.log'),
          label: 'A',
          holdMilliseconds: 1500,
          timeZone: 'Asia/Tokyo',
        })

        await waitForTicket(queuePath)
        await sleep(200)

        const queue = HeavyCommandQueue.create({
          directoryPath: queuePath,
          command: 'npm ci',
          pollMilliseconds: 50,
        })
        const entered = queue.enter()
        const outcome = await Promise.race([
          entered
            .then(() => 'entered'),
          sleep(500)
            .then(() => 'still waiting'),
        ])

        await holder
        await entered
        queue.leave()

        expect(outcome)
          .toBe('still waiting')
      }, 10000)
    })

    describe('when only a zombie is left in the group of a dead caller\'s command', () => {
      test('should treat the ticket as free', async () => {
        const { zombiePid, parent } = await startZombieGroup()

        writeTicket({
          directoryPath: sandbox.directoryPath,
          ticketName: '000000000001.json',
          pid: obtainDeadPid(),
          childGroupId: zombiePid,
          childStartTime: readStartTime(zombiePid),
        })

        const queue = HeavyCommandQueue.create({
          directoryPath: sandbox.directoryPath,
          command: 'npm ci',
          pollMilliseconds: 50,
        })
        const entered = queue.enter()
        const outcome = await Promise.race([
          entered
            .then(() => 'entered'),
          sleep(500)
            .then(() => 'still waiting'),
        ])

        queue.leave()
        parent.kill('SIGKILL')

        expect(outcome)
          .toBe('entered')
      })
    })

    describe('when a waiter read a ticket before its caller recorded the command and died', () => {
      test('should keep waiting while the command runs', async () => {
        const deadPid = obtainDeadPid()
        const command = spawn('sleep', ['5'], { detached: true })

        writeTicket({
          directoryPath: sandbox.directoryPath,
          ticketName: '000000000001.json',
          pid: deadPid,
          childGroupId: command.pid,
          childStartTime: readStartTime(command.pid),
        })

        const queue = HeavyCommandQueue.create({
          directoryPath: sandbox.directoryPath,
          command: 'npm ci',
          pollMilliseconds: 50,
        })

        jest.spyOn(queue, 'readTicketContent')
          .mockReturnValueOnce({
            pid: deadPid,
            pidStartTime: null,
            isHolding: true,
            childGroupId: null,
            childStartTime: null,
            command: 'npx jest',
            startedAt: '2026-11-30T00:00:00.000Z',
          })

        const entered = queue.enter()
        const outcome = await Promise.race([
          entered
            .then(() => 'entered'),
          sleep(500)
            .then(() => 'still waiting'),
        ])

        process.kill(-command.pid, 'SIGKILL')
        await entered
        queue.leave()

        expect(outcome)
          .toBe('still waiting')
      })
    })

    describe('when another user planted a symlink where the caller writes its draft', () => {
      test('should leave the symlink target untouched', async () => {
        const targetPath = join(sandbox.directoryPath, 'victim.txt')
        const queuePath = join(sandbox.directoryPath, 'queue')

        writeFileSync(targetPath, 'keep me\n')
        mkdirSync(queuePath, { mode: 0o700 })
        symlinkSync(targetPath, join(queuePath, `${process.pid}.draft`))

        const queue = HeavyCommandQueue.create({
          directoryPath: queuePath,
          command: 'npm ci',
          pollMilliseconds: 50,
        })

        await queue.enter()
        queue.leave()

        expect(readFileSync(targetPath, 'utf8'))
          .toBe('keep me\n')
      })
    })

    describe('when other users can write to the queue directory', () => {
      test('should refuse it and write nothing there', async () => {
        const queuePath = join(sandbox.directoryPath, 'queue')

        mkdirSync(queuePath)
        chmodSync(queuePath, 0o777)

        const queue = HeavyCommandQueue.create({
          directoryPath: queuePath,
          command: 'npm ci',
          pollMilliseconds: 50,
        })

        await expect(queue.enter())
          .rejects
          .toThrow(`${queuePath} must be a directory that only this user can write`)
        expect(readdirSync(queuePath))
          .toEqual([])
      })
    })

    describe('when a live caller holds the queue', () => {
      test('should report the holder while it waits', async () => {
        writeTicket({
          directoryPath: sandbox.directoryPath,
          ticketName: '000000000001.json',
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
        rmSync(join(sandbox.directoryPath, '000000000001.json'))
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
