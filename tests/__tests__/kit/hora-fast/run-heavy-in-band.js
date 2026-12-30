import {
  spawnSync,
} from 'node:child_process'
import {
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

describe('skills/hora-fast/scripts/run-heavy.mjs', () => {
  const scriptPath = fileURLToPath(new URL('../../../../kit/skills/hora-fast/scripts/run-heavy.mjs', import.meta.url))

  describe('when the command starts jest in band', () => {
    const cases = [
      { command: ['npx', 'jest', '--runInBand'], flag: '--runInBand' },
      { command: ['npx', 'jest', '--run-in-band'], flag: '--run-in-band' },
      { command: ['npx', 'jest', '-i'], flag: '-i' },
      { command: ['npx', 'jest', '--runInBand=true'], flag: '--runInBand=true' },
      { command: ['npm', 'test', '--', '--runInBand'], flag: '--runInBand' },
    ]

    test.each(cases)('should refuse $command as lacked-environment and start nothing', ({ command, flag }) => {
      const directoryPath = mkdtempSync(join(tmpdir(), 'run-heavy-in-band-'))
      const outputPath = join(directoryPath, 'output.txt')
      writeFileSync(join(directoryPath, 'package.json'), JSON.stringify({ scripts: { test: 'jest' } }))

      const { status } = spawnSync('node', [
        scriptPath,
        '--output',
        outputPath,
        '--worker-memory',
        '768',
        '--',
        ...command,
      ], { cwd: directoryPath })
      const output = readFileSync(outputPath, 'utf8')
      rmSync(directoryPath, { recursive: true })

      expect(status)
        .toBe(78)
      expect(output)
        .toBe(`lacked-environment: jest refuses ${flag} beside the worker count run-heavy.mjs adds; start it as -- sh -c '<that command>', which only queues it\n`)
    })
  })
})
