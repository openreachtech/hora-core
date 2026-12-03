import PackageTestScript from '../../../../kit/skills/hora-fast/scripts/PackageTestScript.mjs'

/**
 * Build the root package over a table of files.
 *
 * @param {{
 *   scripts: Record<string, string>
 *   workspaces?: Array<string>
 *   files: Record<string, string>
 * }} params - Parameters.
 * @returns {PackageTestScript} Root package.
 */
function createRoot ({
  scripts,
  workspaces = [],
  files,
}) {
  return PackageTestScript.create({
    scripts,
    workspaces,
    readFile: filePath => files[filePath] ?? null,
    listDirectory: directoryPath => {
      const prefix = directoryPath === '.'
        ? ''
        : `${directoryPath}/`
      const names = Object.keys(files)
        .filter(it => it.startsWith(prefix) && it.slice(prefix.length)
          .includes('/'))
        .map(it => it.slice(prefix.length)
          .split('/')[0])

      return names.length === 0
        ? null
        : [...new Set(names)]
    },
  })
}

const WORKSPACE_FILES = {
  'packages/core/package.json': JSON.stringify({ name: 'core', scripts: { test: 'jest' } }),
  'packages/docs/package.json': JSON.stringify({ name: 'docs', scripts: { test: 'vitest run' } }),
  'packages/empty/package.json': JSON.stringify({ name: 'empty', scripts: { test: '' } }),
}

describe('PackageTestScript', () => {
  describe('#inspectInvocation()', () => {
    describe('when the limits reach jest', () => {
      const cases = [
        {
          command: 'npm test',
          scripts: { test: 'jest' },
        },
        {
          command: 'npm test -w core',
          scripts: { test: 'jest -i' },
        },
        {
          command: 'npm -w core test',
          scripts: { test: 'vitest run' },
        },
        {
          command: 'npm run test -w core -w empty',
          scripts: { test: 'jest -i' },
        },
      ]

      test.each(cases)('should report jest with no blocker: $command', ({ command, scripts }) => {
        const received = createRoot({
          scripts,
          workspaces: ['packages/*'],
          files: WORKSPACE_FILES,
        })
          .inspectInvocation(command.split(' '))

        expect(received)
          .toEqual({
            runsJest: true,
            blocker: null,
          })
      })
    })

    describe('when no jest runs', () => {
      const cases = [
        {
          title: 'a script other than test',
          command: 'npm run lint',
        },
        {
          title: 'a workspace whose test script does not run jest',
          command: 'npm test -w docs',
        },
        {
          title: 'a workspace with no test script',
          command: 'npm test -w tools',
        },
        {
          title: 'a pretest npm skips with --ignore-scripts',
          command: 'npm test -w hooks --ignore-scripts',
        },
        {
          title: 'a pre script beside a missing script',
          command: 'npm test -w unfinished --if-present',
        },
      ]

      test.each(cases)('should report neither jest nor a blocker: $title', ({ command }) => {
        const received = createRoot({
          scripts: { test: 'jest', lint: 'jest --listTests' },
          workspaces: ['packages/*', 'tools', 'hooks', 'unfinished'],
          files: {
            ...WORKSPACE_FILES,
            'tools/package.json': JSON.stringify({ scripts: {} }),
            'hooks/package.json': JSON.stringify({ scripts: { test: 'true', pretest: 'jest' } }),
            'unfinished/package.json': JSON.stringify({ scripts: { pretest: 'jest' } }),
          },
        })
          .inspectInvocation(command.split(' '))

        expect(received)
          .toEqual({
            runsJest: false,
            blocker: null,
          })
      })
    })

    describe('when something keeps the limits from jest', () => {
      const cases = [
        {
          title: 'a selected workspace passing its own worker count',
          command: 'npm test -w core',
          coreScripts: { test: 'jest --maxWorkers=2' },
          rootTest: 'vitest run',
          expected: 'in the workspace packages/core, the test script passes --maxWorkers',
        },
        {
          title: 'a workspace jest runs in through pretest',
          command: 'npm --workspace core test',
          coreScripts: { test: 'true', pretest: 'jest' },
          rootTest: 'vitest run',
          expected: 'in the workspace packages/core, npm test reaches jest through the pretest script',
        },
        {
          title: 'the root included beside the workspaces',
          command: 'npm test -ws --include-workspace-root',
          coreScripts: { test: 'jest' },
          rootTest: 'jest -i',
          expected: 'the test script passes -i',
        },
        {
          title: 'jest in one selected workspace and another runner in the next',
          command: 'npm test -ws',
          coreScripts: { test: 'jest' },
          rootTest: 'jest',
          expected: 'in the workspace packages/docs',
        },
      ]

      test.each(cases)('should name the blocker: $title', ({ command, coreScripts, rootTest, expected }) => {
        const received = createRoot({
          scripts: { test: rootTest },
          workspaces: ['packages/*'],
          files: {
            ...WORKSPACE_FILES,
            'packages/core/package.json': JSON.stringify({ name: 'core', scripts: coreScripts }),
          },
        })
          .inspectInvocation(command.split(' '))

        expect(received.runsJest)
          .toBe(true)
        expect(received.blocker)
          .toContain(expected)
      })
    })

    describe('when a selected workspace pattern cannot be read', () => {
      test('should name the pattern as the blocker', () => {
        const received = createRoot({
          scripts: { test: 'vitest run' },
          workspaces: ['packages/@(a|b)'],
          files: {},
        })
          .inspectInvocation(['npm', 'test', '-ws'])

        expect(received.runsJest)
          .toBe(true)
        expect(received.blocker)
          .toContain('packages/@(a|b)')
      })
    })
  })
})
