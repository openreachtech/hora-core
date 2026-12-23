---
name: hora-build
description: Build one feature by taking it through the eighteen checkpoints — spec, backend, frontend, acceptance — in order, one gate at a time. Runs at the root of the hora repository, one feature per invocation. Invoked by /hora, or directly as /hora-build.
---

# hora-build

**Take one feature through the eighteen checkpoints, in order.**

Read `../hora/references/structure.md` (the layout, the invariants, where and how a command runs) and `references/checkpoints.md` (the checkpoint list itself) before starting. **This skill is read-only on `specs/`; checkpoint 1 is where a problem found there is routed to the two skills that may write it** (`references/checkpoints.md`, checkpoint 1).

## One feature at a time, never two

**Nothing here ever runs alongside another feature's checkpoints.** One feature goes from checkpoint 1 to checkpoint 18, and only then does the next one start.

## Where to start

**Before reading any `.hora/tree/<repository>.md`, check whether it is missing or stale (`../hora-setup/SKILL.md`, "When a tree record is stale") and run `/hora-setup` to upgrade it first.** Direct `/hora-build` runs never stop to ask over an older tree format.

**If a backend row is declared and an equipped skill covers exclusive row-id allocation, clear its lock unconditionally before any checkpoint** (a standing lock is leftover).

**Then allocate this feature's id prefix once through that skill, with the feature's `id` as the requester, before its first implementing checkpoint and pass it to every backend agent**.

```
1. Read .hora/tasks/<version>/_plan.md
2. Take the first feature "Whether a feature is ready to build", later
   in this file, says yes to
3. Open .hora/tasks/<version>/<feature-id>.md
4. Take the first checkpoint that is [ ]
5. Run it. Then the next one. Stop when the file has no [ ] left
```

Report the decision in one line before starting work, **with the row named inside a frontend gate**: "building #attendance, from checkpoint 11 (frontend-admin) of 18".

**In a file that carries several frontend gates, step 4 takes the first `[ ]` in file order**, so the rows run in `target` order and 18 runs once, after the last (`references/checkpoints.md`, "A feature that names several frontend rows carries one frontend gate per row").

**A feature the kit did not build is decided by what its section declares** (`references/adopted-features.md`):

- **Only checkpoint 18 is open**: it writes no code and cuts no branch. Go straight to `/hora-accept`
- **Checkpoint 18 is covered by the sweep entry**: step 2 skips it
- **It is listed under `## Not accepted`**: never enter it. It is not unfinished, and a `depends` naming it is satisfied by the running code

**If no feature is ready and some are unfinished, and no open question holds any of them back, that is a dependency cycle or a reference to an `id` that does not exist.** Raise it as a `contradiction` question (`blocking: yes`) and stop.

### [wing] Whether a feature is ready to build

