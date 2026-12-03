import PackageTestScript from '../../../../kit/skills/hora-fast/scripts/PackageTestScript.mjs'

/**
 * Read files from a table of contents, as the working directory would.
 *
 * @param {Record<string, string>} files - Content by relative path.
 * @returns {(filePath: string) => string | null} Reader.
 */
function fileReader (files) {
  return filePath => files[filePath] ?? null
}

/**
 * List the directories under a path, as the working directory would.
 *
 * @param {Record<string, string>} files - Content by relative path.
 * @returns {(directoryPath: string) => Array<string> | null} Lister.
 */
function directoryLister (files) {
  return directoryPath => {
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
  }
}

describe('PackageTestScript', () => {
  describe('#inspect()', () => {
    describe('when the limits reach jest', () => {
      const cases = [
        {
          title: 'jest alone',
          scripts: { test: 'jest' },
          files: {},
        },
        {
          title: 'NODE_OPTIONS extended, then jest',
          scripts: { test: 'export NODE_OPTIONS="$NODE_OPTIONS --experimental-vm-modules"; export NODE_ENV=development; jest' },
          files: {},
        },
        {
          title: 'npm -w on a build before jest',
          scripts: { test: 'npm run -w core build && jest' },
          files: {},
        },
        {
          title: 'NODE_OPTIONS replaced for a setup step only',
          scripts: { test: 'NODE_OPTIONS=--no-warnings node setup.cjs && jest' },
          files: {},
        },
        {
          title: 'NODE_OPTIONS extended in a quoted prefix assignment',
          scripts: { test: 'NODE_OPTIONS="$NODE_OPTIONS --experimental-vm-modules" jest' },
          files: {},
        },
        {
          title: 'a heap cap of its own before the inherited NODE_OPTIONS',
          scripts: { test: 'NODE_OPTIONS="--max-old-space-size=4096 $NODE_OPTIONS" jest' },
          files: {},
        },
        {
          title: 'a quoted pattern holding a pipe',
          scripts: { test: "jest -t 'create|update'" },
          files: {},
        },
        {
          title: 'NODE_OPTIONS extended through cross-env',
          scripts: { test: 'cross-env NODE_OPTIONS="$NODE_OPTIONS --experimental-vm-modules" jest' },
          files: {},
        },
        {
          title: 'node running the jest binary',
          scripts: { test: 'node --experimental-vm-modules node_modules/jest/bin/jest.js' },
          files: {},
        },
      ]

      test.each(cases)('should report jest with no blocker: $title', ({ scripts, files }) => {
        const received = PackageTestScript.create({
          scripts,
          readFile: fileReader(files),
        })
          .inspect()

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
          title: 'vitest',
          scripts: { test: 'vitest run' },
          files: {},
        },
        {
          title: 'a shell file that names jest in a comment only',
          scripts: { test: './scripts/check.sh' },
          files: { 'scripts/check.sh': '#!/bin/sh\n# jest moved to its own job\necho smoke-ok\n' },
        },
        {
          title: 'no test script',
          scripts: {},
          files: {},
        },
        {
          title: 'a workspace script that runs vitest',
          scripts: { test: 'npm run -w core unit' },
          workspaces: ['core'],
          files: { 'core/package.json': JSON.stringify({ scripts: { unit: 'vitest run' } }) },
        },
        {
          title: 'a named workspace beside -ws',
          scripts: { test: 'npm run -ws -w docs unit' },
          workspaces: ['packages/*'],
          files: {
            'packages/core/package.json': JSON.stringify({ scripts: { unit: 'jest' } }),
            'packages/docs/package.json': JSON.stringify({ name: 'docs', scripts: { unit: 'vitest run' } }),
          },
        },
        {
          title: 'a workspace a negated pattern leaves out',
          scripts: { test: 'npm run unit -ws' },
          workspaces: ['packages/*', '!packages/legacy'],
          files: {
            'packages/app/package.json': JSON.stringify({ scripts: { unit: 'vitest run' } }),
            'packages/legacy/package.json': JSON.stringify({ scripts: { unit: 'jest' } }),
          },
        },
        {
          title: 'a parent directory, whose grandchild runs jest',
          scripts: { test: 'npm run -w packages unit' },
          workspaces: ['packages/*', 'packages/team/*'],
          files: {
            'packages/docs/package.json': JSON.stringify({ scripts: { unit: 'vitest run' } }),
            'packages/team/core/package.json': JSON.stringify({ scripts: { unit: 'jest' } }),
          },
        },
        {
          title: 'the root left out by the last --include-workspace-root',
          scripts: { test: 'npm run unit -ws --include-workspace-root=true --include-workspace-root=false', unit: 'jest' },
          workspaces: ['core'],
          files: { 'core/package.json': JSON.stringify({ scripts: { unit: 'vitest run' } }) },
        },
      ]

      test.each(cases)('should report neither jest nor a blocker: $title', ({ scripts, workspaces = [], files }) => {
        const received = PackageTestScript.create({
          scripts,
          workspaces,
          readFile: fileReader(files),
          listDirectory: directoryLister(files),
        })
          .inspect()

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
          title: 'its own --maxWorkers',
          scripts: { test: 'export NODE_OPTIONS="$NODE_OPTIONS --experimental-vm-modules"; jest --maxWorkers=5' },
          files: {},
          expected: '--maxWorkers',
        },
        {
          title: 'its own --max-workers',
          scripts: { test: 'jest --max-workers=5' },
          files: {},
          expected: '--max-workers',
        },
        {
          title: 'its own --worker-idle-memory-limit',
          scripts: { test: 'jest --worker-idle-memory-limit=1GB' },
          files: {},
          expected: '--worker-idle-memory-limit',
        },
        {
          title: 'its own -i',
          scripts: { test: 'jest -i' },
          files: {},
          expected: '-i',
        },
        {
          title: 'NODE_OPTIONS replaced on the jest command',
          scripts: { test: 'echo "$NODE_OPTIONS" && NODE_OPTIONS=--no-warnings jest' },
          files: {},
          expected: 'NODE_OPTIONS',
        },
        {
          title: 'NODE_OPTIONS exported without the inherited value',
          scripts: { test: 'export NODE_OPTIONS=--experimental-vm-modules; jest' },
          files: {},
          expected: 'NODE_OPTIONS',
        },
        {
          title: 'a command after jest',
          scripts: { test: 'jest && echo done' },
          files: {},
          expected: 'last command',
        },
        {
          title: './test.sh running jest',
          scripts: { test: 'export NODE_ENV=development; ./test.sh' },
          files: { 'test.sh': '#!/bin/bash\nfunction jestCommand () {\n  npx jest --passWithNoTests "$@"\n}\njestCommand\n' },
          expected: './test.sh',
        },
        {
          title: 'a shell file named without ./',
          scripts: { test: 'scripts/test.sh' },
          files: { 'scripts/test.sh': '#!/bin/sh\nexec jest "$@"\n' },
          expected: 'scripts/test.sh',
        },
        {
          title: 'a quoted shell file run by bash',
          scripts: { test: 'bash "./scripts/test.sh"' },
          files: { 'scripts/test.sh': '#!/bin/sh\nexec jest "$@"\n' },
          expected: './scripts/test.sh',
        },
        {
          title: 'a shell file whose name holds jest',
          scripts: { test: './scripts/run-jest.sh' },
          files: { 'scripts/run-jest.sh': '#!/bin/sh\nexec jest "$@"\n' },
          expected: './scripts/run-jest.sh',
        },
        {
          title: 'NODE_OPTIONS assigned without export',
          scripts: { test: 'NODE_OPTIONS=--no-warnings; jest' },
          files: {},
          expected: 'NODE_OPTIONS',
        },
        {
          title: 'NODE_OPTIONS replaced through cross-env',
          scripts: { test: 'cross-env NODE_OPTIONS=--experimental-vm-modules jest' },
          files: {},
          expected: 'NODE_OPTIONS',
        },
        {
          title: 'a heap size node sets itself',
          scripts: { test: 'node --max-old-space-size=4096 node_modules/jest/bin/jest.js' },
          files: {},
          expected: '--max-old-space-size',
        },
        {
          title: 'a separator in the jest arguments',
          scripts: { test: 'jest -- src/unit' },
          files: {},
          expected: '--',
        },
        {
          title: 'a comment after jest',
          scripts: { test: 'jest --ci # unit tests' },
          files: {},
          expected: 'comment',
        },
        {
          title: 'a launcher it cannot read',
          scripts: { test: 'yarn jest' },
          files: {},
          expected: 'cannot tell how',
        },
        {
          title: 'NODE_OPTIONS replaced, then extended on the jest command',
          scripts: { test: 'export NODE_OPTIONS=--no-warnings; NODE_OPTIONS="$NODE_OPTIONS" jest' },
          files: {},
          expected: 'NODE_OPTIONS',
        },
        {
          title: 'a heap size inside NODE_OPTIONS',
          scripts: { test: 'NODE_OPTIONS="$NODE_OPTIONS --max-old-space-size=512" jest' },
          files: {},
          expected: '--max-old-space-size',
        },
        {
          title: 'a heap cap before a single-quoted NODE_OPTIONS the shell leaves unexpanded',
          scripts: { test: "NODE_OPTIONS='--max-old-space-size=8192 $NODE_OPTIONS' jest" },
          files: {},
          expected: '--max-old-space-size',
        },
        {
          title: 'a single-quoted NODE_OPTIONS the shell leaves unexpanded',
          scripts: { test: "NODE_OPTIONS='$NODE_OPTIONS --enable-source-maps' jest" },
          files: {},
          expected: 'NODE_OPTIONS',
        },
        {
          title: 'an escaped NODE_OPTIONS the shell leaves unexpanded',
          scripts: { test: 'NODE_OPTIONS="\\$NODE_OPTIONS --enable-source-maps" jest' },
          files: {},
          expected: 'NODE_OPTIONS',
        },
        {
          title: 'NODE_OPTIONS replaced by a parameter expansion that only tests the inherited value',
          scripts: { test: ['NODE_OPTIONS="$', '{NODE_OPTIONS:+--enable-source-maps}" jest'].join('') },
          files: {},
          expected: 'NODE_OPTIONS',
        },
        {
          title: 'NODE_OPTIONS unexported before jest',
          scripts: { test: 'export -n NODE_OPTIONS; jest' },
          files: {},
          expected: 'NODE_OPTIONS',
        },
        {
          title: 'a heap size node sets with underscores',
          scripts: { test: 'node --max_old_space_size=512 node_modules/jest/bin/jest.js' },
          files: {},
          expected: '--max-old-space-size',
        },
        {
          title: 'env with an option of its own',
          scripts: { test: 'env -i PATH="$PATH" jest' },
          files: {},
          expected: 'cannot tell how',
        },
        {
          title: 'jest started earlier in a form it cannot read',
          scripts: { test: "sh -c 'jest --ci' && jest" },
          files: {},
          expected: 'cannot tell how',
        },
        {
          title: 'jest run in the background',
          scripts: { test: 'jest --ci & jest' },
          files: {},
          expected: 'last command',
        },
        {
          title: 'a separator after jest',
          scripts: { test: 'jest --ci;' },
          files: {},
          expected: 'after jest',
        },
        {
          title: 'a wrapper named jest.js',
          scripts: { test: 'node scripts/jest.js' },
          files: {},
          expected: 'cannot tell how',
        },
        {
          title: 'the jest binary held in a variable',
          scripts: { test: 'JEST_BIN=jest; "$JEST_BIN"' },
          files: {},
          expected: 'cannot tell how',
        },
        {
          title: 'another npm script running jest',
          scripts: { test: 'npm run unit', unit: 'jest' },
          files: {},
          expected: 'npm run unit',
        },
        {
          title: 'a workspace script named with -w',
          scripts: { test: 'npm run -w core unit' },
          workspaces: ['core'],
          files: { 'core/package.json': JSON.stringify({ scripts: { unit: 'jest' } }) },
          expected: 'npm run unit in the workspace core',
        },
        {
          title: 'a workspace named by its path with --workspace=',
          scripts: { test: 'npm run --workspace=packages/core unit' },
          workspaces: ['packages/*'],
          files: { 'packages/core/package.json': JSON.stringify({ name: '@acme/core', scripts: { unit: 'jest' } }) },
          expected: 'npm run unit in the workspace packages/core',
        },
        {
          title: 'a workspace named by its package name with --workspace',
          scripts: { test: 'npm run unit --workspace @acme/core' },
          workspaces: ['packages/*'],
          files: { 'packages/core/package.json': JSON.stringify({ name: '@acme/core', scripts: { unit: 'jest' } }) },
          expected: 'npm run unit in the workspace packages/core',
        },
        {
          title: 'workspaces selected by their parent directory',
          scripts: { test: 'npm run -w packages unit' },
          workspaces: ['packages/*'],
          files: { 'packages/core/package.json': JSON.stringify({ scripts: { unit: 'jest' } }) },
          expected: 'npm run unit in the workspace packages/core',
        },
        {
          title: 'every workspace with --workspaces',
          scripts: { test: 'npm run --workspaces unit' },
          workspaces: ['packages/*'],
          files: {
            'packages/app/package.json': JSON.stringify({ scripts: { unit: 'vitest run' } }),
            'packages/core/package.json': JSON.stringify({ scripts: { unit: 'jest' } }),
          },
          expected: 'npm run unit in the workspace packages/core',
        },
        {
          title: 'every workspace with -ws',
          scripts: { test: 'npm run unit -ws' },
          workspaces: { packages: ['core'] },
          files: { 'core/package.json': JSON.stringify({ scripts: { unit: 'jest' } }) },
          expected: 'npm run unit in the workspace core',
        },
        {
          title: 'a workspace flag before run',
          scripts: { test: 'npm -w core run unit' },
          workspaces: ['core'],
          files: { 'core/package.json': JSON.stringify({ scripts: { unit: 'jest' } }) },
          expected: 'npm run unit in the workspace core',
        },
        {
          title: 'npm test of a workspace',
          scripts: { test: 'npm test -w core' },
          workspaces: ['core'],
          files: { 'core/package.json': JSON.stringify({ scripts: { test: 'jest' } }) },
          expected: 'npm run test in the workspace core',
        },
        {
          title: 'a workspace script reaching jest through its own shell file',
          scripts: { test: 'npm run -w core unit' },
          workspaces: ['core'],
          files: {
            'core/package.json': JSON.stringify({ scripts: { unit: './test.sh' } }),
            'core/test.sh': '#!/bin/sh\nexec jest "$@"\n',
          },
          expected: 'npm run unit in the workspace core',
        },
        {
          title: 'a root script passed -w after --',
          scripts: { test: 'npm run unit -- -w 2', unit: 'jest' },
          files: {},
          expected: 'npm run unit',
        },
        {
          title: 'a workspace named by its directory when it has no name',
          scripts: { test: 'npm test -w core' },
          workspaces: ['packages/*'],
          files: { 'packages/core/package.json': JSON.stringify({ scripts: { test: 'jest' } }) },
          expected: 'npm run test in the workspace packages/core',
        },
        {
          title: 'the workspace root included with =true',
          scripts: { test: 'npm -ws --include-workspace-root=true run unit', unit: 'jest' },
          workspaces: ['core'],
          files: { 'core/package.json': JSON.stringify({ scripts: { unit: 'vitest run' } }) },
          expected: 'npm run unit',
        },
        {
          title: 'jest in pretest',
          scripts: { test: 'true', pretest: 'jest' },
          files: {},
          expected: 'the pretest script',
        },
        {
          title: 'jest in posttest',
          scripts: { test: 'vitest run', posttest: 'jest' },
          files: {},
          expected: 'the posttest script',
        },
        {
          title: 'jest in the pre script of another npm script',
          scripts: { test: 'npm run unit', unit: 'vitest run', preunit: 'jest' },
          files: {},
          expected: 'npm run preunit',
        },
        {
          title: 'jest in the post script of a workspace run',
          scripts: { test: 'npm test -w core' },
          workspaces: ['core'],
          files: { 'core/package.json': JSON.stringify({ scripts: { test: 'true', posttest: 'jest' } }) },
          expected: 'npm run posttest in the workspace core',
        },
        {
          title: 'a sibling workspace run from a workspace script',
          scripts: { test: 'npm run -w a unit' },
          workspaces: ['packages/*'],
          files: {
            'packages/a/package.json': JSON.stringify({ scripts: { unit: 'npm test -w ../b' } }),
            'packages/b/package.json': JSON.stringify({ scripts: { test: 'jest' } }),
          },
          expected: 'npm run unit in the workspace packages/a',
        },
        {
          title: 'a flag taking a value before the subcommand',
          scripts: { test: 'npm --loglevel warn -w core run unit' },
          workspaces: ['core'],
          files: { 'core/package.json': JSON.stringify({ scripts: { unit: 'jest' } }) },
          expected: 'npm run unit in the workspace core',
        },
        {
          title: 'the script name after --',
          scripts: { test: 'npm run -w core -- unit' },
          workspaces: ['core'],
          files: { 'core/package.json': JSON.stringify({ scripts: { unit: 'jest' } }) },
          expected: 'npm run unit in the workspace core',
        },
        {
          title: 'a nested workspace matched by **',
          scripts: { test: 'npm run unit -ws' },
          workspaces: ['packages/**'],
          files: { 'packages/team/core/package.json': JSON.stringify({ scripts: { unit: 'jest' } }) },
          expected: 'npm run unit in the workspace packages/team/core',
        },
        {
          title: 'a workspace pattern it cannot read',
          scripts: { test: 'npm run unit -ws' },
          workspaces: ['packages/@(a|b)'],
          files: {},
          expected: 'packages/@(a|b)',
        },
      ]

      test.each(cases)('should name the blocker: $title', ({ scripts, workspaces = [], files, expected }) => {
        const received = PackageTestScript.create({
          scripts,
          workspaces,
          readFile: fileReader(files),
          listDirectory: directoryLister(files),
        })
          .inspect()

        expect(received.runsJest)
          .toBe(true)
        expect(received.blocker)
          .toContain(expected)
      })
    })
  })
})
