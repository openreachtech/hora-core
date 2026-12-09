import {
  existsSync,
  readFileSync,
} from 'node:fs'

describe('skills/hora-build/references/checkpoints.md', () => {
  describe('frontend exit conditions', () => {
    const checkpoints = readFileSync(new URL('../../../kit/skills/hora-build/references/checkpoints.md', import.meta.url), 'utf8')

    test('should require the isolated stub at checkpoint 14 and for responsive work at 15', () => {
      expect(checkpoints)
        .toMatch(/## 14\.[^]+?\*\*Exit condition\*\*[^\n]+stub-only launch target/u)
      expect(checkpoints)
        .toMatch(/## 15\.[^]+?\*\*Responsive[^\n]+stub-only launch target/u)
    })

    test('should require browser evidence from the actual launch target at checkpoint 16', () => {
      expect(checkpoints)
        .toMatch(/## 16\.[^]+?\*\*Exit condition\*\*[^\n]+actual launch target[^\n]+browser/u)
    })
  })
})

describe('skills/hora-build/SKILL.md', () => {
  describe('Step 9', () => {
    const skill = readFileSync(new URL('../../../kit/skills/hora-build/SKILL.md', import.meta.url), 'utf8')

    test('should hold checkpoint 16 after a unit suite pass until the main session checks browser evidence', () => {
      expect(skill)
        .toMatch(/At 16, the main session must also verify the actual-target browser evidence before writing \[x\]/u)
    })

    test('should require evidence after a met verdict before checking the box', () => {
      expect(skill)
        .toMatch(/\| `met` \|[^\n]*main session[^\n]*required browser evidence[^\n]*before writing `\[x\]`/u)
    })
  })
})

describe('skills/hora/references/levers.md', () => {
  describe('checkpoint 16 verification', () => {
    const levers = readFileSync(new URL('../../../kit/skills/hora/references/levers.md', import.meta.url), 'utf8')

    test('should keep main-session browser evidence required when the verifier is skipped', () => {
      expect(levers)
        .toMatch(/\| the verifier skipped[^\n]*checkpoint 16 still requires main-session browser evidence/u)
    })
  })
})

describe('skills/hora-build/references/frontend-api-evidence.md', () => {
  describe('launch and browser evidence', () => {
    const referenceUrl = new URL('../../../kit/skills/hora-build/references/frontend-api-evidence.md', import.meta.url)

    test('should refuse a stub-only pass when the overlapping operation returns the actual sentinel', () => {
      expect(existsSync(referenceUrl))
        .toBe(true)
      const reference = readFileSync(referenceUrl, 'utf8')

      expect(reference)
        .toMatch(/same operation[^.]+distinct sentinels/u)
      expect(reference)
        .toMatch(/If the stub-only target returns the actual sentinel[^.]+leave checkpoint 14 `\[ \]`/u)
    })

    test('should hold the actual gate on empty input, a cross-origin request, lost auth on reload, or missing evidence', () => {
      expect(existsSync(referenceUrl))
        .toBe(true)
      const reference = readFileSync(referenceUrl, 'utf8')

      expect(reference)
        .toMatch(/real component[^.]+submitted input/u)
      expect(reference)
        .toMatch(/browser-observed request[^.]+same origin/u)
      expect(reference)
        .toMatch(/reload[^.]+authenticated/u)
      expect(reference)
        .toMatch(/If any required evidence fails or is missing, leave checkpoint 16 `\[ \]`/u)
    })
  })
})
