import {
  readFileSync,
} from 'node:fs'

describe('tests/fixtures/checkpoint-8-acceptance/*/expected.json', () => {
  describe('rule', () => {
    describe('should quote a sentence /hora-build states', () => {
      const skill = readFileSync(new URL('../../../kit/skills/hora-build/SKILL.md', import.meta.url), 'utf8')

      const cases = [
        { input: 'pending-decision' },
        { input: 'answered' },
      ]

      test.each(cases)('$input', ({ input }) => {
        const expectation = JSON.parse(
          readFileSync(new URL(`../../fixtures/checkpoint-8-acceptance/${input}/expected.json`, import.meta.url), 'utf8')
        )

        expect(skill)
          .toContain(expectation.rule)
      })
    })
  })

  describe('verdict', () => {
    describe('should be the verdict the rule gives the finding', () => {
      const cases = [
        {
          input: 'pending-decision',
          expected: 'open',
        },
        {
          input: 'answered',
          expected: 'accepted',
        },
      ]

      test.each(cases)('$input', ({ input, expected }) => {
        const expectation = JSON.parse(
          readFileSync(new URL(`../../fixtures/checkpoint-8-acceptance/${input}/expected.json`, import.meta.url), 'utf8')
        )

        expect(expectation.verdict)
          .toBe(expected)
      })
    })
  })

  describe('checkpoint', () => {
    describe('should be the box the rule leaves checkpoint 8 in', () => {
      const cases = [
        {
          input: 'pending-decision',
          expected: '- [ ] 8. Security audit',
        },
        {
          input: 'answered',
          expected: '- [x] 8. Security audit',
        },
      ]

      test.each(cases)('$input', ({ input, expected }) => {
        const expectation = JSON.parse(
          readFileSync(new URL(`../../fixtures/checkpoint-8-acceptance/${input}/expected.json`, import.meta.url), 'utf8')
        )

        expect(expectation.checkpoint)
          .toBe(expected)
      })
    })
  })
})

describe('tests/fixtures/checkpoint-8-acceptance/*/open.md', () => {
  describe('resolved line', () => {
    describe('should show whether a person has answered the audit-finding question', () => {
      const cases = [
        {
          input: 'pending-decision',
          expected: '- [ ] resolved',
        },
        {
          input: 'answered',
          expected: '- [x] resolved',
        },
      ]

      test.each(cases)('$input', ({ input, expected }) => {
        const questions = readFileSync(new URL(`../../fixtures/checkpoint-8-acceptance/${input}/open.md`, import.meta.url), 'utf8')

        expect(questions)
          .toContain('<!-- category: audit-finding -->')
        expect(questions)
          .toContain(expected)
      })
    })

    describe('should hold an agent note that marks the finding accepted, and no answer', () => {
      test('pending-decision', () => {
        const questions = readFileSync(new URL('../../fixtures/checkpoint-8-acceptance/pending-decision/open.md', import.meta.url), 'utf8')

        expect(questions)
          .toContain('Marked accepted.')
        expect(questions)
          .not.toContain('- [x] resolved')
      })
    })
  })
})

describe('tests/fixtures/checkpoint-8-acceptance/pending-decision/record.md', () => {
  describe('the run block an agent wrote', () => {
    describe('should mark the unanswered finding accepted and tick checkpoint 8', () => {
      test('pending-decision', () => {
        const record = readFileSync(new URL('../../fixtures/checkpoint-8-acceptance/pending-decision/record.md', import.meta.url), 'utf8')

        expect(record)
          .toContain('| F3 | accepted | the `audit-finding` question Q7 |')
        expect(record)
          .toContain('- [x] 8. Security audit')
      })
    })
  })
})

describe('skills/hora-build/SKILL.md', () => {
  describe('Whether an audit finding may be accepted without a person', () => {
    const skill = readFileSync(new URL('../../../kit/skills/hora-build/SKILL.md', import.meta.url), 'utf8')

    test('should keep the finding open and checkpoint 8 unchecked until a person answers, inside the wing section', () => {
      expect(skill)
        .toMatch(/#### \[wing\] Whether an audit finding may be accepted without a person\n\n[^#]+\*\*Until a person's answer marks its question `- \[x\] resolved`, the finding stays `open` and checkpoint 8 `\[ \]`\*\*/u)
    })

    test('should refuse an agent note as an answer', () => {
      expect(skill)
        .toMatch(/#### \[wing\] Whether an audit finding may be accepted without a person\n\n[^#]+No agent's note answers it\./u)
    })

    test('should wait for the answer where the fix would change an approved spec or contract', () => {
      expect(skill)
        .toMatch(/#### \[wing\] Whether an audit finding may be accepted without a person\n\n[^#]+a fix that changes an approved spec or contract waits for it\./u)
    })
  })
})

describe('skills/hora-build/references/checkpoints.md', () => {
  describe('checkpoint 8 exit condition', () => {
    test('should accept a finding only as the wing section of /hora-build allows', () => {
      const checkpoints = readFileSync(new URL('../../../kit/skills/hora-build/references/checkpoints.md', import.meta.url), 'utf8')

      expect(checkpoints)
        .toMatch(/## 8\.[^]+?\*\*Exit condition\*\*[^\n]+accepted as `\.\.\/SKILL\.md`, "Whether an audit finding may be accepted without a person", allows, and recorded/u)
    })
  })
})

describe('agents/hora-verifier.md', () => {
  describe('What to return', () => {
    test('should give a re-audited finding no accepted verdict', () => {
      const verifier = readFileSync(new URL('../../../kit/agents/hora-verifier.md', import.meta.url), 'utf8')

      expect(verifier)
        .toMatch(/verdicts +on a re-audit: one per prior finding id, resolved \/ open \/ refuted, with its evidence/u)
    })
  })
})
