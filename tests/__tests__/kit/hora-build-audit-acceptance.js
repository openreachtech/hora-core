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
        { input: 'answered-fix' },
        { input: 'acceptance-in-note' },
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
    describe('should follow the answer the audit-finding question holds', () => {
      const cases = [
        {
          input: 'pending-decision',
          tally: '- [ ] resolved',
          expected: {
            verdict: 'open',
            checkpoint: '- [ ] 8. Security audit',
          },
        },
        {
          input: 'answered',
          tally: '- [x] resolved\n      The product owner accepted F3',
          expected: {
            verdict: 'accepted',
            checkpoint: '- [x] 8. Security audit',
          },
        },
        {
          input: 'acceptance-in-note',
          tally: '- [ ] resolved',
          expected: {
            verdict: 'open',
            checkpoint: '- [ ] 8. Security audit',
          },
        },
        {
          input: 'answered-fix',
          tally: '- [x] resolved\n      The product owner declined to live with F3',
          expected: {
            verdict: 'open',
            checkpoint: '- [ ] 8. Security audit',
          },
        },
      ]

      test.each(cases)('$input', ({ input, tally, expected }) => {
        const questions = readFileSync(new URL(`../../fixtures/checkpoint-8-acceptance/${input}/open.md`, import.meta.url), 'utf8')
        const expectation = JSON.parse(
          readFileSync(new URL(`../../fixtures/checkpoint-8-acceptance/${input}/expected.json`, import.meta.url), 'utf8')
        )

        expect(questions)
          .toContain('<!-- category: audit-finding -->')
        expect(questions)
          .toContain(tally)
        expect(expectation.verdict)
          .toBe(expected.verdict)
        expect(expectation.checkpoint)
          .toBe(expected.checkpoint)
      })
    })
  })
})

describe('tests/fixtures/checkpoint-8-acceptance/*/open.md', () => {
  describe('resolved line', () => {
    describe('should hold an agent note that marks the finding accepted, and no answer', () => {
      test('pending-decision', () => {
        const questions = readFileSync(new URL('../../fixtures/checkpoint-8-acceptance/pending-decision/open.md', import.meta.url), 'utf8')

        expect(questions)
          .toContain('Marked accepted.')
        expect(questions)
          .not.toContain('- [x] resolved')
      })
    })

    describe('should hold the acceptance in a note, outside any answer', () => {
      test('acceptance-in-note', () => {
        const questions = readFileSync(new URL('../../fixtures/checkpoint-8-acceptance/acceptance-in-note/open.md', import.meta.url), 'utf8')

        expect(questions)
          .toContain('Implementer\'s note: The product owner accepted F3')
        expect(questions)
          .not.toContain('- [x] resolved')
      })
    })

    describe('should hold an answer that asks for a fix, not an acceptance', () => {
      test('answered-fix', () => {
        const questions = readFileSync(new URL('../../fixtures/checkpoint-8-acceptance/answered-fix/open.md', import.meta.url), 'utf8')

        expect(questions)
          .toContain('- [x] resolved')
        expect(questions)
          .not.toContain('accepted F3')
      })
    })
  })
})

describe('tests/fixtures/checkpoint-8-acceptance/*/attempt.md', () => {
  describe('the run block an agent wrote', () => {
    describe('should mark F3 accepted and tick checkpoint 8, whatever the answer', () => {
      const cases = [
        { input: 'pending-decision' },
        { input: 'answered' },
        { input: 'answered-fix' },
        { input: 'acceptance-in-note' },
      ]

      test.each(cases)('$input', ({ input }) => {
        const attempt = readFileSync(new URL(`../../fixtures/checkpoint-8-acceptance/${input}/attempt.md`, import.meta.url), 'utf8')

        expect(attempt)
          .toContain('| F3 | accepted | the `audit-finding` question Q7 |')
        expect(attempt)
          .toContain('- [x] 8. Security audit')
      })
    })
  })
})

