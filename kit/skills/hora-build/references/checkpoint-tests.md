# Which tests a checkpoint runs

**Step 8 of `../SKILL.md` runs `test one file` on the tests this checkpoint wrote, and on the tests of every file that imports a shared module this checkpoint changed.** At a checkpoint whose exit condition names no tests (5, say), step 8 still runs where it changed a shared module, on those importers' tests alone. Fall back to `test` only when the tool has no per-file form.

**A shared module is one a file outside this checkpoint's change set imports.** Find those files by searching the repository for the module's import path, and run each one's own test file. A change that breaks another feature's test then fails here, not at checkpoint 18.

**Tests that share a database run one after another, never at once.** The units of a checkpoint are started together because their files are exclusive, and that does not reach a test database: one unit's test run can reset it under another's. Run the test files of units that use the same database in sequence, each to its end before the next starts. Tests on separate databases, or on none, may still run together.
