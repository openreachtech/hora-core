# Finishing a run and a version sweep

Checks that belong to `/hora-accept` itself, plus the `[wing]` extension point that runs after a `_sweep.md` block is written.

## Four things that are always checked, whatever the delegates find

These are properties of *this run* rather than of the product, so no delegate owns them.

- **Was every feature in the version actually exercised, meaning the version's whole feature list and not this run's scope?** Checking against scope can only ever answer yes. Say which features were not reached and why: out of scope at this reach, listed and never accepted, or in scope and missed. **For every feature this run did not drive, name in the record the last version in which it was driven**, read out of `.hora/acceptance/` as the newest block, in any record there, whose `live:` reads yes and whose `scope:` names that feature. A file's mere existence dates nothing. `never` is an answer, and it is the one worth reading
- **Did any step get skipped because a delegate was missing?** Record the gap by name. A run with a step missing is a partial run, not a pass with a footnote
- **Does `version-criteria:` account for every criterion the resolved document holds?** The denominator is read off the spec's `Version acceptance criteria` section, and `_plan.md`'s `## Acceptance` entry is what it is checked against, two derivations of one source, so a disagreement means one was not re-derived. At a sweep, name every criterion that went unchecked and why. **`not in scope (gate)` is a complete answer for a gate run and never for a sweep**
- **Does the `not-accepted:` line say what `_plan.md`'s `## Not accepted` says?** It is checked against the source it was copied from and against nothing else: **the section of the version being recorded, never a released version's frozen one**. **A disagreement fails the run.** Name both readings and leave the reconciling to `/hora-plan`

**The first is checked against the whole list because the sweep was the only backstop for code no spec mentions.** A sweep that drove every feature also walked over the hand edits and the hotfixes nothing in `specs/` describes. Reading scope off checkboxes takes the listed features out of that net, and putting the net back is not this skill's to do, because a run cannot review a feature that has no criteria. **What it can do is leave the hole visible and dated**: eleven features, eight driven here, two last driven in 1.2.0, one never.

**The last two are copies checked against their sources, and that is the most a run can check here.** Whether the plan itself matches the spec is stage 7's (`../../hora-spec-review/SKILL.md`, "Run the mechanical pass first"). What this run can catch is the drift it introduces itself.

---

## [wing] How to finish a version sweep

**Nothing beyond writing and committing the `_sweep.md` block.** An active add-on may add steps here (`[wing:add]`) that run after `_sweep.md` is written and before the version is merged and tagged. A block written with `mode: faster` or `reach: scoped` is not a full-version pass, so any step added here reads `mode:`, `reach:`, and `tips:` before acting.