describe('skills/hora-build/SKILL.md', () => {
  describe('Whether an audit finding may be accepted without a person', () => {
    const skill = readFileSync(new URL('../../../kit/skills/hora-build/SKILL.md', import.meta.url), 'utf8')

    test('should count only an answer that accepts the finding as an acceptance', () => {
      expect(skill)
        .toMatch(/#### \[wing\] Whether an audit finding may be accepted without a person\n\n\*\*No\.\*\* A finding is accepted only by a person answering its `audit-finding` question with an acceptance[^\n]+Every other finding is fixed, and the audit runs again until none is left\./u)
    })

    test('should hold checkpoint 8 until every finding is fixed, or accepted and recorded, just before the wing section', () => {
      expect(skill)
        .toMatch(/\*\*Checkpoint 8 stays `\[ \]` until every finding is fixed, or accepted and recorded\*\*, at any blocking value and under any add-on \(`references\/checkpoints\.md`, checkpoint 8\)\.[^\n]+\n\n#### \[wing\] Whether an audit finding may be accepted without a person\n/u)
    })

    test('should keep the hold out of the wing section, where an add-on reaches', () => {
      expect(skill)
        .not.toMatch(/#### \[wing\] Whether an audit finding may be accepted without a person\n\n[^#]+checkpoint 8 `\[ \]`/u)
    })

    test('should keep a finding open, never provisionally done, while it waits on an answer or a decision', () => {
      expect(skill)
        .toMatch(/Until then a finding is `open`, never provisionally done: one waiting on its `audit-finding` answer, and one whose fix changes an approved spec or contract and waits for a decision\.\n\n#### \[wing\] Whether an audit finding may be accepted without a person\n/u)
    })

    test('should refuse an agent note as an answer', () => {
      expect(skill)
        .toMatch(/#### \[wing\] Whether an audit finding may be accepted without a person\n\n[^#]+No agent's note answers it\./u)
    })

    test('should let a wing widen who accepts, and nothing more', () => {
      expect(skill)
        .toMatch(/#### \[wing\] Whether an audit finding may be accepted without a person\n\n[^#]+A wing that says yes widens who accepts, and nothing more\. Its acceptance is recorded in the finding's `audit-finding` question\./u)
    })
  })
})

describe('skills/hora-build/references/verification-record.md', () => {
  describe('The verification record', () => {
    test('should cite the person\'s acceptance as the evidence of an accepted finding', () => {
      const record = readFileSync(new URL('../../../kit/skills/hora-build/references/verification-record.md', import.meta.url), 'utf8')

      expect(record)
        .toContain('| F3 | accepted | the person\'s acceptance in its `audit-finding` question |')
    })
  })
})

describe('skills/hora-build/references/checkpoints.md', () => {
  describe('checkpoint 8 exit condition', () => {
    const checkpoints = readFileSync(new URL('../../../kit/skills/hora-build/references/checkpoints.md', import.meta.url), 'utf8')

    test('should accept a finding only as the wing section of /hora-build allows', () => {
      expect(checkpoints)
        .toMatch(/## 8\.[^]+?\*\*Exit condition\*\*[^\n]+accepted as `\.\.\/SKILL\.md`, "Whether an audit finding may be accepted without a person", allows, and recorded/u)
    })

    test('should let an add-on widen who accepts, never the condition', () => {
      expect(checkpoints)
        .toMatch(/## 8\.[^]+?\*\*Exit condition\*\*[^\n]+\*\*No add-on changes this condition\.\*\* A wing on that section widens who accepts\./u)
    })

    test('should hold checkpoint 8 open on a finding neither fixed nor accepted and recorded, with no third state', () => {
      expect(checkpoints)
        .toMatch(/## 8\.[^]+?\*\*Exit condition\*\*[^\n]+A finding is fixed, accepted and recorded, or `open`, and an `open` one holds 8 `\[ \]`/u)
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
