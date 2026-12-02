import HeavyCommandRunner from './HeavyCommandRunner.mjs'

const EXIT_USAGE = 64
const USAGE = 'usage: node run-heavy.mjs --output <path> [--worker-memory <MB>] -- <command> [args...]\n'

const runner = HeavyCommandRunner.parse(process.argv.slice(2))

if (runner === null) {
  process.stderr.write(USAGE)
  process.exit(EXIT_USAGE)
}

process.exit(await runner.run())
