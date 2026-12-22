# A gate that opens over an unfinished dependency

**The table behind "Whether a gate may open while a dependency is unfinished" of `../SKILL.md`, and what a dependent may rest on.**

| This feature's | Opens once each unfinished dependency has |
|---|---|
| spec gate (1, 2) and checkpoints 3 to 8 | nothing, once `/hora-fast`'s foundation is fixed |
| checkpoint 9 | merged its backend gate into `release/<version>` |
| frontend gate (10 to 17), in each row | merged its frontend gate in the same row, where it has one |
| acceptance gate (18) | passed its own 18, which finishes it |

**What the dependent's backend uses from its dependency is in the foundation before either opens.** The contracts, the shared tables, the master seed and every module `/hora-plan` marked `Imports:` are built there, and `/hora-plan` walked every use case through the contracts field by field. Checkpoint 9 walks the use cases as actual calls, so it is the first step that needs the dependency's running code.

**A dependent's tests reach its dependency through the foundation, never through the dependency's operations.** A row they need in a dependency's table is seeded in the dependent's own band (`checkpoints.md`, checkpoint 5), and the call itself is walked at checkpoint 9.

**A dependency's later gate that changes code a dependent built on reopens the dependent.** Clear the dependent's first checkpoint that reads the changed code, in every row whose code reads it, with `reopened-by: dependency`.
