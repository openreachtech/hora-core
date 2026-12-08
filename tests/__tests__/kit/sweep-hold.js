import {
  readFileSync,
} from 'node:fs'

describe('skills/hora/SKILL.md', () => {
  describe('deciding where you are', () => {
    const received = readFileSync(new URL('../../../kit/skills/hora/SKILL.md', import.meta.url), 'utf8')

    test('should hold the next sweep while a question any sweep block names is open', () => {
      expect(received)
        .toMatch(/→ \/hora-accept, whole-version,\s+unless a question any _sweep\.md\s+block's questions: line names\s+is still open → stop, and name\s+each/u)
    })

    test('should hold on blocking: no questions too, while retakes go on', () => {
      expect(received)
        .toContain('**Step 6 holds the next sweep on every question an earlier sweep raised, `blocking: no` included, and holds nothing else.**')
      expect(received)
        .toContain('Retakes at step 5 go on while a `blocking: no` waits; a `blocking: yes` still stops the run at step 4.')
    })

    test('should read every sweep block, so a later questions: none does not release an older question', () => {
      expect(received)
        .toContain('**It reads every block, not the newest**, so a later sweep writing `questions: none` does not release an older question.')
    })

    test('should trace a block that predates the questions: line to its own findings, and ask once when it cannot', () => {
      expect(received)
        .toContain('A block with no `questions:` line predates the line, so it holds on the questions its findings name. Where an open question cannot be traced to a sweep or away from one, ask once which of them that sweep raised, and record the answer in `open.md` as any resolved finding is.')
      expect(received)
        .not.toContain('holds on every open question in `open.md`')
    })
  })
})

describe('skills/hora-accept/SKILL.md', () => {
  describe('recording the result', () => {
    const received = readFileSync(new URL('../../../kit/skills/hora-accept/SKILL.md', import.meta.url), 'utf8')

    test('should record every question a sweep raised in a questions: line', () => {
      expect(received)
        .toContain('<!-- questions: Q12, Q13 | none (a _sweep.md block only) -->')
      expect(received)
        .toMatch(/0\. At the sweep only: a question \/hora's step 6 holds the sweep on is\s+still open -> stop before anything runs, and name each\s+\(\.\.\/hora\/SKILL\.md, "Deciding where you are", step 6\)\. A direct\s+invocation is held by that same rule/u)
      expect(received)
        .toContain('**A `_sweep.md` block also carries `<!-- questions: Q12, Q13 -->`, naming every question this run raised in `.hora/questions/<version>/open.md`, at any blocking value, or `none`.**')
    })
  })
})

describe('skills/hora/references/structure.md', () => {
  describe('the closing report', () => {
    test('should put a question that holds the sweep under Needs you', () => {
      const received = readFileSync(new URL('../../../kit/skills/hora/references/structure.md', import.meta.url), 'utf8')

      expect(received)
        .toMatch(/Needs you {8}every blocking: yes question, every question \/hora's step 6\s+holds the next sweep on/u)
    })
  })
})

describe('skills/hora/references/levers.md', () => {
  describe('blocking: no', () => {
    test('should say a question a sweep raised holds the next sweep', () => {
      const received = readFileSync(new URL('../../../kit/skills/hora/references/levers.md', import.meta.url), 'utf8')

      expect(received)
        .toContain('| `blocking: no` — the run continues with the question open, except that a question a sweep raised holds the next sweep |')
    })
  })
})
