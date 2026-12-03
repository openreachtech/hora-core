import {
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
  writeFileSync,
} from 'node:fs'
import {
  tmpdir,
} from 'node:os'
import {
  dirname,
  join,
} from 'node:path'
import {
  setTimeout as sleep,
} from 'node:timers/promises'
import {
  fileURLToPath,
} from 'node:url'

import HeavyCommandRunner from '../../../../kit/skills/hora-fast/scripts/HeavyCommandRunner.mjs'

const scriptPath = fileURLToPath(new URL('../../../../kit/skills/hora-fast/scripts/run-heavy.mjs', import.meta.url))

/**
 * Read a file that the script may not have written.
 *
 * @param {string} filePath - File to read.
 * @returns {string} Its content, or empty when absent.
 */
function readIfPresent (filePath) {
  if (!existsSync(filePath)) {
    return ''
  }

  return readFileSync(filePath, 'utf8')
}

/**
 * Run the script as the main session would, with fake npx and jest on PATH.
 *
 * @param {{
 *   sandbox: {
 *     rootPath: string
 *     binPath: string
 *     outputPath: string
 *   }
 *   args: Array<string>
 *   cwd?: string
 *   environment?: Record<string, string>
 * }} params - Parameters.
 * @returns {{ status: number, output: string }} Result.
 */
function runScript ({
  sandbox,
  args,
  cwd = sandbox.rootPath,
  environment = {},
}) {
  const result = spawnSync(process.execPath, [scriptPath, ...args], {
    encoding: 'utf8',
    cwd,
    env: {
      ...process.env,
      PATH: `${sandbox.binPath}:${process.env.PATH}`,
      TMPDIR: sandbox.rootPath,
      NODE_OPTIONS: '--experimental-vm-modules',
      ...environment,
    },
  })

  return {
    status: result.status,
    output: readIfPresent(sandbox.outputPath),
  }
}

