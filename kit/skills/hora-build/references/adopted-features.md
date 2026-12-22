# Features the kit did not build

**"Where to start" of `../SKILL.md` names each case. This is what decides it.**

**Only checkpoint 18 is open** on the adoption of a section declaring `<!-- built: frontend -->`: everything up to the acceptance gate is marked not-applicable.

**The sweep entry covers checkpoint 18** where every specified feature carries `built:`: `/hora-plan` collapses the per-feature gates into a single adoption sweep (`../../hora-plan/SKILL.md`, "collapses to one sweep"). Taking one anyway would run the twenty individual gates the collapse exists to replace.

**A listed feature has nothing to resume from.** A section carrying `<!-- baseline: inventoried -->` sits under `## Not accepted` with no checkbox, so step 2 skips it with no special case (`../../hora-plan/SKILL.md`, "`_plan.md` — the order"). Its eighteen empty boxes are not a feature nobody started — the feature file's provenance header says which of the two this is, and opening one rebuilds code that is already serving users.

**A listed feature is not one of the unfinished ones.** It carries no checkbox, so a version with nothing left but listed entries is finished rather than deadlocked (`../../hora/SKILL.md`, "Deciding where you are").

**A `depends` naming a listed feature is satisfied by the running code, never by a checkbox.** Read it as satisfied, and read the dependent's own `Rests on: #<id> (not accepted)` line for what its pass rests on.
