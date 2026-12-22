# A run that dies

**Why "Step 8 — output that survives the run, and the run that dies" of `../SKILL.md` asks for a file, and for what the run died under.**

Output collected behind a pipe lives in memory until the run ends, and a suite can end by taking the whole machine down. Written to a file as it is produced, the output survives to the line where the run stopped.

A record without the configuration is "it died", and the next run dies the same way. What the right values *are* is the package's knowledge; naming what this run died under is this skill's job.
