# What each report drives

**What the two report tables of `../SKILL.md` leave out.** A row missing here is complete there.

**`upstreamDefect`, where a newer version of the package is the answer instead of a workaround**: the branch is `update/<package-name>-to-<version>`.

**`findings`, the audit after a fix at 8**: confirm each prior finding is resolved, and re-audit the files changed since the prior run's `at:` (the same set step 7 lints and step 8 tests) with the shared surface the fix reached. An accepted finding is recorded as a question, never left as a silent pass.
