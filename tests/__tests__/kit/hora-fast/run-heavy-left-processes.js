import {
  spawnSync,
} from 'node:child_process'
import {
  existsSync,
  mkdirSync,
  mkdtempSync,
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
  fileURLToPath,
} from 'node:url'

const scriptPath = fileURLToPath(new URL('../../../../kit/skills/hora-fast/scripts/run-heavy.mjs', import.meta.url))

/**
 * End the process a failed case may have left behind.
 *
 * @param {string} pidPath - File that holds its PID, absent when the command never ran.
 */
function endLeftProcess (pidPath) {
  if (!existsSync(pidPath)) {
    return
  }

  const leftPid = Number(readFileSync(pidPath, 'utf8'))

  if (leftPid > 0) {
    spawnSync('kill', ['-9', String(leftPid)])
  }
}

describe('run-heavy.mjs', () => {
  describe('when nobody is left to end what the command left running', () => {
    const sandbox = {
      rootPath: '',
      outputPath: '',
      pidPath: '',
    }

    beforeEach(() => {
      sandbox.rootPath = mkdtempSync(join(tmpdir(), 'hora-heavy-left-'))
      sandbox.outputPath = join(sandbox.rootPath, 'run.log')
      sandbox.pidPath = join(sandbox.rootPath, 'left.pid')

      const binPath = join(sandbox.rootPath, 'bin')

      mkdirSync(binPath)
      writeFileSync(join(binPath, 'npx'), '#!/bin/sh\nexec "$@"\n', { mode: 0o755 })
      writeFileSync(join(binPath, 'jest'), '#!/bin/sh\nsleep 30 & echo $! > "$LEFT_PID_PATH"\nexit "$JEST_STATUS"\n', { mode: 0o755 })
    })

    afterEach(() => {
      endLeftProcess(sandbox.pidPath)
      rmSync(sandbox.rootPath, { recursive: true, force: true })
    })

    const cases = [
      {
        title: 'a command killed by a signal',
        command: ['sh', '-c', 'sleep 30 & echo $! > "$LEFT_PID_PATH"; kill -9 $$'],
        jestStatus: '0',
        expected: 137,
      },
      {
        title: 'a command whose own child was killed',
        command: ['sh', '-c', 'sleep 30 & echo $! > "$LEFT_PID_PATH"; exit 137'],
        jestStatus: '0',
        expected: 137,
      },
      {
        title: 'a command whose own child was terminated',
        command: ['sh', '-c', 'sleep 30 & echo $! > "$LEFT_PID_PATH"; exit 143'],
        jestStatus: '0',
        expected: 143,
      },
      {
        title: 'a killed command whose process ignores SIGTERM',
        command: ['sh', '-c', 'trap "" TERM; sleep 30 & echo $! > "$LEFT_PID_PATH"; kill -9 $$'],
        jestStatus: '0',
        expected: 137,
      },
      {
        title: 'a jest run that failed',
        command: ['npx', 'jest'],
        jestStatus: '1',
        expected: 1,
      },
      {
        title: 'a jest run that passed',
        command: ['npx', 'jest'],
        jestStatus: '0',
        expected: 0,
      },
    ]

    test.each(cases)('should end it and exit after $title', ({ command, jestStatus, expected }) => {
      const { status, error } = spawnSync(process.execPath, [
        scriptPath,
        '--output',
        sandbox.outputPath,
        '--worker-memory',
        '768',
        '--',
        ...command,
      ], {
        cwd: sandbox.rootPath,
        env: {
          ...process.env,
          PATH: `${join(sandbox.rootPath, 'bin')}:${process.env.PATH}`,
          TMPDIR: sandbox.rootPath,
          LEFT_PID_PATH: sandbox.pidPath,
          JEST_STATUS: jestStatus,
        },
        timeout: 12000,
      })
      const leftPid = Number(readFileSync(sandbox.pidPath, 'utf8'))

      expect(error)
        .toBeUndefined()
      expect(status)
        .toBe(expected)
      expect(readFileSync(sandbox.outputPath, 'utf8'))
        .toContain('\n# ended the processes the command left running\n')
      expect(() => process.kill(leftPid, 0))
        .toThrow(expect.objectContaining({ code: 'ESRCH' }))
    }, 20000)
  })

  describe('when a command ends by itself with a code above 128', () => {
    test('should wait for the process it left instead of ending it', () => {
      const rootPath = mkdtempSync(join(tmpdir(), 'hora-heavy-left-'))
      const outputPath = join(rootPath, 'run.log')
      const donePath = join(rootPath, 'done')

      const { status } = spawnSync(process.execPath, [
        scriptPath,
        '--output',
        outputPath,
        '--',
        'sh',
        '-c',
        '(sleep 1; echo done > "$DONE_PATH") & exit 129',
      ], {
        cwd: rootPath,
        env: {
          ...process.env,
          TMPDIR: rootPath,
          DONE_PATH: donePath,
        },
        timeout: 12000,
      })
      const isDone = existsSync(donePath)

      rmSync(rootPath, { recursive: true, force: true })

      expect(status)
        .toBe(129)
      expect(isDone)
        .toBe(true)
    }, 20000)
  })
})
