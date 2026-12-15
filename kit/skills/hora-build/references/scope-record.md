# The scope a feature file records

**Step 3 of `../SKILL.md` writes `scope:` once per feature file, below the header `/hora-plan` writes, at the first checkpoint that records a match.** It names the origins of this feature's rows, then `name@version` of every entry in `packages`.

```markdown
<!-- scope: <the origins of this feature's rows> + <name@version of every entry in packages> -->
```

**A checkpoint line carries `scope:` only for what differs from the file's**: its own origins where they are fewer, and a `name@version` that moved since the file's line was written. A line with no `scope:` stands on the file's.

**The file's line is never rewritten.** A line's scope is the file's, with the line's own entries in place of the ones they name, so a version that moved shows on every line that ran after it.
