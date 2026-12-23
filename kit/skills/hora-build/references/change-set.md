# The change set a verifier is handed

**What "The change set of a checkpoint" of `../SKILL.md` derives, and how.**

**Run these from inside this checkpoint's repository:**

```
base=$(git merge-base release/<version> HEAD)
git diff --name-only "$base"                                        # tracked, since the branch point
git ls-files --others --exclude-standard                            # untracked
git log --name-only --format= --grep="^spec: <version>#<id>$" HEAD  # landed, on a retake
```

plus the operations and endpoints this feature declares in `.hora/contracts/<version>/`. The third line is empty until the gate lands, so mid-gate the set is the working tree. It assumes each commit keeps its `spec:` trailer in the history; where the equipped git conventions squash, it comes back empty or wider, and either is absorbed below.

At step 9 the verifier reads `git diff "$base" -- <file>` for a marked tracked file before the file itself.

**Mark the set from the reports this session holds, and hand the marks over with it.**

| Mark | Files |
|---|---|
| `this-checkpoint` | in the `touchedFiles` of any implementer this checkpoint started — the fix loop's and earlier runs' in this gate included |
| `unreported` | in the first two lines, in no report of this gate, and not written by this session |

The rest carry no mark. A marked file is what the verifier judges; the rest is the map, and the verifier reads of it what the exit condition and the contract reach. An `unreported` file is neither a question nor a failure: nobody vouched for it, so the verifier reads it. A run entered from a fresh `/hora` invocation holds no earlier reports, so it marks `this-checkpoint` only.

What the exit condition requires and the set does not show, the verifier reads outside it.
