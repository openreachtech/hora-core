# The verification record

**The block a checkpoint 8 run appends** (`../SKILL.md`, "The verification record")**:**

```markdown
## Run 2, checkpoint 8, re-audit
<!-- at: backend=3f2a1c9 -->
| Finding | Verdict | Evidence |
|---|---|---|
| F1 | resolved | `closeMonth` checks the role before the write |
| F2 | carried | its files unchanged since Run 1 |
| F3 | accepted | the person's acceptance in its `audit-finding` question |
```

**`carried` is this skill's, never the verifier's.** A finding judged in an earlier run whose files `git diff --quiet <that run's at:> -- <files>` finds unchanged is carried and not handed again. After a clear of checkpoint 8, the next run hands every finding.
