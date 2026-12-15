# The UI/UX context answers

**The shared UI/UX project context file lives in a frontend repository, and `/hora-spec` never writes an implementation repository.** In a new project that repository does not even exist before `/hora-setup`.

**So stage 1 asks what the skill matched for the context asks, and records the answers in `.hora/spec/<version>/_stages.md`, under `## UI/UX context`, whether or not a frontend repository exists.** One line per answer: what it settles (app type, users, scope) and who gave it. Nothing is written into a repository.

**Checkpoint 2 reads that section beside the use cases, and writes no context file.** The file is checkpoint 11's, which starts from the same answers and fills it in for the feature (`checkpoints.md`, checkpoints 2 and 11).
