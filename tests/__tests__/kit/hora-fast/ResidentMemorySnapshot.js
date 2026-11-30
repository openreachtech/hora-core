import {
  spawn,
} from 'node:child_process'

import ResidentMemorySnapshot from '../../../../kit/skills/hora-fast/scripts/ResidentMemorySnapshot.mjs'

const LEFTOVER_MEGABYTES = 256

/**
 * Start a process that holds memory and stays, as a stack a previous launch left behind.
 *
 * @returns {Promise<import('node:child_process').ChildProcess>} The leftover process, once its memory is resident.
 */
function startLeftover () {
  const code = `
    const { randomFillSync } = require('node:crypto')
    const held = randomFillSync(Buffer.alloc(${LEFTOVER_MEGABYTES} * 1024 * 1024))
    process.stdout.write('ready')
    setInterval(() => held.length, 1000)
  `
  const leftover = spawn(process.execPath, ['-e', code])

  return new Promise(resolve => {
    leftover.stdout.once('data', () => resolve(leftover))
  })
}

describe('ResidentMemorySnapshot', () => {
  describe('#capture()', () => {
    describe('when a leftover process still holds memory', () => {
      test('should list it with its resident memory, largest processes first', async () => {
        const leftover = await startLeftover()
        const snapshot = ResidentMemorySnapshot.create({
          processCount: 100000,
        })

        const lines = snapshot.capture()
          .split('\n')

        leftover.kill('SIGKILL')

        const leftoverLine = lines.find(it => it.startsWith(`${leftover.pid} `))
        const megabytes = lines.map(it => Number(it.split(' ')[1].replace('MB', '')))

        expect(leftoverLine)
          .toMatch(/^\d+ [1-9]\d*MB \S*node$/u)
        expect(megabytes)
          .toEqual(megabytes.toSorted((left, right) => right - left))
      })
    })
  })
})
