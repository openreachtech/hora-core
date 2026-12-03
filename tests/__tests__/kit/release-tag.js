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

    test('should print the push command for the same tag', () => {
      expect(commits)
        .toContain('git push origin <version>')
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

    test('should ask which commit to tag when no merge commit exists', () => {
      expect(commits)
        .toMatch(/fast-forward or squash/u)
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
})
