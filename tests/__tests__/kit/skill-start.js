import {
  readFileSync,
} from 'node:fs'

describe('skills/hora/SKILL.md', () => {
  describe('starting the skill that comes next', () => {
    const keptByCompaction = readFileSync(new URL('../../../kit/skills/hora/SKILL.md', import.meta.url), 'utf8')
      .slice(0, 20000)

    test('should start each of the five with the Skill tool, in the part a compaction keeps', () => {
      expect(keptByCompaction)
        .toContain('Five skills do the work. **Start each with the Skill tool, never by reading its `SKILL.md`**')
    })
  })
})