describe('run-heavy.mjs', () => {
  const sandbox = {
    rootPath: '',
    binPath: '',
    outputPath: '',
  }

  beforeEach(() => {
    sandbox.rootPath = mkdtempSync(join(tmpdir(), 'hora-heavy-cli-'))
    sandbox.binPath = join(sandbox.rootPath, 'bin')
    sandbox.outputPath = join(sandbox.rootPath, 'run.log')

    mkdirSync(sandbox.binPath)
    writeFileSync(join(sandbox.binPath, 'npx'), '#!/bin/sh\nexec "$@"\n', { mode: 0o755 })
    writeFileSync(
      join(sandbox.binPath, 'jest'),
      '#!/bin/sh\necho "argv: $*"\necho "NODE_OPTIONS: $NODE_OPTIONS"\necho "HORA_MAX_WORKERS: $HORA_MAX_WORKERS"\n',
      { mode: 0o755 }
    )
    writeFileSync(
      join(sandbox.binPath, 'npm'),
      '#!/bin/sh\nif [ "$1 $2" = "config get" ]; then\n  read_flag () { echo "$ARGS" | sed -n "s/.*--$1=\\([^ ]*\\).*/\\1/p"; }\n  ARGS="$*"\n  [ -n "$npm_config_workspace" ] || [ "$npm_config_workspaces" = true ] && exit 1\n  [ -n "$(read_flag userconfig)" ] && cat "$(read_flag userconfig)" && exit\n  if [ -n "$(read_flag prefix)" ]; then cd "$(read_flag prefix)"; elif [ -f ../../package.json ]; then exit 1; fi\n  cat configured-node-options 2>/dev/null | grep . || echo "$npm_config_node_options" | grep . || echo null; exit\nfi\necho "npm-argv: $*"\necho "NODE_OPTIONS: $NODE_OPTIONS"\n',
      { mode: 0o755 }
    )
  })

  afterEach(() => {
    rmSync(sandbox.rootPath, { recursive: true, force: true })
  })

  describe('when jest runs with a per-worker figure', () => {
    test('should pass the worker count, the idle limit and the heap cap', () => {
      const { status, output } = runScript({ sandbox,
        args: [
          '--output',
          sandbox.outputPath,
          '--worker-memory',
          '1024',
          '--',
          'npx',
          'jest',
          'tests/a.js',
        ] })

      const workerMatch = output.match(/argv: --maxWorkers=(\d+) --workerIdleMemoryLimit=256MiB tests\/a\.js\n/u)

      expect(status)
        .toBe(0)
      expect(workerMatch)
        .not.toBeNull()
      expect(Number(workerMatch[1]))
        .toBeGreaterThanOrEqual(1)
      expect(output)
        .toContain('NODE_OPTIONS: --experimental-vm-modules --max-old-space-size=1280\n')
      expect(output)
        .toContain(`HORA_MAX_WORKERS: ${workerMatch[1]}\n`)
      expect(readdirSync(join(sandbox.rootPath, `hora-heavy-${process.getuid()}.lock`)))
        .toEqual([])
    })
  })

  describe('when a worker still holds just under its idle limit and takes another file', () => {
    test('should leave the figure free between the idle limit and the heap cap, so the file runs before the worker recycles', () => {
      const { status, output } = runScript({ sandbox,
        args: [
          '--output',
          sandbox.outputPath,
          '--worker-memory',
          '1536',
          '--',
          'npx',
          'jest',
        ] })

      const idleLimit = Number(output.match(/--workerIdleMemoryLimit=(\d+)MiB/u)[1])
      const heapCap = Number(output.match(/--max-old-space-size=(\d+)/u)[1])

      expect(status)
        .toBe(0)
      expect(heapCap - idleLimit)
        .toBeGreaterThanOrEqual(1536)
    })
  })

  describe('when the figure is the resident peak the worker count is divided by', () => {
    test('should name the heap cap the worker count is divided by, so no worker resides above what the count assumed', () => {
      const { status, output } = runScript({ sandbox,
        args: [
          '--output',
          sandbox.outputPath,
          '--worker-memory',
          '1536',
          '--',
          'npx',
          'jest',
        ] })

      expect(status)
        .toBe(0)
      expect(output)
        .toContain('--workerIdleMemoryLimit=384MiB')
      expect(output)
        .toContain('--max-old-space-size=1920\n')
      expect(output)
        .toMatch(/^# workers: \d+; per-worker memory: 1536MB; recycled above: 384MiB; heap cap: 1920MiB;/mu)
    })
  })

  describe('when the package test script runs jest', () => {
    const cases = [
      {
        title: 'npm test',
        command: ['npm', 'test'],
        expected: /^npm-argv: test -- --maxWorkers=\d+ --workerIdleMemoryLimit=256MiB$/mu,
      },
      {
        title: 'npm run test with its own arguments',
        command: ['npm', 'run', 'test', '--', 'tests/a.js'],
        expected: /^npm-argv: run test -- tests\/a\.js --maxWorkers=\d+ --workerIdleMemoryLimit=256MiB$/mu,
      },
    ]

    test.each(cases)('should pass the worker flags through $title', ({ command, expected }) => {
      writeFileSync(
        join(sandbox.rootPath, 'package.json'),
        JSON.stringify({ scripts: { test: 'export NODE_ENV=development; jest' } })
      )

      const { status, output } = runScript({
        sandbox,
        args: [
          '--output',
          sandbox.outputPath,
          '--worker-memory',
          '1024',
          '--',
          ...command,
        ],
      })

      expect(status)
        .toBe(0)
      expect(output)
        .toMatch(expected)
      expect(output)
        .toContain('NODE_OPTIONS: --experimental-vm-modules --max-old-space-size=1280\n')
    })
  })

  describe('when the package test script keeps the limits from reaching jest', () => {
    const cases = [
      {
        title: 'a worker count of its own',
        files: { 'package.json': JSON.stringify({ scripts: { test: 'export NODE_OPTIONS="$NODE_OPTIONS --experimental-vm-modules"; jest --maxWorkers=5' } }) },
        expected: '--maxWorkers',
      },
      {
        title: 'a recycle limit of its own',
        files: { 'package.json': JSON.stringify({ scripts: { test: 'jest --workerIdleMemoryLimit=1GB' } }) },
        expected: '--workerIdleMemoryLimit',
      },
      {
        title: 'NODE_OPTIONS replaced rather than extended',
        files: { 'package.json': JSON.stringify({ scripts: { test: 'NODE_OPTIONS=--experimental-vm-modules jest' } }) },
        expected: 'NODE_OPTIONS',
      },
      {
        title: 'jest reached through a shell file',
        files: {
          'package.json': JSON.stringify({ scripts: { test: 'export NODE_ENV=development; ./test.sh' } }),
          'test.sh': '#!/bin/sh\nnpm run db:setup\nnpx jest --passWithNoTests "$@"\n',
        },
        expected: './test.sh',
      },
      {
        title: 'jest reached through a workspace script',
        files: {
          'package.json': JSON.stringify({ workspaces: ['packages/*'], scripts: { test: 'npm run -w packages/core unit' } }),
          'packages/core/package.json': JSON.stringify({ name: '@acme/core', scripts: { unit: 'jest' } }),
        },
        expected: 'npm run unit in the workspace packages/core',
      },
    ]

    test.each(cases)('should refuse $title as lacked-environment and start nothing', ({ files, expected }) => {
      Object.entries(files)
        .forEach(([name, content]) => {
          mkdirSync(dirname(join(sandbox.rootPath, name)), { recursive: true })
          writeFileSync(join(sandbox.rootPath, name), content)
        })

      const { status, output } = runScript({
        sandbox,
        args: [
          '--output',
          sandbox.outputPath,
          '--worker-memory',
          '768',
          '--',
          'npm',
          'test',
        ],
      })

      expect(status)
        .toBe(78)
      expect(output)
        .toMatch(/^lacked-environment: /u)
      expect(output)
        .toContain(expected)
      expect(output)
        .not.toContain('npm-argv')
      expect(existsSync(join(sandbox.rootPath, `hora-heavy-${process.getuid()}.lock`)))
        .toBe(false)
    })

    test('should still run a shell file that never starts jest', () => {
      writeFileSync(join(sandbox.rootPath, 'package.json'), JSON.stringify({ scripts: { test: './test.sh' } }))
      writeFileSync(join(sandbox.rootPath, 'test.sh'), '#!/bin/sh\nvitest run\n')

      const { status, output } = runScript({
        sandbox,
        args: [
          '--output',
          sandbox.outputPath,
          '--worker-memory',
          '768',
          '--',
          'npm',
          'test',
        ],
      })

      expect(status)
        .toBe(0)
      expect(output)
        .toMatch(/^npm-argv: test$/mu)
    })
  })

  describe('when npm test names a workspace', () => {
    const cases = [
      {
        command: ['npm', 'test', '-w', 'core'],
        directory: 'packages/docs',
        coreTest: 'jest --maxWorkers=2',
        status: 78,
        expected: /^lacked-environment: in the workspace packages\/core, the test script passes --maxWorkers/u,
      },
      {
        command: ['npm', 'test', '-w', 'core'],
        directory: '.',
        coreTest: 'jest --maxWorkers=2',
        status: 78,
        expected: /^lacked-environment: in the workspace packages\/core, the test script passes --maxWorkers/u,
      },
      {
        command: ['npm', '-w', 'core', 'test'],
        directory: '.',
        coreTest: 'jest',
        status: 0,
        expected: /^npm-argv: -w core test -- --maxWorkers=\d+ --workerIdleMemoryLimit=192MiB$/mu,
      },
      {
        command: ['npm', '-w', 'core', 'test'],
        directory: '.',
        coreTest: 'jest',
        environment: { npm_config_node_options: '--trace-warnings' },
        status: 78,
        expected: /^lacked-environment: npm config sets node-options/u,
      },
      {
        command: ['npm', '-w', 'core', 'test'],
        directory: '.',
        coreTest: 'jest',
        configuredNodeOptions: '--trace-warnings',
        status: 78,
        expected: /^lacked-environment: npm config sets node-options/u,
      },
      {
        command: ['npm', '-w', 'core', 'test'],
        directory: 'packages/docs',
        coreTest: 'jest',
        configuredNodeOptions: '--max-old-space-size=7680',
        status: 78,
        expected: /^lacked-environment: npm config sets node-options/u,
      },
      {
        command: ['npm', '--userconfig=ci-config', '-w', 'core', 'test'],
        directory: '.',
        coreTest: 'jest',
        userConfig: '--trace-warnings',
        status: 78,
        expected: /^lacked-environment: npm config sets node-options/u,
      },
      {
        command: ['npm', 'test', '--workspaces'],
        directory: 'packages/docs',
        coreTest: 'jest --maxWorkers=2',
        environment: { npm_config_workspace: 'core' },
        status: 78,
        expected: /^lacked-environment: in the workspace packages\/core, the test script passes --maxWorkers/u,
      },
      {
        command: ['npm', 'test', '--workspaces'],
        directory: 'packages/docs',
        coreTest: 'jest',
        environment: { npm_config_workspace: 'core' },
        status: 0,
        expected: /^npm-argv: test --workspaces -- --maxWorkers=\d+ --workerIdleMemoryLimit=192MiB$/mu,
      },
      {
        command: ['npm', 'test', '--no-workspaces'],
        directory: 'packages/docs',
        coreTest: 'jest',
        workspaces: ['packages/@(core|docs)'],
        status: 0,
        expected: /^npm-argv: test --no-workspaces$/mu,
      },
      {
        command: ['npm', '-w', 'core', 'test'],
        directory: 'packages/docs',
        coreTest: 'jest',
        workspaces: ['packages/@(core|docs)'],
        status: 78,
        expected: /^lacked-environment: the workspaces field holds packages\/@\(core\|docs\)/u,
      },
    ]

    test.each(cases)('should inspect the test script of the workspace: $command from $directory', ({ command, directory, coreTest, environment, configuredNodeOptions = '', userConfig = '', workspaces = ['packages/*'], status, expected }) => {
      mkdirSync(join(sandbox.rootPath, 'packages/core'), { recursive: true })
      mkdirSync(join(sandbox.rootPath, 'packages/docs'), { recursive: true })
      writeFileSync(join(sandbox.rootPath, 'packages/docs/package.json'), JSON.stringify({ name: 'docs', scripts: { test: 'true' } }))
      writeFileSync(join(sandbox.rootPath, 'package.json'), JSON.stringify({ workspaces, scripts: { test: 'vitest run' } }))
      writeFileSync(join(sandbox.rootPath, 'packages/core/package.json'), JSON.stringify({ name: 'core', scripts: { test: coreTest } }))
      writeFileSync(join(sandbox.rootPath, 'configured-node-options'), configuredNodeOptions)
      writeFileSync(join(sandbox.rootPath, 'ci-config'), userConfig)

      const received = runScript({
        sandbox,
        args: ['--output', sandbox.outputPath, '--worker-memory', '768', '--', ...command],
        cwd: join(sandbox.rootPath, directory),
        environment,
      })

      expect(received.status)
        .toBe(status)
      expect(received.output)
        .toMatch(expected)
    })
  })

  describe('when npm test turns workspaces off inside a workspace', () => {
    test('should refuse a nested npm that walks up to a root pattern it cannot expand', () => {
      mkdirSync(join(sandbox.rootPath, 'packages/docs'), { recursive: true })
      writeFileSync(join(sandbox.rootPath, 'package.json'), JSON.stringify({ workspaces: ['packages/@(core|docs)'] }))
      writeFileSync(join(sandbox.rootPath, 'packages/docs/package.json'), JSON.stringify({ name: 'docs', scripts: { test: 'npm run lint && jest', lint: 'true' } }))

      const received = runScript({
        sandbox,
        args: ['--output', sandbox.outputPath, '--worker-memory', '768', '--', 'npm', 'test', '--no-workspaces'],
        cwd: join(sandbox.rootPath, 'packages/docs'),
      })

      expect(received.status)
        .toBe(78)
      expect(received.output)
        .toMatch(/^lacked-environment: the workspaces field holds packages\/@\(core\|docs\)/u)
    })
  })

  describe('when the package test script runs another runner', () => {
    test('should leave npm test alone', () => {
      writeFileSync(
        join(sandbox.rootPath, 'package.json'),
        JSON.stringify({ scripts: { test: 'vitest run' } })
      )

      const { status, output } = runScript({
        sandbox,
        args: [
          '--output',
          sandbox.outputPath,
          '--',
          'npm',
          'test',
        ],
      })

      expect(status)
        .toBe(0)
      expect(output)
        .toMatch(/^npm-argv: test$/mu)
    })
  })

  describe('when another runner gets the per-worker figure', () => {
    test('should name only the worker count in the header, since no recycle limit or heap cap reaches it', () => {
      const { status, output } = runScript({ sandbox,
        args: [
          '--output',
          sandbox.outputPath,
          '--worker-memory',
          '300',
          '--',
          'sh',
          '-c',
          'echo "NODE_OPTIONS=[$NODE_OPTIONS]"',
        ] })

      expect(status)
        .toBe(0)
      expect(output)
        .toMatch(/^# workers: \d+; per-worker memory: 300MB; available: \d+MB; cpus: \d+$/mu)
      expect(output)
        .not.toContain('--max-old-space-size')
    })
  })

  describe('when jest runs without a per-worker figure', () => {
    test('should refuse as lacked-environment and start nothing', () => {
      const { status, output } = runScript({ sandbox,
        args: [
          '--output',
          sandbox.outputPath,
          '--',
          'npx',
          'jest',
          'tests/a.js',
        ] })

      expect(status)
        .toBe(78)
      expect(output)
        .toContain('lacked-environment')
      expect(output)
        .not.toContain('argv:')
    })
  })

  describe('when a command other than jest runs', () => {
    test('should leave its arguments alone, keep its exit code and snapshot memory at both ends', () => {
      const { status, output } = runScript({ sandbox,
        args: [
          '--output',
          sandbox.outputPath,
          '--worker-memory',
          '1024',
          '--',
          'sh',
          '-c',
          'echo "args: $0 $HORA_MAX_WORKERS"; exit 3',
          'kept',
        ] })

      expect(status)
        .toBe(3)
      expect(output)
        .toMatch(/^args: kept \d+$/mu)
      expect(output.match(/^# resident memory at (start|end)$/gmu))
        .toEqual(['# resident memory at start', '# resident memory at end'])
    })
  })

  describe('when the script itself is killed while its command still runs', () => {
    test('should keep the next caller waiting until the command ends', async () => {
      const firstOutputPath = join(sandbox.rootPath, 'first.log')
      const first = spawn(process.execPath, [
        scriptPath,
        '--output',
        firstOutputPath,
        '--',
        'sh',
        '-c',
        'sleep 2',
      ], {
        cwd: sandbox.rootPath,
        env: {
          ...process.env,
          TMPDIR: sandbox.rootPath,
        },
      })

      await sleep(800)
      first.kill('SIGKILL')
      await sleep(100)

      const result = spawnSync(process.execPath, [
        scriptPath,
        '--output',
        sandbox.outputPath,
        '--',
        'sh',
        '-c',
        'echo second',
      ], {
        encoding: 'utf8',
        cwd: sandbox.rootPath,
        env: {
          ...process.env,
          TMPDIR: sandbox.rootPath,
        },
      })

      expect(result.status)
        .toBe(0)
      expect(result.stdout)
        .toMatch(/^waiting for: sh -c sleep 2 \(pid \d+, since /mu)
    }, 10000)
  })

  describe('when the command leaves a process of its own running', () => {
    test('should keep the next caller waiting until that process ends', async () => {
      const first = spawn(process.execPath, [
        scriptPath,
        '--output',
        join(sandbox.rootPath, 'first.log'),
        '--',
        'sh',
        '-c',
        'sleep 2 & exit 0',
      ], {
        cwd: sandbox.rootPath,
        env: {
          ...process.env,
          TMPDIR: sandbox.rootPath,
        },
      })

      await sleep(800)

      const result = spawnSync(process.execPath, [
        scriptPath,
        '--output',
        sandbox.outputPath,
        '--',
        'sh',
        '-c',
        'echo second',
      ], {
        encoding: 'utf8',
        cwd: sandbox.rootPath,
        env: {
          ...process.env,
          TMPDIR: sandbox.rootPath,
        },
      })

      await new Promise(resolve => {
        first.on('exit', resolve)
      })

      expect(result.status)
        .toBe(0)
      expect(result.stdout)
        .toMatch(/^waiting for: sh -c sleep 2 & exit 0 \(pid \d+, since /mu)
    }, 10000)
  })

  describe('when the script is stopped while its command runs a process of its own', () => {
    test('should stop that process too', async () => {
      const pidPath = join(sandbox.rootPath, 'background.pid')
      const first = spawn(process.execPath, [
        scriptPath,
        '--output',
        sandbox.outputPath,
        '--',
        'sh',
        '-c',
        `sleep 30 & echo $! > ${pidPath}; wait`,
      ], {
        cwd: sandbox.rootPath,
        env: {
          ...process.env,
          TMPDIR: sandbox.rootPath,
        },
      })
      const exited = new Promise(resolve => {
        first.on('exit', resolve)
      })

      await sleep(800)
      first.kill('SIGTERM')
      await exited
      await sleep(200)

      const backgroundPid = Number(readFileSync(pidPath, 'utf8'))

      expect(() => process.kill(backgroundPid, 0))
        .toThrow(expect.objectContaining({ code: 'ESRCH' }))
    }, 10000)
  })

  describe('when the command reads its standard input', () => {
    test('should find it empty, as from /dev/null', () => {
      const { status, output } = runScript({
        sandbox,
        args: [
          '--output',
          sandbox.outputPath,
          '--',
          'sh',
          '-c',
          'test -c /dev/stdin && echo stdin-is-a-device',
        ],
      })

      expect(status)
        .toBe(0)
      expect(output)
        .toContain('stdin-is-a-device\n')
    })
  })

  describe('when the queue directory is open to other users', () => {
    test('should refuse to run the command', () => {
      const queuePath = join(sandbox.rootPath, `hora-heavy-${process.getuid()}.lock`)
      const markerPath = join(sandbox.rootPath, 'ran')

      mkdirSync(queuePath)
      chmodSync(queuePath, 0o777)

      const { status, output } = runScript({
        sandbox,
        args: [
          '--output',
          sandbox.outputPath,
          '--',
          'sh',
          '-c',
          `echo ran > ${markerPath}`,
        ],
      })

      expect(status)
        .toBe(78)
      expect(output)
        .toContain(`lacked-environment: ${queuePath} must be a directory that only this user can write\n`)
      expect(existsSync(markerPath))
        .toBe(false)
    })
  })

  describe('when the queue cannot record the started command', () => {
    test('should not let the command run', async () => {
      const markerPath = join(sandbox.rootPath, 'ran')
      const runner = HeavyCommandRunner.parse([
        '--output',
        sandbox.outputPath,
        '--',
        'sh',
        '-c',
        `echo ran > ${markerPath}`,
      ])
      const queue = {
        attachChild: () => {
          throw new Error('the ticket is gone')
        },
      }

      const exitCode = await runner.spawnCommand(queue)

      await sleep(300)

      expect(exitCode)
        .toBe(127)
      expect(existsSync(markerPath))
        .toBe(false)
      expect(readFileSync(sandbox.outputPath, 'utf8'))
        .toContain('# could not record the command in the queue: the ticket is gone\n')
    })
  })

  describe('when the command is killed by a signal', () => {
    test('should exit with 128 plus the signal and name the signal last', () => {
      const { status, output } = runScript({ sandbox,
        args: [
          '--output',
          sandbox.outputPath,
          '--',
          'sh',
          '-c',
          'kill -9 $$',
        ] })

      expect(status)
        .toBe(137)
      expect(output.trimEnd()
        .split('\n')
        .at(-1))
        .toBe('# killed by SIGKILL')
    })
  })
})
