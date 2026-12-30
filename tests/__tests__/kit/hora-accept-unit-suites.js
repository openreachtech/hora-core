import {
  existsSync,
  readFileSync,
} from 'node:fs'

describe('skills/hora-accept/SKILL.md', () => {
  const skillUrl = new URL('../../../kit/skills/hora-accept/SKILL.md', import.meta.url)
  const [unitSuitesStep] = readFileSync(skillUrl, 'utf8')
    .match(/^2\. Unit suites, per repository[^]+?(?=^3\. )/mu)

  describe('step 2, the unit suites', () => {
    test('should start each suite through the heavy-command runner, whatever started the run', () => {
      expect(unitSuitesStep)
        .toMatch(/through the heavy-command runner, whatever started this run\s+\(\.\.\/hora-fast\/references\/heavy-commands\.md\)/u)
    })

    test('should name a file that exists', () => {
      const [, relativePath] = unitSuitesStep.match(/\((\.\.\/[^)]+heavy-commands\.md)\)/u)

      expect(existsSync(new URL(relativePath, skillUrl)))
        .toBe(true)
    })

    test('should put a refused command through the runner in parts', () => {
      expect(unitSuitesStep)
        .toMatch(/Where the runner refuses\s+the command, put it through in parts, as that page says/u)
    })

    test('should run the suite alone and record why, only where the runner refuses the parts too and /hora-fast did not start the run', () => {
      expect(unitSuitesStep)
        .toMatch(/Where it\s+refuses the parts too and \/hora-fast did not start this run, run\s+the suite alone and record why/u)
    })
  })
})

describe('skills/hora-fast/references/heavy-commands.md', () => {
  const heavyCommands = readFileSync(new URL('../../../kit/skills/hora-fast/references/heavy-commands.md', import.meta.url), 'utf8')

  test('should cover the unit suites of /hora-accept outside /hora-fast', () => {
    expect(heavyCommands)
      .toContain('**Outside `/hora-fast`, only the unit suites of `/hora-accept` go through it**')
  })

  test('should say how a refused test command goes through in parts', () => {
    expect(heavyCommands)
      .toContain('**A refused test command goes through in parts**: read what it runs, and keep its order, its environment and its stop at the first failure.')
  })

  test('should drop the worker flags jest refuses beside those the script adds', () => {
    expect(heavyCommands)
      .toContain('then each jest as `npx jest` with the arguments it had, less its worker flags.')
  })

  test('should leave the worker count of a run that needs its order alone', () => {
    expect(heavyCommands)
      .toContain('One it runs in band or with one worker may need that order, so start that one unchanged as `-- sh -c \'<that command>\'`, which only queues it')
  })

  test('should tell a refusal from a suite that exits 78 itself', () => {
    expect(heavyCommands)
      .toContain('**A refusal is exit 78 with a `lacked-environment:` line in the output.**')
  })

  test('should ask for a missing figure under /hora-fast alone', () => {
    expect(heavyCommands)
      .toContain('(under `/hora-fast`, ask when it is `null`)')
  })
})
