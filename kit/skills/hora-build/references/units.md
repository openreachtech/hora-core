# A checkpoint's units

**The edge cases behind "Step 5 — splitting a checkpoint into units" of `../SKILL.md`.**

**What the main session keeps, and when it acts on it:**

| | |
|---|---|
| an aggregation file | regenerated once at step 6, from the folder scan and the units' `registrations` |
| this feature's row-id prefix | allocated once through the equipped allocator skill (it is idempotent, and calling it once avoids unit lock contention), with the feature's `id` as the requester, and handed to every unit working in the backend row |
| lint, and the tests | steps 7 and 8, run once over every file the units touched together |

**At 12 the matched set is a family**, one skill per existing component, so handing all of it to every unit puts twenty-odd digests in each context.

**One checkbox covers every unit.** Where the exit condition asks for something no single unit can see — checkpoint 5's confirmation that every module checkpoint 6 imports resolves — the main session gathers it at step 6.

**Why this parallelism holds where feature-level and checkpoint-level parallelism do not.** Two tasks running at once in one working tree each need their own commit, and an aggregation file rewritten by the later one lands in the earlier one's commit. Units of a checkpoint share one commit — the gate's — and the aggregation file belongs to the main session. **Two features, and two checkpoints, still never run alongside each other.**
