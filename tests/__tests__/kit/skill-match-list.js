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

describe('skill list a /hora-spec stage matches against', () => {
  const structure = readKitFile('skills/hora/references/structure.md')
  const stages = readKitFile('skills/hora-spec/references/stages.md')

  describe('structure.md', () => {
    test('should build a list from skills.byOrigin of each origin named, plus skills.anyRow', () => {
      expect(structure)
        .toMatch(/A list is the `skills\.byOrigin` of each origin named, plus `skills\.anyRow`/u)
    })

    test('should name every origin resolved.json lists for the /hora-spec stages', () => {
      expect(structure)
        .toMatch(/\| `\/hora-spec` stages \| every origin `resolved\.json` lists \|/u)
    })
  })

  describe('stages.md', () => {
    test('should match against skills.byOrigin of every origin resolved.json lists, plus skills.anyRow', () => {
      expect(stages)
        .toMatch(/against `skills\.byOrigin` of every origin `resolved\.json` lists, plus `skills\.anyRow`/u)
    })
  })
})
