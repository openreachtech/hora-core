import {
  readFileSync,
} from 'node:fs'

describe('skills/hora-accept/SKILL.md', () => {
  describe('what is in scope', () => {
    const received = readFileSync(new URL('../../../kit/skills/hora-accept/SKILL.md', import.meta.url), 'utf8')

    test('should run the faster mode only where a person asked for it in the run', () => {
      expect(received)
        .toContain('**A sweep runs in the faster mode only where a person asked for it in the run.**')
      expect(received)
        .toContain('Nothing here upgrades a gate run or narrows the sweep on its own judgment.')
      expect(received)
        .not.toContain('nothing downgrades the sweep')
    })

    test('should keep the faster mode to the fix loop, with a full sweep as the last block before the merge', () => {
      expect(received)
        .toContain('It is for the fix loop, and the last block before the merge is a full sweep (`../hora/references/done-criteria.md`, "When a version is done").')
    })

    test('should drive only the failed scenarios, the touched features with their dependents, and the version criteria', () => {
      expect(received)
        .toContain('It narrows what step 4 drives in the browser, and nothing else. Step 4 drives every scenario the previous block failed, every scenario of each feature touched since that block\'s `tips:` and of each feature depending on one, transitively, and the version\'s own criteria.')
    })

    test('should read the touched features off the spec trailers since each row\'s tip', () => {
      expect(received)
        .toContain('A feature is touched where a `spec: <version>#<id>` trailer names it in `git -C <myproject>-<row> log --no-merges <tip>..release/<version>`, `<tip>` being that row\'s entry on the line.')
      expect(received)
        .toContain('A feature that block\'s `scope:` does not name is touched too.')
    })

    test('should take a commit naming no feature as touching every feature', () => {
      expect(received)
        .toContain('**A commit whose trailer names no feature, or that carries none, touches every feature.**')
    })

    test('should run a full sweep where there is nothing to narrow from', () => {
      expect(received)
        .toContain('Where there is nothing to narrow from, the run is a full sweep: no previous block, one that reached no verdict or carries no `tips:` line, or a row that line leaves out.')
    })
  })

  describe('recording the result', () => {
    const received = readFileSync(new URL('../../../kit/skills/hora-accept/SKILL.md', import.meta.url), 'utf8')

    test('should record the mode and every scenario left undriven in a sweep block', () => {
      expect(received)
        .toContain('<!-- mode: full | faster (a _sweep.md block only) -->')
      expect(received)
        .toContain('<!-- undriven: payroll (all 51), sign-in (S4, S5) | none (a _sweep.md block only) -->')
      expect(received)
        .toContain('**A `_sweep.md` block also carries `<!-- mode: full -->` or `<!-- mode: faster -->`, and an `undriven:` line.** That line names, by feature, every scenario in scope the run did not drive, or `none`.')
    })

    test('should name the person who asked for the faster mode', () => {
      expect(received)
        .toContain('<!-- asked for by: <a person\'s name, where they widened this run or asked for the faster mode> -->')
    })

    test('should write a faster-mode block at reach: scoped', () => {
      expect(received)
        .toContain('A faster-mode block writes `reach: scoped`, and its `<n>` counts the features it drove a scenario of.')
    })

    test('should read a block with no mode: line as a full sweep', () => {
      expect(received)
        .toContain('A block with no `mode:` line predates the mode and was a full sweep.')
    })

    test('should report no version pass for a faster-mode pass', () => {
      expect(received)
        .toContain('**A faster-mode pass takes no `🏁`**, since the version still owes a full sweep.')
    })
  })
})

describe('skills/hora/references/done-criteria.md', () => {
  describe('when a version is done', () => {
    const received = readFileSync(new URL('../../../kit/skills/hora/references/done-criteria.md', import.meta.url), 'utf8')

    test('should take only a full sweep as the newest block that clears a version', () => {
      expect(received)
        .toMatch(/3\. the newest block of the whole-version sweep's record, a full sweep and\s+never a faster-mode one, reads `reach: full`,/u)
    })

    test('should count a faster-mode block as a run of the fix loop, never as the version\'s sweep', () => {
      expect(received)
        .toContain('**A faster-mode block counts as a run of the fix loop, and never as the version\'s sweep.** Its failures and its `tips:` scope the next faster run, and point 3 waits for a full sweep after it, whatever its verdict reads (`../../hora-accept/SKILL.md`, "The sweep\'s faster mode").')
    })
  })
})

describe('skills/hora/references/commits.md', () => {
  describe('merge order into main', () => {
    test('should merge no repository while the newest sweep block is a faster-mode one', () => {
      const received = readFileSync(new URL('../../../kit/skills/hora/references/commits.md', import.meta.url), 'utf8')

      expect(received)
        .toContain('**No repository is merged into `main` while the newest `_sweep.md` block is a faster-mode one.**')
    })
  })

  describe('tagging a merged version', () => {
    test('should print no tag command while the newest sweep block is a faster-mode one', () => {
      const received = readFileSync(new URL('../../../kit/skills/hora/references/commits.md', import.meta.url), 'utf8')

      expect(received)
        .toContain('For each version where all four hold, it prints two commands for a person:')
      expect(received)
        .toContain('4. the newest `_sweep.md` block, read as the check above reads it, is no faster-mode block. Where it is one, print no command, and say the version still owes a full sweep')
    })
  })
})

describe('skills/hora/SKILL.md', () => {
  describe('deciding where you are', () => {
    test('should never merge on a faster-mode block', () => {
      const received = readFileSync(new URL('../../../kit/skills/hora/SKILL.md', import.meta.url), 'utf8')

      expect(received)
        .toContain('**A faster-mode block never reaches step 7.** It writes `reach: scoped`, so step 6 runs the next sweep, full unless a person asks for the faster mode again (`../hora-accept/SKILL.md`, "The sweep\'s faster mode").')
    })
  })
})

describe('skills/hora/references/levers.md', () => {
  describe('in the invocation, and that run\'s record', () => {
    test('should list the faster mode as a lever a person sets in the run', () => {
      const received = readFileSync(new URL('../../../kit/skills/hora/references/levers.md', import.meta.url), 'utf8')

      expect(received)
        .toContain('| a person widening a run, or asking for a sweep\'s faster mode | `../../hora-accept/SKILL.md`, "What is in scope" |')
      expect(received)
        .not.toContain('and nothing narrowing it')
    })
  })
})
