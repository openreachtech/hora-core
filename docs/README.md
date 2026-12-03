<!-- 日本語版: [README.ja.md](./README.ja.md) — 片方を直したら、同じコミットでもう片方も直してください -->

# Documentation

*[日本語](./README.ja.md)*

How Hora works — the method this package carries. Every document here is a pair, `x.md` and `x.ja.md`, and each opens with a link to its twin.

**Starting a project? [`quick-start.md`](./quick-start.md) is the shortest route** — what you want goes into two directories, and `/hora` writes the spec with you out of it.

**Start with [`architecture.md`](./architecture.md) to understand the method.** It sets out the two halves — deciding what gets built, then building it — and the rest read against that shape.

| Document | What it settles |
|---|---|
| [`quick-start.md`](./quick-start.md) | **the shortest route to a spec.** The three drop-off directories, what putting a file in each one says, and what `/hora` does with them |
| [`architecture.md`](./architecture.md) | **how work gets executed.** The four layers and where each ships from, one feature through eighteen checkpoints, re-entrancy, the git model, and the seven stages a spec is written through |
| [`commands.md`](./commands.md) | **what each command does.** Reads, writes, stops-when and run-it-directly for all six, plus what a session actually looks like |
| [`adopting.md`](./adopting.md) | **putting the kit on a project that already exists.** Which of the two adoptions it is, the six steps, what to watch for, and the other case: replacing a system |
| [`hotfix.md`](./hotfix.md) | **the emergency route.** What `/hora-hotfix` gives up, its six gates, and how the debt comes back as ordinary work |
| [`parallel.md`](./parallel.md) | **the parallel route.** What `/hora-fast` builds first, why each feature gets a worktree, what it gives up, and how to switch back |
| [`addons.md`](./addons.md) | **extending the skills.** What an add-on carries, when it takes effect, the sections it may change, and how several combine |
| [`stack-formats.md`](./stack-formats.md) | **declaring the technology.** What `kit/hora-package.json` and `hora.stack.json` hold, the peer rules, the layout values and the protocol IDs, with JSON Schemas beside it |
| [`migration-1.0.md`](./migration-1.0.md) | **moving a project from 0.x to 1.0.0.** The seven steps, what stops when one is skipped, and the one command that checks the result |
| [`writing-style.md`](./writing-style.md) | **how the skills are written.** The three rules the files under `kit/` are held to, and what is never compressed |
| [`document-style.md`](./document-style.md) | **how these documents are written.** What bold is for, one claim per sentence, the Japanese as its own document, and the structural conventions |

**None of this is read at run time.** An agent reads `kit/`; a person reads here. That is why an argument costs nothing on this side and costs every run on the other ([`writing-style.md`](./writing-style.md), "Where the reasoning goes instead").

## What is documented elsewhere

| | |
|---|---|
| what a project built with the kit contains, and how to start one | [`hora-boilerplate`](https://github.com/openreachtech/hora-boilerplate) for web, `hora-boilerplate-mobile` for native |
| how this package is installed and what its command does | [`README.md`](../README.md) |
| the eighteen checkpoints, the spec format, the branch and commit rules | the `references/` beside the skill that owns each one, under [`kit/skills/`](https://github.com/openreachtech/hora-core/tree/main/kit/skills) |
