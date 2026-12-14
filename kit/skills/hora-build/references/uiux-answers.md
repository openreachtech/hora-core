# The UI/UX context before a frontend repository exists

**The shared UI/UX project context file lives in a frontend repository, and `/hora-spec` writes no implementation repository.** In a new project that repository does not exist before `/hora-setup`, so the skill matched for the context has nowhere to write the file during the spec.

**While no declared frontend repository exists, stage 1 still asks what that skill asks, and records the answers in `.hora/spec/<version>/_stages.md`, under `## UI/UX context`.** One line per answer: what it settles (app type, users, scope) and who gave it. Nothing is written into a repository.

**Checkpoint 2 reads that section beside the use cases, and writes no context file.** The file is checkpoint 11's, which starts from the same answers and fills it in for the feature (`checkpoints.md`, checkpoints 2 and 11).

**Where a frontend repository already exists at stage 1, the skill writes the file there as before**, and checkpoint 2 reads the file instead of the section.
