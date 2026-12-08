import {
  readFileSync,
} from 'node:fs'

describe('skills/hora/SKILL.md', () => {
  describe('deciding where you are', () => {
    const received = readFileSync(new URL('../../../kit/skills/hora/SKILL.md', import.meta.url), 'utf8')

    test('should hold the next sweep while a question the newest sweep block names is open', () => {
      expect(received)
        .toMatch(/→ \/hora-accept, whole-version,\s+unless a question that block's\s+questions: line names is still\s+open → stop, and name each/u)
    })

    test('should hold on blocking: no questions too, while retakes go on', () => {
      expect(received)
        .toContain('**Step 6 holds the next sweep on every question the previous one raised, `blocking: no` included, and holds nothing else.**')
      expect(received)
        .toContain('Step 5 runs first, so retakes go on while the questions wait.')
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
