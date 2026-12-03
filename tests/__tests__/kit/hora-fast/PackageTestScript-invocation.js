import PackageTestScript from '../../../../kit/skills/hora-fast/scripts/PackageTestScript.mjs'

/**
 * Build the root package over a table of files.
 *
 * @param {{
 *   scripts: Record<string, string>
 *   workspaces?: Array<string>
 *   files: Record<string, string>
 *   rootPath?: string
 * }} params - Parameters.
 * @returns {PackageTestScript} Root package.
 */
function createRoot ({
  scripts,
  workspaces = [],
  files,
  rootPath,
}) {
  return PackageTestScript.create({
    scripts,
    workspaces,
    rootPath,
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

    describe('when the command carries npm settings', () => {
      const cases = [
        {
          title: '-C on a package whose test script sets its own worker count',
          command: 'npm -C packages/core test',
          scripts: { test: 'true' },
          files: { 'packages/core/package.json': JSON.stringify({ scripts: { test: 'jest --maxWorkers=1' } }) },
          expected: { runsJest: true, blocker: expect.stringContaining('--maxWorkers') },
        },
        {
          title: '-C on a package whose test script runs jest plainly',
          command: 'npm -C packages/core test',
          scripts: { test: 'jest -i' },
          files: { 'packages/core/package.json': JSON.stringify({ scripts: { test: 'jest' } }) },
          expected: { runsJest: true, blocker: null },
        },
        {
          title: 'a nested npm run with --prefix',
          command: 'npm test',
          scripts: { test: 'npm --prefix packages/core run unit' },
          files: { 'packages/core/package.json': JSON.stringify({ scripts: { unit: 'jest' } }) },
          expected: { runsJest: true, blocker: expect.stringContaining('npm run unit') },
        },
        {
          title: '--node-options, which replaces NODE_OPTIONS',
          command: 'npm --node-options=--enable-source-maps test',
          scripts: { test: 'jest' },
          files: {},
          expected: { runsJest: true, blocker: expect.stringContaining('--node-options') },
        },
        {
          title: '--ignore-scripts, which a nested npm inherits',
          command: 'npm test --ignore-scripts',
          scripts: { test: 'npm run unit', unit: 'true', preunit: 'jest' },
          files: {},
          expected: { runsJest: false, blocker: null },
        },
        {
          title: 'the pre script of the env script npm provides',
          command: 'npm test',
          scripts: { test: 'npm run env', preenv: 'jest' },
          files: {},
          expected: { runsJest: true, blocker: expect.stringContaining('npm run preenv') },
        },
        {
          title: '-C on the root above the working directory, with a workspace filter relative to it',
          command: 'npm -C ../.. -w ../core test',
          rootPath: '/work/app/packages/docs',
          scripts: { test: 'vitest run' },
          files: {
            '../../package.json': JSON.stringify({ workspaces: ['packages/*'], scripts: { test: 'true' } }),
            '../../packages/core/package.json': JSON.stringify({ name: 'core', scripts: { test: 'jest' } }),
            '../../packages/docs/package.json': JSON.stringify({ name: 'docs', scripts: { test: 'vitest run' } }),
          },
          expected: { runsJest: true, blocker: null },
        },
        {
          title: '--node-opt, which nopt expands to --node-options',
          command: 'npm --node-opt=--enable-source-maps test',
          scripts: { test: 'jest' },
          files: {},
          expected: { runsJest: true, blocker: expect.stringContaining('--node-options') },
        },
        {
          title: 'an empty --node-options given last',
          command: 'npm --node-options=--enable-source-maps --node-options= test',
          scripts: { test: 'jest' },
          files: {},
          expected: { runsJest: true, blocker: null },
        },
        {
          title: 'a nested npm whose assignment turns --ignore-scripts back off',
          command: 'npm test --ignore-scripts',
          scripts: { test: 'npm_config_ignore_scripts=false npm run unit', unit: 'true', preunit: 'jest' },
          files: {},
          expected: { runsJest: true, blocker: expect.stringContaining('npm run preunit') },
        },
        {
          title: 'a nested npm under -C, which finds the workspace root above the prefix',
          command: 'npm -C packages/docs test',
          scripts: { test: 'true' },
          files: {
            'package.json': JSON.stringify({ workspaces: ['packages/*'] }),
            'packages/docs/package.json': JSON.stringify({ name: 'docs', scripts: { test: 'npm -w core run unit' } }),
            'packages/core/package.json': JSON.stringify({ name: 'core', scripts: { unit: 'jest' } }),
          },
          expected: { runsJest: true, blocker: expect.stringContaining('npm run unit in the workspace packages/core') },
        },
        {
          title: 'a nested npm under -C, whose workspace root holds a pattern it cannot expand',
          command: 'npm -C packages/docs test',
          scripts: { test: 'true' },
          files: {
            'package.json': JSON.stringify({ workspaces: ['packages/@(core|docs)'] }),
            'packages/docs/package.json': JSON.stringify({ name: 'docs', scripts: { test: 'npm run unit', unit: 'jest' } }),
          },
          expected: { runsJest: true, blocker: expect.stringContaining('packages/@(core|docs)') },
        },
        {
          title: '-C with no nested npm, whose workspace root holds a pattern it cannot expand',
          command: 'npm -C packages/docs test',
          scripts: { test: 'true' },
          files: {
            'package.json': JSON.stringify({ workspaces: ['packages/@(core|docs)'] }),
            'packages/docs/package.json': JSON.stringify({ name: 'docs', scripts: { test: 'jest' } }),
          },
          expected: { runsJest: true, blocker: null },
        },
        {
          title: 'a shell assignment without export before a nested npm',
          command: 'npm test',
          scripts: { test: 'npm_config_ignore_scripts=true; npm run unit', unit: 'true', preunit: 'jest' },
          files: {},
          expected: { runsJest: true, blocker: expect.stringContaining('npm run preunit') },
        },
        {
          title: 'an exported shell assignment before a nested npm',
          command: 'npm test',
          scripts: { test: 'export npm_config_ignore_scripts=true; npm run unit', unit: 'true', preunit: 'jest' },
          files: {},
          expected: { runsJest: false, blocker: null },
        },
        {
          title: 'a shell assignment exported by a later export',
          command: 'npm test',
          scripts: { test: 'npm_config_ignore_scripts=true; export npm_config_ignore_scripts; npm run unit', unit: 'true', preunit: 'jest' },
          files: {},
          expected: { runsJest: false, blocker: null },
        },
        {
          title: 'a shell assignment after set -a',
          command: 'npm test',
          scripts: { test: 'set -a; npm_config_ignore_scripts=true; npm run unit', unit: 'true', preunit: 'jest' },
          files: {},
          expected: { runsJest: false, blocker: null },
        },
        {
          title: 'a shell assignment after export -n',
          command: 'npm test',
          scripts: { test: 'export -n npm_config_ignore_scripts; npm_config_ignore_scripts=true; npm run unit', unit: 'true', preunit: 'jest' },
          files: {},
          expected: { runsJest: true, blocker: expect.stringContaining('npm run preunit') },
        },
        {
          title: 'an exported assignment that export -n takes back',
          command: 'npm test',
          scripts: { test: 'export npm_config_ignore_scripts=true; export -n npm_config_ignore_scripts; npm run unit', unit: 'true', preunit: 'jest' },
          files: {},
          expected: { runsJest: true, blocker: expect.stringContaining('npm run preunit') },
        },
        {
          title: 'a variable set -a exported, assigned again after set +a',
          command: 'npm test',
          scripts: { test: 'set -a; npm_config_ignore_scripts=false; set +a; npm_config_ignore_scripts=true; npm run unit', unit: 'true', preunit: 'jest' },
          files: {},
          expected: { runsJest: false, blocker: null },
        },
        {
          title: 'a shell assignment without export to a variable npm exports',
          command: 'npm test --ignore-scripts',
          scripts: { test: 'npm_config_ignore_scripts=false; npm run unit', unit: 'true', preunit: 'jest' },
          files: {},
          expected: { runsJest: true, blocker: expect.stringContaining('npm run preunit') },
        },
        {
          title: '--prefix from the parent folder, with a filter relative to that folder',
          command: 'npm --prefix app -w app/packages test',
          rootPath: '/work',
          scripts: { test: 'true' },
          files: {
            'app/package.json': JSON.stringify({ workspaces: ['packages/*'], scripts: { test: 'true' } }),
            'app/packages/core/package.json': JSON.stringify({ name: 'core', scripts: { test: 'jest' } }),
          },
          expected: { runsJest: true, blocker: null },
        },
      ]

      test.each(cases)('should read it as npm runs it: $title', ({ command, rootPath, scripts, files, expected }) => {
        const received = createRoot({
          scripts,
          files,
          rootPath,
        })
          .inspectInvocation(command.split(' '))

        expect(received)
          .toEqual(expected)
      })

      test('should refuse --node-options that keeps NODE_OPTIONS but sets a heap cap of its own', () => {
        const received = createRoot({
          scripts: { test: 'jest' },
          files: {},
        })
          .inspectInvocation(['npm', ['--node-options=$', '{NODE_OPTIONS} --max-old-space-size=2048'].join(''), 'test'])

        expect(received)
          .toEqual({ runsJest: true, blocker: expect.stringContaining('node-options') })
      })

      test('should follow a workspace filter the environment passes down to a nested npm', () => {
        const received = createRoot({
          scripts: { test: 'true' },
          workspaces: ['packages/*'],
          files: {
            'packages/docs/package.json': JSON.stringify({ name: 'docs', scripts: { test: 'npm run unit', unit: 'true' } }),
            'packages/core/package.json': JSON.stringify({ name: 'core', scripts: { unit: 'jest' } }),
          },
        })
          .inspectInvocation(['npm', '-w', 'docs', 'test'], { environment: { npm_config_workspace: 'core' } })

        expect(received)
          .toEqual({ runsJest: true, blocker: expect.stringContaining('npm run unit in the workspace packages/core') })
      })

      test('should leave --node-options whose heap cap comes before the inherited NODE_OPTIONS', () => {
        const received = createRoot({
          scripts: { test: 'jest' },
          files: {},
        })
          .inspectInvocation(['npm', ['--node-options=--max-old-space-size=4096 $', '{NODE_OPTIONS}'].join(''), 'test'])

        expect(received)
          .toEqual({ runsJest: true, blocker: null })
      })

      test.each([
        { title: 'a bare $NODE_OPTIONS, which npm leaves unexpanded', value: '--max-old-space-size=8192 $NODE_OPTIONS' },
        { title: 'an escaped NODE_OPTIONS, which npm leaves unexpanded', value: ['--enable-source-maps \\$', '{NODE_OPTIONS}'].join('') },
      ])('should refuse --node-options holding $title', ({ value }) => {
        const received = createRoot({
          scripts: { test: 'jest' },
          files: {},
        })
          .inspectInvocation(['npm', `--node-options=${value}`, 'test'])

        expect(received)
          .toEqual({ runsJest: true, blocker: expect.stringContaining('node-options') })
      })

      test('should leave --node-options that keeps NODE_OPTIONS', () => {
        const received = createRoot({
          scripts: { test: 'jest' },
          files: {},
        })
          .inspectInvocation(['npm', ['--node-options=$', '{NODE_OPTIONS} --enable-source-maps'].join(''), 'test'])

        expect(received)
          .toEqual({ runsJest: true, blocker: null })
      })
    })
  })

  describe('#createMember()', () => {
    const cases = [
      {
        command: 'npm test',
        expected: { runsJest: false, blocker: null },
      },
      {
        command: 'npm -w core test',
        expected: { runsJest: true, blocker: null },
      },
      {
        command: 'npm test -w ../core -iwr',
        expected: { runsJest: true, blocker: expect.stringContaining('-i') },
      },
      {
        command: 'npm test --workspaces',
        expected: { runsJest: false, blocker: null },
      },
      {
        command: 'npm -w ../../core test',
        workingDirectory: 'packages/docs/src',
        expected: { runsJest: true, blocker: null },
      },
      {
        command: 'npm test --workspaces',
        environment: { npm_config_workspace: 'core' },
        expected: { runsJest: true, blocker: null },
      },
    ]

    test.each(cases)('should run as npm does inside the workspace: $command', ({ command, workingDirectory, environment, expected }) => {
      const received = createRoot({
        scripts: { test: 'jest -i' },
        workspaces: ['packages/*'],
        files: WORKSPACE_FILES,
      })
        .createMember({
          directory: 'packages/docs',
          workingDirectory,
        })
        .inspectInvocation(command.split(' '), { environment })

      expect(received)
        .toEqual(expected)
    })

    test('should run a nested npm from the package directory, not the folder npm started in', () => {
      const received = createRoot({
        scripts: { test: 'true' },
        workspaces: ['packages/*'],
        files: {
          ...WORKSPACE_FILES,
          'packages/docs/package.json': JSON.stringify({ name: 'docs', scripts: { test: 'npm run unit -w ../core' } }),
          'packages/core/package.json': JSON.stringify({ name: 'core', scripts: { unit: 'jest' } }),
        },
      })
        .createMember({
          directory: 'packages/docs',
          workingDirectory: 'packages/docs/src',
        })
        .inspectInvocation(['npm', 'test'])

      expect(received)
        .toEqual({ runsJest: true, blocker: expect.stringContaining('npm run unit in the workspace packages/core') })
    })
  })
})