**Yes, where its entry in `_plan.md` is `[ ]` and every one of its `depends` is satisfied**: `[x]` in this version, finished in an earlier one (look back through past versions in `.hora/tasks/` for a revived feature's dependencies), or listed. `/hora` takes its next feature from this section through step 2 above. `/hora-fast` takes one from here too, and opens a gate earlier where the section below says yes.

### [wing] Whether a gate may open while a dependency is unfinished

**Yes, where every unfinished dependency has reached what this step waits on**, by the table in `references/unfinished-dependency.md`. Only `/hora-fast` reads this section. **A dependency's later gate that changes code a dependent built on reopens the dependent**, with `reopened-by: dependency`.

---

## Running one checkpoint

```
0. Look back for the line of the last checkpoint marked [x]. Where it is not
   on screen, write it now, before anything else (step 10)
1. Read the checkpoint's entry in references/checkpoints.md — its exit
   condition, the work it delegates, and when it does not apply
2. Decide whether it applies. If it does not, write the reason and mark it
   [x] with the n/a comment. Move on
3. Match that work against the equipped skills, take a digest of each, and
   record both (below). This is the main session's step, never an agent's
4. Cut this repository's feature/<feature-id> branch, if this is the first
   checkpoint in this gate (see ../hora/references/commits.md)
5. Run it:
     an interactive checkpoint (1, 2, 9, 11, 17, 18)
       -> the main session runs it. Never an agent
     an implementing checkpoint (3-7, 10, 12-16)
       -> hora-implementer, one agent per unit of this checkpoint's work,
          started together (below), each given that checkpoint's exit
          condition, the skill names and digest paths from step 3, and this
          feature's row-id prefix. One agent takes several consecutive
          checkpoints only where "Whether consecutive checkpoints
          may go to one implementer" says yes
     an auditing checkpoint (8)
       -> hora-verifier, read-only, given the skill names to invoke in full
          AND the change set to audit ("The change set of a checkpoint",
          below). The audit skills run over that set, never the whole
          repository
     while an agent runs, the next checkpoint is not entered, not even to
     prepare it (references/checkpoints.md, "The order is a rule")
6. Gather the units: regenerate every aggregation file their registrations
   name, then handle whatever else they reported that is not code (below) —
   a dependency, a conflict-proof change, a new identifier, a contract one
   wanted to change
7. Lint, as "How to lint a checkpoint's files", below, says
     still fails -> fix it, retry (up to five attempts; see "A lint rule contradiction")
8. Test at 6, 16 and 18, and wherever a shared module changed, as
   "How to test a checkpoint's files", below, says
     fails, from something code could fix -> fix it, retry
     fails, from something no code change could fix (the middleware is not
       running, a network call reached nothing, the database was altered
       outside this run) -> stop retrying immediately, without spending the
       retry limit. Report it as a `lacked-environment` question and stop the
       feature there
     dies, leaving no result at all (the process was killed, the machine ran
       out of memory) -> not a code failure either. Report it as a
       `lacked-environment` question that names the configuration the run
       died under (below), and stop the feature there
9. Verify the exit condition actually holds — with hora-verifier for anything
   a reading of the code can settle, handed the marked change set (below);
   in conversation for the four use-case gates. At 6 and 16 use the suite
   procedure below. Check the local target at 14 and browser evidence at
   15 and 16 (references/checkpoints.md). Record the outcome on the line
     sent back -> write the send-back line, then re-enter where the verdict
       says:
         ⏳️ [<n>] <feature> checkpoint <k> sent back to checkpoint <j> | <the findings, or the shortfall> | -> <what comes next>
10. Write [x] into the feature file, and in the same reply the pass line:
         ✅️ checkpoint <k> passed | <the one fact it established> | -> <what comes next>
         🎯 <feature> accepted | checkpoint 18 passed: <the fact> | -> <the next feature>   (at 18)
    Commit at the gate boundary, not here
11. Move to the next checkpoint
```

**The line is written where the box is, so neither goes without the other.** What `n` counts, and what may be said between two lines, is `/hora-progress`.

**Write the box on pass, and commit once per gate** (`../hora/references/commits.md`, "Committing `.hora/`").

### [wing] How to lint a checkpoint's files

**In its directory, run `## How to check`'s `fix one file` (if listed) then `lint one file` on touched files (fall back to `lint` only when the tool has no per-file form; only touched-file errors count).** Else check `resolved.json`'s origin page, or stop and ask.

### [wing] How to test a checkpoint's files

**In its directory, run `## How to check`'s `test one file` as `references/checkpoint-tests.md` says, output to a file** (below). Else check `resolved.json`'s origin page, or stop and ask.

### Step 3 — matching a checkpoint to the skills that cover it

**`references/checkpoints.md` names no package skill, and it never may** (`../hora/references/structure.md`, "No hora file ever names one of those skills"). So the match is made here, once per checkpoint, against what the checkpoint's list holds:

```
1. Take the work the checkpoint's "Delegate to" row states
2. Take this checkpoint's skill list from .hora/stack/resolved.json
   (../hora/references/structure.md, "How the match is made")
3. Read the descriptions of those skills under .claude/skills/, and pick
   every one that covers that work
4. Take a digest of each one (below)
5. Write the names, the package and version those digests were derived
   from, and the scope into the feature file against this checkpoint
6. Hand the names and the digest paths to the agent, in its assignment
```

```markdown
- [x] 15. UI  <!-- skills: <every name you matched, comma-separated>; digests: <the package and version each came from>; scope: <what differs from the file, references/scope-record.md> -->
```

**Where a checkpoint's row says "every skill covering X" (12 and 15), read the descriptions exhaustively.**

**Record it even when nothing matched**, and report the gap by name in the closing report too.

### A checkpoint line's run record

**A checkpoint line carries a second comment, holding what running it cost. Add this run to it whether the checkpoint passed or not** — the moment step 9 has judged, or the moment the feature stops short of it. The fields are `references/run-record.md`.

### Step 3 — the digest each matched skill is read through

**A matched skill reaches its agent through a digest.** The steps and the rules are `references/digests.md`.

### Step 5 — splitting a checkpoint into units

**Five checkpoints divide into units whose files are exclusive, and each unit gets its own implementer, all started together in one message.** A checkpoint holding one unit runs as a single agent.

| Checkpoint | One unit is |
|---|---|
| 3 | one table, and one operation's API surface |
| 5 | one module |
| 6 | one operation |
| 12 | one component |
| 15 | one screen |

- **A file two units would both write belongs to one of them**, or the checkpoint runs whole
- **Aggregation files, the row-id prefix, lint and the tests stay with the main session**
- **Each unit is handed the slice of step 3's match its own work needs.** Record the full set, and which unit received which part
- **The exit condition stays whole.** Step 9 verifies it once, across everything the units produced

**At step 6 the main session confirms what no single unit can see** (`references/units.md`).

#### [wing] Whether consecutive checkpoints may go to one implementer

**No.** Each implementing checkpoint gets its own implementer runs, and step 9 verifies each one on its own evidence.

### Step 8 — output that survives the run, and the run that dies

**Capture test output in a file, and read the file.**

**A run that dies without a result is an environment failure.** Its `lacked-environment` question names how many workers ran, their memory ceiling, and what else was resident (`references/dead-run.md`).

### The change set of a checkpoint

**What hora-verifier is handed at checkpoint 8, and at step 9 wherever it runs, is derived from the repository, never from what an implementer reported.** The commands and the marks are `references/change-set.md`. Hand over the merge base with the set. **The set is a starting point, never a ceiling.**

### Step 9 — when the suite is the verification (checkpoints 6 and 16)

**At 6 and 16, the main session checks test coverage after step 8.**

```
1. Read all units' testsWritten together. For each acceptance criterion this
   checkpoint covers, name a test file that ran in step 8 and the test that
   would fail if the behavior broke (`../../agents/hora-verifier.md`, "A test
   exists" is not enough to pass). Send any shortfall back to an implementer
   with the uncovered criterion named.
2. Did step 8's fix loop touch any test file?
     no  -> continue with the remaining exit checks below. The implementer
            never runs the tests, so the suite was never loosened to pass
     yes -> spawn hora-verifier after all, scoped to exactly the test files
            the fix loop touched, judging missingTests / weakenedTests only
```

Loosened, skipped or deleted tests fail the checkpoint. The main session checks the stub's class name and interface at 6 and that it stays intact at 16. At 16, the main session must also verify the actual-target browser evidence before writing [x].

### Which checkpoints the main session must run itself

**1, 2, 9 and 11 talk to a person, and 17 and 18 drive the whole system.** No agent runs any of them (invariant 2).

### What an implementer agent may not do

`hora-implementer` writes code and tests for **the one checkpoint, or the one unit of it, that it was handed**. It never touches git, `.hora/` or `specs/`, never installs a dependency, and never edits a file outside its own scope. It reports, and this skill acts:

| It reports | This skill does |
|---|---|
| `dependencies` | installs it on an `install/` branch, merges, rebases the feature branch, continues |
| `conflictProof` | the same on an `update/` branch |
| `newIdentifiers` | appends them to `.hora/glossary.md`, with any workaround name and why |
| `contractDrift` | raises a `contradiction` question (`blocking: yes`). **Never edits the contract** |
| `registrations` | regenerates that aggregation file from its folder, and records where insertion was the only option |
| `reinvention` | raises a `reinvention` question (`blocking: no`) |
| `upstreamDefect` | raises an `upstream-defect` question (`blocking: no`), naming what would let the workaround be removed. One that reaches a file this feature does not own goes on an `update/` branch (`references/reports.md`) |
| `specIssues` | takes it to checkpoint 1's procedure, or raises a question |
| `missingSkill` | records the gap in the feature file and the closing report, continues without it. **Never substitutes a different skill** |

**A separate agent applies a dependency or a conflict-proof change on its own branch, and the checkpoint pauses where it is** until that branch has merged into `release/<version>` and the feature branch is rebased.

### What the verifier's report drives

`hora-verifier` returns a judgment, never a fix. **An `unmet` and the audit's `findings` at 8 are send-backs, and each is reported as one**, by step 9's line. A shortfall in the tests is not: it goes back inside the checkpoint.

| It reports | This skill does |
|---|---|
| `met` | the main session checks any remaining exit conditions, including required browser evidence at 15 and 16, before writing `[x]`. Leave the box open if any required check fails or is missing |
| `unmet` | clears the checkpoints from `sendBackTo` on and re-enters there. A report missing `sendBackTo` goes back to the verifier, **never into a guess** |
| `missingTests` / `weakenedTests` | back to an implementer, with the shortfall named. The checkpoint is not passed |
| `findings` (8) | an implementer fixes each one not accepted, then the audit runs again **scoped to the fix and any shared surface it reached, never a fresh full re-scan** (`references/reports.md`) |
| `contractDrift`, `specIssues` | as from an implementer |
| `specAssumptions` | records each as a `spec-assumption` question (`blocking: no`) |

### The verification record

**Every checkpoint 8 run appends one block to `.hora/verification/<version>/<feature-id>.md`**, and no block is ever rewritten. Its shape, and when a finding is `carried`, are `references/verification-record.md`. **Every clear of checkpoint 8 drops every `carried`.**

**Checkpoint 8 stays `[ ]` until every finding is fixed, or accepted and recorded**, at any blocking value and under any add-on (`references/checkpoints.md`, checkpoint 8). Until then a finding is `open`, never provisionally done: one waiting on its `audit-finding` answer, and one whose fix changes an approved spec or contract and waits for a decision.

#### [wing] Whether an audit finding may be accepted without a person

**No.** A finding is accepted only by a person answering its `audit-finding` question with an acceptance, with what living with it costs in front of them. No agent's note answers it. Every other finding is fixed, and the audit runs again until none is left.

A wing that says yes widens who accepts, and nothing more. Its acceptance is recorded in the finding's `audit-finding` question.

---

## What every checkpoint follows

**How to write a resolver, a migration, a component or a test is not here**: it lives in the skills matched at step 3.

### Follow the contract

For each server, the contract in `.hora/contracts/<version>/` is authoritative for the providing side and the consuming side both. **Wanting to change a contract mid-checkpoint means raising a question, not changing it.**

### Use the glossary's identifiers

`.hora/glossary.md` holds the names. Check a new name against the row's lint naming rules (where its lint config takes them) before appending it, **with any workaround and why.**

### File and folder names, and import order

**Both are the package's conventions, and neither is restated here.** At step 3, match the skills covering naming and import order, and hand them to the agent.

### Aggregation files are regenerated

**When a class is finished, scan its folder and rewrite the whole aggregation file, under its banner. Do not insert one line.** This skill does it at step 6, once the units have finished. The banner is `references/shared-files.md`, and it is copied from there unchanged.

**Where the file holds something underivable, insert only the one line instead.** Undocumented, that mixture is a question (`blocking: yes`). Documented, it blocks nothing, and the banner goes.

### Conflict-proof files are reported, not written directly

**A change that edits an existing shared file's own content is reported under `conflictProof`, never made by the agent**: a new environment variable, a compose profile, a member of a `Base` class. This skill applies it on an `update/` branch (`references/shared-files.md`).

---

## A lint rule contradiction

**Keep every violation (rule, file, line) seen across attempts.** A new one matching a kept one proves that two rules contradict, and five attempts at one checkpoint count as the same. **Which rule gives way follows a fixed order, never a judgment**: `references/lint-contradiction.md`.

---

## When a feature finishes

Checkpoint 18 passing is what finishes a feature. Then:

```
1. Set the feature's entry to [x] in _plan.md
2. Commit .hora/ for the acceptance gate
3. Report: the feature, how many checkpoints applied, how many were n/a and why,
   every question it raised — id, category, blocking value, one line, and a
   link to the file — and git status for every repository it touched
```

**Name and link every question, never count them** (`../hora/references/structure.md`, "Citing a question in a report").

**Never set `[x]` while any checkpoint in that feature is still `[ ]`.**

---

## References

| File | Content |
|---|---|
| `../hora/references/asking.md` | a check, a proposal or a question, at the checkpoints that run in conversation |
| `../hora/references/done-criteria.md` | what "done" means for a checkpoint, a feature and a version |
