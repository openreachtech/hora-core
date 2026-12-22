import {
  readFileSync,
} from 'node:fs'
import {
  fileURLToPath,
} from 'node:url'

const kitRoot = fileURLToPath(new URL('../../../kit/', import.meta.url))

/**
 * Read a kit file.
 *
 * @param {string} relativePath - Path below kit/.
 * @returns {string} File content.
 */
function readKitFile (relativePath) {
  return readFileSync(`${kitRoot}${relativePath}`, 'utf8')
}

describe('release tag command', () => {
  const commits = readKitFile('skills/hora/references/commits.md')

  describe('commits.md', () => {
    test('should print the tag command for the merge commit', () => {
      expect(commits)
        .toContain('git tag <version> <merge commit>')
    })

    test('should push the same tag only when the tag command succeeded', () => {
      expect(commits)
        .toContain('git tag <version> <merge commit> && git push origin refs/tags/<version>')
    })

    test('should stop when the remote cannot be read', () => {
      expect(commits)
        .toContain('A nonzero exit means the remote could not be read')
    })

    test('should judge a deleted remote branch by ls-remote, never by a missing ref', () => {
      expect(commits)
        .toContain('git ls-remote --exit-code origin refs/heads/release/<version>')
    })

    test('should look for the merge commit on the first parents of origin/main', () => {
      expect(commits)
        .toContain('git rev-list --first-parent --merges --reverse origin/main')
    })

    test('should never tag the tip of origin/main', () => {
      expect(commits)
        .not
        .toMatch(/git tag <version> origin\/main/u)
    })

    test('should ask which commit to tag when a fast-forward left no merge commit', () => {
      expect(commits)
        .toMatch(/fast-forwarded[\s\S]*ask which commit to tag/u)
    })

    test('should leave a squash-merged release to be tagged by hand', () => {
      expect(commits)
        .toMatch(/squash-merged release never passes condition 1/u)
    })

    test('should skip a merge whose first parent already holds the tip', () => {
      expect(commits)
        .toContain('! git merge-base --is-ancestor "$tip" "$merge^1"')
    })

    test('should read the remote release branch and never the local one', () => {
      expect(commits)
        .toContain('tip=$(git rev-parse origin/release/<version>)')
      expect(commits)
        .not
        .toMatch(/git rev-parse release\/<version>/u)
      expect(commits)
        .not
        .toMatch(/is-ancestor release\/<version>/u)
    })

    test('should check the tag on the remote, not a local tag', () => {
      expect(commits)
        .toContain('git ls-remote --tags origin refs/tags/<version>')
    })

    test('should check every version that has a release branch and no tag', () => {
      expect(commits)
        .toMatch(/every version that has an `origin\/release\/<version>`/u)
    })

    test('should also check a version under specs/ on origin/main whose release branch is gone', () => {
      expect(commits)
        .toMatch(/every version with a directory under `specs\/` on `origin\/main`, no tag and no `origin\/release\/<version>`/u)
    })

    test('should judge the hora repository in condition 1 by the check a row passes, with its accepted tip', () => {
      expect(commits)
        .toContain('1. the hora repository passes the check above as the row `app`, run at its root')
    })

    test('should never pass condition 1 on the opening marker of a gone branch', () => {
      expect(commits)
        .not
        .toContain('the `Release <version>` marker is on `origin/main`')
      expect(commits)
        .not
        .toContain('awk -v s=\'Release <version>\'')
    })

    test('should take the accepted tip of the hora repository as the tip of a gone branch', () => {
      expect(commits)
        .toContain('**Where the branch is gone, `tip` is the `app` entry condition 1 read**, and the loop finds the merge that brought it in.')
    })

    test('should fail condition 1 on a tips: line with no app entry, and ask for a new sweep', () => {
      expect(commits)
        .toContain('A `tips:` line with no `app` entry was written before the line carried one, and fails condition 1: print no command, and ask for a new whole-version `/hora-accept` run.')
    })

    test('should pass a row only when its remote branch is merged or gone', () => {
      expect(commits)
        .toMatch(/exits 2 \(a human deleted the branch after the PR merged\)/u)
      expect(commits)
        .toMatch(/missing ref alone passes nothing/u)
    })

    test('should pass a row whose branch is gone only when its accepted tip is on origin/main', () => {
      expect(commits)
        .toMatch(/exits 2 \(a human deleted the branch after the PR merged\) and `git -C <myproject>-<row> merge-base --is-ancestor <tip> origin\/main` exits 0/u)
      expect(commits)
        .toMatch(/`tips:` line of the newest `\.hora\/acceptance\/<version>\/_sweep\.md` block/u)
    })

    test('should read the accepted tip from the remote hora repository, never the working tree', () => {
      expect(commits)
        .toContain('read in the hora repository with `git show origin/release/<version>:<path>`, or `git show origin/main:<path>` once that branch is gone, never from the working tree')
    })

    test('should skip a release branch or a specs directory not named as x.y.z', () => {
      expect(commits)
        .toContain('**A version is a name that matches `^[0-9]+\\.[0-9]+\\.[0-9]+$`.** Skip any other `release/*` branch or directory')
    })

    test('should run the check of a row in its declared Directory when it has one', () => {
      expect(commits)
        .toContain('**Where a row declares a `Directory`, every `git -C <myproject>-<row>` here runs in that directory instead.**')
    })

    test('should state that hora-core never merges or tags by itself', () => {
      expect(commits)
        .toMatch(/never merges and never tags/u)
    })
  })

  describe('/hora step 0', () => {
    test('should point at the release tag check in commits.md', () => {
      const skill = readKitFile('skills/hora/SKILL.md')

      expect(skill)
        .toMatch(/references\/commits\.md, "Tagging a merged version"/u)
    })
  })

  describe('/hora-accept', () => {
    test('should record the tip of the hora repository on the tips: line', () => {
      const skill = readKitFile('skills/hora-accept/SKILL.md')

      expect(skill)
        .toContain('<!-- tips: app=1c7e2d4, backend=3f2a1c9, frontend-employee=8b41d07 -->')
      expect(skill)
        .toContain('`app` is the hora repository\'s, read the same way at its root.')
    })

    test('should hold a verdict on the row tips alone, never on the app tip', () => {
      const skill = readKitFile('skills/hora-accept/SKILL.md')

      expect(skill)
        .toContain('**A sweep\'s verdict holds only while every row\'s tip it names still stands.**')
      expect(skill)
        .toContain('**The `app` tip is the one no verdict waits on.**')
    })

    test('should point at release condition 1 as the reader of the app tip', () => {
      const skill = readKitFile('skills/hora-accept/SKILL.md')

      expect(skill)
        .toContain('Release condition 1 reads it, to check that `main` holds what the run accepted (`../hora/references/commits.md`, "Tagging a merged version").')
    })
  })
})
