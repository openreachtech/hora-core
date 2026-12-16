import {
  readFileSync,
} from 'node:fs'

describe('finish and merge-gate wings in hora-core', () => {
  describe('skills/hora-accept/SKILL.md and references/sweep-finish.md', () => {
    const skill = readFileSync(new URL('../../../kit/skills/hora-accept/SKILL.md', import.meta.url), 'utf8')
    const reference = readFileSync(new URL('../../../kit/skills/hora-accept/references/sweep-finish.md', import.meta.url), 'utf8')

    test('should run the four run-level checks before writing any block verdict', () => {
      expect(skill)
        .toContain('Before writing any block\'s verdict (at a feature gate or at a sweep), run the four run-level checks in `./references/sweep-finish.md` ("Four things that are always checked, whatever the delegates find").')
    })

    test('should expose a [wing] section to finish a version sweep', () => {
      expect(skill)
        .toContain('Once a `_sweep.md` block is written and committed, finish it as `./references/sweep-finish.md` ("How to finish a version sweep") says.')
      expect(reference)
        .toContain('## [wing] How to finish a version sweep')
    })

    test('should require reading mode, reach, and tips before treating a sweep as full', () => {
      expect(reference)
        .toContain('A block written with `mode: faster` or `reach: scoped` is not a full-version pass, so any step added here reads `mode:`, `reach:`, and `tips:` before acting.')
    })
  })

  describe('skills/hora-hotfix/SKILL.md', () => {
    const received = readFileSync(new URL('../../../kit/skills/hora-hotfix/SKILL.md', import.meta.url), 'utf8')

    test('should expose a [wing] section to finish a hotfix before H6 merges', () => {
      expect(received)
        .toContain('### [wing] How to finish a hotfix')
      expect(received)
        .toContain('finish it as "How to finish a hotfix", below, says, before H6 merges into `main`.')
    })
  })

  describe('skills/hora/references/done-criteria.md', () => {
    const received = readFileSync(new URL('../../../kit/skills/hora/references/done-criteria.md', import.meta.url), 'utf8')

    test('should expose a [wing] merge gate narrowed with [wing:and]', () => {
      expect(received)
        .toContain('### [wing] Whether a version may merge')
      expect(received)
        .toContain('Merge into `main` only where "Whether a version may merge", below, says yes.')
    })
  })

  describe('docs/addons.md and docs/addons.ja.md', () => {
    const enDoc = readFileSync(new URL('../../../docs/addons.md', import.meta.url), 'utf8')
    const jaDoc = readFileSync(new URL('../../../docs/addons.ja.md', import.meta.url), 'utf8')

    const headings = [
      { name: 'Whether a version may merge', expected: '`[wing] Whether a version may merge`' },
      { name: 'How to finish a version sweep', expected: '`[wing] How to finish a version sweep`' },
      { name: 'How to finish a hotfix', expected: '`[wing] How to finish a hotfix`' },
    ]

    test.each(headings)('documents $name in both English and Japanese addon guides', ({ expected }) => {
      expect(enDoc)
        .toContain(expected)
      expect(jaDoc)
        .toContain(expected)
    })
  })
})
