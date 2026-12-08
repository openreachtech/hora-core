import {
  readdirSync,
  readFileSync,
} from 'node:fs'
import {
  join,
} from 'node:path'
import {
  fileURLToPath,
} from 'node:url'

const repoRoot = fileURLToPath(new URL('../../../', import.meta.url))
const sourceRoot = join(repoRoot, 'kit')

/*
 * The kit is a stack-agnostic orchestrator: everything specific to a
 * technology stack lives in the boilerplate's stack handbook (docs/stack/ at
 * a project's root) or in the equipped skills package, and a hora file states
 * only the kind of answer it needs (kit/skills/hora/references/structure.md,
 * "The division of labor"). A stack name written into the kit — even as an
 * example — is a copy that goes stale in silence, so this suite holds the
 * line mechanically: no file under kit/ may mention one.
 *
 * Each entry is a word the kit has no business knowing. Patterns carry word
 * boundaries where the token collides with an ordinary English fragment;
 * "express" is left out entirely because the bare verb is legitimate prose.
 *
 * The same line holds for a tool the kit delegates to rather than names: a
 * test cache's own vocabulary — its package, its state file — belongs to
 * whichever equipped skill covers caching, so the kit states only the kind of
 * answer it needs and matches on descriptions at run time.
 */
const forbiddenTokens = [
  { token: 'renchan', pattern: /renchan/iu },
  { token: 'furo', pattern: /\bfuro\b/iu },
  { token: 'nuxt', pattern: /nuxt/iu },
  { token: 'vue', pattern: /\bvue\b/iu },
  { token: 'graphql', pattern: /graphql/iu },
  { token: 'sdl', pattern: /\bsdl\b/iu },
  { token: 'sequelize', pattern: /sequelize/iu },
  { token: 'mariadb', pattern: /mariadb/iu },
  { token: 'mysql', pattern: /\bmysql\b/iu },
  { token: 'redis', pattern: /\bredis\b/iu },
  { token: 'ioredis', pattern: /ioredis/iu },
  { token: 'bullmq', pattern: /bullmq/iu },
  { token: 'pm2', pattern: /\bpm2\b/iu },
  { token: 'minio', pattern: /\bminio\b/iu },
  { token: 'elasticsearch', pattern: /elasticsearch/iu },
  { token: 'kafka', pattern: /kafka/iu },
  { token: 'qdrant', pattern: /qdrant/iu },
  { token: 'mentsu', pattern: /mentsu/iu },
  { token: 'hora-cache', pattern: /hora-cache/iu },
  { token: 'django', pattern: /django/iu },
  { token: 'python', pattern: /python/iu },
  { token: 'nextjs', pattern: /next\.?js/iu },
  { token: 'react', pattern: /\breact\b/iu },
  { token: 'npm', pattern: /\bnpm\b/iu },
  { token: 'eslint', pattern: /eslint(?!-exception)/iu },
  { token: 'jest', pattern: /\bjest\b/iu },
  { token: 'pytest', pattern: /pytest/iu },
  { token: 'ruff', pattern: /\bruff\b/iu },
  { token: 'vitest', pattern: /vitest/iu },
]

/*
 * A deliberate, discussed exception names its file and its token here, one
 * pair per line, with the reason beside it.
 */
const allowedMentions = [
  {
    relativePath: 'skills/hora-fast/references/heavy-commands.md',
    token: 'jest',
    linePattern: /^\| (?:`--worker-memory`|jest) \|/u,
    reason: 'documents run-heavy.mjs jest worker-memory flags',
  },
  {
    relativePath: 'skills/hora-fast/references/heavy-commands.md',
    token: 'npm',
    linePattern: /^\| jest \|/u,
    reason: 'documents run-heavy.mjs npm test inspection',
  },
  { relativePath: 'skills/hora-fast/scripts/HeavyCommandRunner.mjs', token: 'jest', reason: 'run-heavy.mjs jest launcher' },
  { relativePath: 'skills/hora-fast/scripts/HeavyCommandRunner.mjs', token: 'npm', reason: 'run-heavy.mjs npm test script inspection' },
  { relativePath: 'skills/hora-fast/scripts/JestLaunch.mjs', token: 'jest', reason: 'run-heavy.mjs jest command detector' },
  { relativePath: 'skills/hora-fast/scripts/JestLaunch.mjs', token: 'npm', reason: 'run-heavy.mjs npm test script detector' },
  { relativePath: 'skills/hora-fast/scripts/JestWorkerPlanner.mjs', token: 'jest', reason: 'run-heavy.mjs jest worker memory planner' },
  { relativePath: 'skills/hora-fast/scripts/NpmConfigKeys.mjs', token: 'npm', reason: 'run-heavy.mjs npm config key table' },
  { relativePath: 'skills/hora-fast/scripts/NpmRunArguments.mjs', token: 'npm', reason: 'run-heavy.mjs npm run argument parser' },
  { relativePath: 'skills/hora-fast/scripts/PackageLocator.mjs', token: 'npm', reason: 'run-heavy.mjs npm workspace package locator' },
  { relativePath: 'skills/hora-fast/scripts/PackageManifest.mjs', token: 'npm', reason: 'run-heavy.mjs package.json reader' },
  { relativePath: 'skills/hora-fast/scripts/PackageTestScript.mjs', token: 'jest', reason: 'run-heavy.mjs npm test script jest analyzer' },
  { relativePath: 'skills/hora-fast/scripts/PackageTestScript.mjs', token: 'npm', reason: 'run-heavy.mjs npm test script analyzer' },
  { relativePath: 'skills/hora-fast/scripts/PackageWorkspaces.mjs', token: 'npm', reason: 'run-heavy.mjs npm workspace selector' },
]

/**
 * List every file below a directory, as paths relative to it.
 *
 * @param {string} root - Directory to walk.
 * @param {Array<string>} segments - Path segments accumulated so far.
 * @returns {Array<string>} Relative file paths, in directory order.
 */
function listFiles (
  root,
  segments
) {
  const entries = readdirSync(join(root, ...segments), { withFileTypes: true })

  const files = entries
    .filter(it => it.isFile())
    .map(it => [...segments, it.name].join('/'))

  const nested = entries
    .filter(it => it.isDirectory())
    .flatMap(it => listFiles(root, [...segments, it.name]))

  return [
    ...files,
    ...nested,
  ]
}

/**
 * Collect every forbidden mention in one file, as `<token> at line <n>: <line>`.
 *
 * @param {string} relativePath - Path below kit/.
 * @returns {Array<string>} One entry per offending token per line.
 */
function collectMentions (relativePath) {
  const lines = readFileSync(join(sourceRoot, relativePath), 'utf8')
    .split('\n')

  return forbiddenTokens
    .flatMap(({ token, pattern }) =>
      lines
        .map((line, index) => ({
          line,
          lineNumber: index + 1,
        }))
        .filter(({ line }) =>
          pattern.test(line)
          && !allowedMentions.some(it =>
            it.relativePath === relativePath
            && it.token === token
            && (!it.linePattern || it.linePattern.test(line))
          )
        )
        .map(({ line, lineNumber }) => `${token} at line ${lineNumber}: ${line.trim()}`)
    )
}

describe('Stack-agnostic kit', () => {
  describe('no file under kit/ names a stack', () => {
    const cases = listFiles(sourceRoot, [])
      .map(it => ({ relativePath: it }))

    test.each(cases)('$relativePath', ({ relativePath }) => {
      const actual = collectMentions(relativePath)

      expect(actual)
        .toEqual([])
    })
  })
})
