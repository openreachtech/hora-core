# A checkpoint line's run record

**Step 9 of `../SKILL.md` adds to it, and a stop short of it does too.**

It is the second comment, at the end of the line. The first comment stays exactly as it is: `/hora-plan` reads `<!-- n/a: … -->` by its text.

```markdown
- [x] 6. Actual API  <!-- skills: …; digests: …; scope: … --> <!-- cleared: 1; reopened-by: 9; agents: 4; agent-time: 840s; verify-time: 240s; wall-time: 1310s -->
```

| Field | Meaning |
|---|---|
| `cleared:` | how many times this line went back to `[ ]`. Omitted while it is 0 |
| `reopened-by:` | who cleared it, in order |
| `agents:` | how many hora-implementer and hora-verifier agents this line started, over every run |
| `agent-time:` | seconds of wall clock from starting them to the last one returning, over every run |
| `verify-time:` | the hora-verifier share of `agent-time:` |
| `wall-time:` | seconds of wall clock from entering the checkpoint to writing its box, or to stopping short, over every run. On 1, 2, 9 and 11 it is mostly a person answering |
| `agent-tokens:`, `verify-tokens:` | the same split, only where the Agent tool reports tokens |
| `at:` | each implementation repository's short `HEAD` when step 9 judged, as `backend=3f2a1c9`, with `+` where the working tree held uncommitted changes. The newest run only, never summed |

A checkpoint settled in conversation carries only `cleared:`, `reopened-by:` and `wall-time:`. **`at:` tells a reader which verdict is stale**: a judged file that changed since it no longer stands behind the box. The record survives whoever rewrites the line, and a clear adds to it (`../../hora/references/structure.md`, "What lives in `.hora/`").
