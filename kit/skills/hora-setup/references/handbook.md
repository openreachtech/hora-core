# The stack handbook

The contract between the hora skills and the template a row starts from. **The kit owns the order and the git handling. Everything specific to a technology stack (which repository a declared row fetches, what gets filled in, what middleware exists, what an API kind produces) belongs to the stack's packages, is written down in their handbook pages, and is read at run time.**

This is the same division of labor `structure.md` states for the equipped skills, applied to the stack: a hora file states the kind of information it needs, and never bakes in the answer. For conventions and pass/fail criteria the answer comes from the equipped skills, matched by description. For the stack's structure it comes from the handbook pages and from `.hora/stack/resolved.json`.

---

## Where it lives

**`hora-core resolve` writes `.hora/stack/resolved.json`, and every skill reads the stack from there.** Find the origins, and each origin's document, as `../../hora/references/structure.md`, "How to find the origin catalog", says. The file holds, for each origin:

```
template          { repository, tags }, or null when the origin adopts an existing repository
role, catalogRow  what a repository of this origin is for, and how many rows of it a layout may declare
pages.origin      the path of the origin page, relative to the project root
pages.middleware  the path of the middleware page, or null
pages.artifacts   the path of the artifacts page, or null
```

**A page comes from the installed package (`dist/stack/` of the origin's package), and a file at the same path under `docs/stack/` replaces it.** `origins[].pages` already names the one that wins, so a skill opens that path and never searches.

**`docs/stack/README.md` is an optional override.** A row there wins over the package's declaration of the same origin, cell by cell, and a row with no declaration still makes an origin. A project that has none loses nothing, because `hora-core resolve` reads the package declarations. Never stop a run for the absence of this file.

**If the page a step needs is `null` in `pages`, stop and ask, naming the origin and the page.** Do not substitute an assumption about the stack, and do not scaffold the page: writing it is the package's job, and a generated stand-in would be an invented stack.

**The pages are read-only for every hora skill.** The package's pages sit under `node_modules/`, and the override sits under the project's `docs/`, which no hora skill writes. A divergence between a page and reality is reported, never patched over.

---

## What each origin page answers

One file per origin, in a fixed order of sections. `/hora-setup` walks them top to bottom for each declared row of that origin:

| Section | What it settles | What `/hora-setup` does with it |
|---|---|---|
| **Where it comes from** | how to fetch the template when that takes more than its repository and tag range (a host other than the default, credentials, a private template) | step 2 of creating a row. The repository and the tag range come from `template` in `resolved.json`, and this section never overrides them |
| **What to fill in** | every placeholder the fetched tree ships, and the value each takes | filled after the fetch, each an idempotent check of its own |
| **What to place** | files the template does not ship but the project needs | placed without overwriting. Anything spec-dependent is decided from the spec's declared sections, as the page directs |
| **What to read once it is there** | the checklist the real tree is read against | read in place and recorded into `.hora/tree/` |
| **What the environment needs** | what the row needs from the machine, each as a check that changes nothing and the command that provides it | recorded into `.hora/tree/` as written, and run by neither |

---

## The rules of the contract

- **Nothing from the handbook is copied into a hora file.** A copy disagrees with the original the first time the package moves, and nothing announces that it has
- **The handbook decides content, and the kit decides order.** Which steps exist, when they run, what git does, and what gets recorded are this skill's own and do not vary by stack
- **The real repository outranks the pages.** The pages say what to fetch and what to fill in. What actually arrived is read in place, and on any disagreement the tree wins and the disagreement is reported
- **Then `docs/stack/`, then `.hora/stack/`.** The project's override outranks what `resolve` generated, and `.hora/tree/` is a copy of what was read, never a source
- **Other skills read it the same way.** Wherever a hora skill needs a stack answer (a default middleware table, the default API style, what an operation kind produces), `resolved.json` and the page it names are where it looks, at run time, by the same stop-and-ask rule
