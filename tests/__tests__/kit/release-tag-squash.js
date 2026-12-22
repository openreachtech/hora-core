import {
  execFileSync,
} from 'node:child_process'
import {
  mkdtempSync,
  readFileSync,
  rmSync,
  writeFileSync,
} from 'node:fs'
import os from 'node:os'
import path from 'node:path'
import {
  fileURLToPath,
} from 'node:url'

const commits = readFileSync(
  fileURLToPath(new URL('../../../kit/skills/hora/references/commits.md', import.meta.url)),
  'utf8'
)

describe('release tag loop of commits.md', () => {
  const [, script] = commits.match(/```bash\n(tip=[\s\S]*?)```/u)

  const versionScript = script
    .replaceAll('<version>', '1.0.0')

  const runGit = ({ repositoryPath, args }) => execFileSync(
    'git',
    [
      '-c',
      'user.name=example',
      '-c',
      'user.email=user@example.com',
      '-c',
      'commit.gpgsign=false',
      '-c',
      'core.hooksPath=/dev/null',
      ...args,
    ],
    { cwd: repositoryPath, encoding: 'utf8' }
  )
    .trim()

  const commitFile = ({ repositoryPath, fileName }) => {
    writeFileSync(path.join(repositoryPath, fileName), `${fileName}\n`)
    runGit({ repositoryPath, args: ['add', fileName] })
    runGit({ repositoryPath, args: ['commit', '-qm', `Add ${fileName}`] })
  }

  const createRepository = () => {
    const repositoryPath = mkdtempSync(path.join(os.tmpdir(), 'hora-release-tag-'))

    runGit({ repositoryPath, args: ['init', '-q', '-b', 'main'] })
    commitFile({ repositoryPath, fileName: 'base.txt' })
    runGit({ repositoryPath, args: ['switch', '-qc', 'release/1.0.0'] })
    commitFile({ repositoryPath, fileName: 'release.txt' })
    runGit({ repositoryPath, args: ['update-ref', 'refs/remotes/origin/release/1.0.0', 'HEAD'] })

    return repositoryPath
  }

  const runLoop = ({ repositoryPath }) => {
    runGit({ repositoryPath, args: ['update-ref', 'refs/remotes/origin/main', 'main'] })

    return execFileSync(
      'bash',
      ['-c', versionScript],
      { cwd: repositoryPath, encoding: 'utf8' }
    )
      .trim()
  }

  test('should print the merge that brought the release in, never a later one', () => {
    const repositoryPath = createRepository()

    runGit({ repositoryPath, args: ['switch', '-q', 'main'] })
    runGit({ repositoryPath, args: ['merge', '-q', '--no-ff', '-m', 'Merge the release', 'release/1.0.0'] })

    const expected = runGit({ repositoryPath, args: ['rev-parse', 'main'] })

    runGit({ repositoryPath, args: ['switch', '-qc', 'hotfix/0001'] })
    commitFile({ repositoryPath, fileName: 'hotfix.txt' })
    runGit({ repositoryPath, args: ['switch', '-q', 'main'] })
    runGit({ repositoryPath, args: ['merge', '-q', '--no-ff', '-m', 'Merge the hotfix', 'hotfix/0001'] })

    const received = runLoop({ repositoryPath })

    rmSync(repositoryPath, { force: true, recursive: true })

    expect(received)
      .toBe(expected)
  })

  test('should print ask, and no commit, for a squash whose old tip a later branch brought in', () => {
    const repositoryPath = createRepository()

    runGit({ repositoryPath, args: ['switch', '-qc', 'update/later'] })
    commitFile({ repositoryPath, fileName: 'later.txt' })
    runGit({ repositoryPath, args: ['switch', '-q', 'main'] })
    runGit({ repositoryPath, args: ['merge', '-q', '--squash', 'release/1.0.0'] })
    runGit({ repositoryPath, args: ['commit', '-qm', 'Release 1.0.0'] })
    commitFile({ repositoryPath, fileName: 'after.txt' })
    runGit({ repositoryPath, args: ['merge', '-q', '--no-ff', '-m', 'Merge a later branch', 'update/later'] })

    const received = runLoop({ repositoryPath })

    rmSync(repositoryPath, { force: true, recursive: true })

    expect(received)
      .toBe('ask')
  })

  test('should print ask when main dropped a file of the squashed release before the later merge', () => {
    const repositoryPath = createRepository()

    runGit({ repositoryPath, args: ['switch', '-qc', 'update/later'] })
    commitFile({ repositoryPath, fileName: 'later.txt' })
    runGit({ repositoryPath, args: ['switch', '-q', 'main'] })
    runGit({ repositoryPath, args: ['merge', '-q', '--squash', 'release/1.0.0'] })
    runGit({ repositoryPath, args: ['commit', '-qm', 'Release 1.0.0'] })
    runGit({ repositoryPath, args: ['rm', '-q', 'release.txt'] })
    runGit({ repositoryPath, args: ['commit', '-qm', 'Purge release.txt'] })
    runGit({ repositoryPath, args: ['merge', '-q', '--no-ff', '-m', 'Merge a later branch', 'update/later'] })

    const received = runLoop({ repositoryPath })

    rmSync(repositoryPath, { force: true, recursive: true })

    expect(received)
      .toBe('ask')
  })

  test('should print ask when the squash resolved a conflict, so the two cannot be compared', () => {
    const repositoryPath = createRepository()
    const commitTimeout = ({ timeout }) => {
      writeFileSync(path.join(repositoryPath, 'timeout.txt'), `${timeout}\n`)
      runGit({ repositoryPath, args: ['add', 'timeout.txt'] })
      runGit({ repositoryPath, args: ['commit', '-qm', `Adjust the timeout to ${timeout}`] })
    }

    commitTimeout({ timeout: 60 })
    runGit({ repositoryPath, args: ['update-ref', 'refs/remotes/origin/release/1.0.0', 'HEAD'] })
    runGit({ repositoryPath, args: ['switch', '-qc', 'update/later'] })
    commitTimeout({ timeout: 90 })
    commitFile({ repositoryPath, fileName: 'later.txt' })
    runGit({ repositoryPath, args: ['switch', '-q', 'main'] })
    commitTimeout({ timeout: 45 })
    commitFile({ repositoryPath, fileName: 'release.txt' })
    commitTimeout({ timeout: 90 })
    runGit({ repositoryPath, args: ['merge', '-q', '--no-ff', '-m', 'Merge a later branch', 'update/later'] })

    const received = runLoop({ repositoryPath })

    rmSync(repositoryPath, { force: true, recursive: true })

    expect(received)
      .toBe('ask')
  })
})
