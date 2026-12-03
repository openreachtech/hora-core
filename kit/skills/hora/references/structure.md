# What every hora skill assumes

`/hora`, `/hora-fast`, `/hora-spec` (and its seven stage skills), `/hora-setup`, `/hora-plan`, `/hora-build`, `/hora-accept`, `/hora-hotfix`, `/hora-replace` and `/hora-addon` all stand on this file. **It is written once here and read by all of them** — a copy in a skill is what goes stale.

**Once a skill knows which version it is working on, it resolves the add-ons** (`../../hora-addon/SKILL.md`) — every hora skill, whatever started it, and again after a resume or a compacted context.

**Every hora skill a person invokes runs `npx hora-core resolve` first, before it reads the stack**, and a non-zero exit stops it with the reason printed. A skill that another skill starts does not run it again.

**The skill a person invokes begins the run as `How to begin a run`, later in this file, says, once it has resolved the add-ons.** A skill that another skill starts is inside that run.

**Whenever a skill ends a run — stopped, paused or finished — it closes the run as `How to close a run`, later in this file, says.**

---

## The division of labor

**Hora Kit owns the order and the gates. It does not own how anything is built, or what counts as a pass.**

| | Who owns it | Where it lives |
|---|---|---|
| which phase runs next, and when a project is ready for it | Hora Kit | `/hora` |
| **the order a spec is decided in, and what must be settled before the next thing** | Hora Kit | `/hora-spec` |
| which repositories exist, and what fills them | Hora Kit | `/hora-setup` |
| which version is being built, and which features it holds | Hora Kit | `/hora-plan` |
| **the order of the checkpoints, and each one's exit condition** | Hora Kit | `/hora-build` |
| **how to write, shape and review the work itself**: an operation, a table, a job, a screen, a test | **the equipped skill packages** | those packages' own skills |
| **what an acceptance review looks at, and what it fails on** | **the equipped skill packages** | whichever of their skills covers that work |
| **which boilerplate fills a declared row, what gets filled in, and what to read once it arrived** | **the stack handbook** | the `origin` page in `origins[].pages` of `resolved.json` |
| **the stack's structural facts**: its origins and their bounds, its middleware and defaults, its default protocol, what an API kind produces | **the stack handbook** | `.hora/stack/resolved.json` and the `origins[].pages` it names |

**Never write a procedure, a convention or a pass/fail criterion into a hora skill when an equipped skill already holds it.** State the work and delegate it. A copy disagrees with the original the first time the package is updated, and nothing announces that it has.

**The same holds for the stack.** Never write a stack's answer (a boilerplate's name, a framework, a middleware, a default) into a hora file. The stack handbook is where those answers live, and `.hora/stack/resolved.json` is its contract: a page comes from `origins[].pages`, the default protocol from `stack.defaultProtocol`. A hora file states the kind of answer it needs, and a missing one (`null`) is a stop-and-ask, never a guess.

### No hora file ever names one of those skills

**A skill's name belongs to the package, which is free to change it.** A renamed skill does not disagree with anything: the name stops matching, the gate runs without its convention, and the run reports a pass.

**A hora file states the kind of work** ("the CSS conventions this project uses", "how a background job is written"), **the equipped skills state what they cover** in their own `description:`, and **the match is made at run time, never written down in advance.**

**This applies to every hora file** — `checkpoints.md`, `stages.md`, an agent definition, a `docs/` page. A name written "just as an example" is the same copy.

**Stack names are the same copy too.** A boilerplate, framework, database or queue, even as an example, is a fact the handbook owns and goes stale the same silent way. Examples use roles (`backend`, `frontend-admin`) and kinds of work, never stacks.

**Skills Hora Kit itself ships may be named freely** — `/hora-spec`, `/hora-plan`, `/hora-build`, `/hora-accept`, `/hora-hotfix`, `/hora-replace`, `/hora-fast`, `/hora-addon`, `hora-implementer`, `hora-verifier`, `hora-digester`. They live in this repository, so a rename here is a rename everywhere.

### How the match is made

**What sits under this repository's own `.claude/skills/` is what can be matched**, however it got there, and the ordinary `Skill` tool invokes it. A run entered through `/hora` stops before this when `resolved.json` lists no origin (`../SKILL.md`, "Whether hora can start at all"). A skill invoked directly matches whatever it finds.

```
1. The checkpoint, stage or acceptance step states the kind of work
2. The MAIN SESSION takes the skill list for that step from
   .hora/stack/resolved.json (the table below), reads those skills' own
   descriptions under .claude/skills/, and picks the ones that cover it
3. It records which it picked, and the scope the list came from, against
   the checkpoint, in .hora/
4. It hands those names to the agent that runs the work, each with a digest
   of that skill (../../hora-build/SKILL.md, "Step 3 — the digest each
   matched skill is read through")
```

**A digest is the one copy this rule admits.** It names its source and the version it was derived from, and stops being read when that version moves. It reduces what an agent holds resident and decides nothing.

**Step 4's digest reaches a step that writes to a convention. A step whose skill *is* the criteria invokes that skill in full.** An agent writing code opens the skill the moment a question surfaces; a security audit or an acceptance review has no such moment, because the missing check is the one nobody thinks to ask about.

**Steps 2 and 3 are the main session's, never an agent's.** An agent that picked its own would pick differently on a rerun, and the record keeps a run reproducible and a package rename visible in a diff.

**Match against what a description says, never against what a name sounds like.** Two skills can differ by one word in the name and serve different surfaces.

**A list is the `skills.byOrigin` of each origin named, plus `skills.anyRow`.**

| Step | The list it reads |
|---|---|
| checkpoints 3 to 16, `/hora-accept` unit tests | the row's origin |
| checkpoint 17 | the backend row's origin and that frontend row's origin |
| checkpoints 1, 2 and 18, contract making, cross-row acceptance | every declared row's origin |
| `/hora-spec` stages | every origin `resolved.json` lists |

**A checkpoint's record carries a `scope:` line**: the origins, then `name@version` of every entry in `packages`.

If nothing equipped covers the work, **say so and continue without it.** Guessing at a substitute is worse than reporting the gap.

---

## The structure this assumes

One project is made of several git repositories. The outer one is the hora repository, and the implementation repositories are nested inside it. **Every hora skill runs at the outer root.**

```
myproject-app/                     ← cwd. Holds specs/, .hora/ and .claude/. Holds no application code
  myproject-backend/               ← from the catalog's backend origin. Contains several servers. Is gitignored
  myproject-frontend-employee/     ← from its frontend origin
  myproject-frontend-admin/        ← from its frontend origin
```

**The spec declares the layout. No hora skill may assume one.**

- **How many rows of each origin a layout may declare is the catalog's** ("How to find the origin catalog", below). **A count outside an origin's stated bounds is a stop and ask** (`blocking: yes`)
- **One backend repository holds several servers**, side by side in separate folders — an employee-facing API server, an admin API server, a Worker. **An API server and a Worker that share a DB belong in one repository**
- **Frontends do not come in pairs, and there may be several.** Where the catalog says one repository cannot hold more than one app, repositories split along groups of screens
- **Names read `<myproject>-<role>-<purpose>`** — `myproject-frontend-admin`, not `myproject-admin-frontend`. Role first keeps repositories of the same role adjacent and makes `app` → `backend` → `frontend-*` the order of implementation
- **A repository that already existed before Hora Kit rarely follows that name, and is not renamed to.** The layout declaration's optional `Directory` column says where such a row actually sits. **The `Repository` column is still what `target` is derived from**, so a directory is only ever a place on disk
- **More arrive in later versions**

The `myproject` part is the project name. **Use the name written in the spec. Do not derive it from the directory name.** Glued onto `<role>-<purpose>`, call it the **project prefix**.

The nesting is Claude Code's requirement, not git's: a session cannot write outside its cwd.

---

## [wing] How to find the origin catalog

**Read `origins` in `.hora/stack/resolved.json`, and take each origin's boilerplate (`template`), `role` and how many rows of it a layout may declare** (its `catalogRow`'s `How many`, else one backend and one or more frontends). Its document is `origins[].pages.origin`.

**The origins this finds are the catalog every other step reads.** A value it does not find is not an origin, and an empty `origins` is a stop-and-ask, never a guess.

---

## Where a per-repository command runs

Every hora skill runs at the outer root, but **every command that acts on a repository runs with that repository as its working directory**, as one command, with paths relative to it:

```
cd myproject-backend && npx eslint app/... server/...
```

**This is a rule about commands in general, not a list of three.** What decides it is whether the command reads or writes anything belonging to a repository: its config, its `package.json` and `node_modules/`, its environment files, its migrations, seeders and generated output, its own git history, its own source. Whatever `/hora-setup` turns up in the real tree (a shell script, an npm script, a container stack) is covered from the moment it is found.

**`git -C <repository>` is the same rule spelled with git's own option**, and is the form these skills use. An option counts only where it relocates the working directory the way `cd` does.

**The reverse holds too.** A command belonging to the hora repository — `npm run lint` at the root — runs at the root.

**A wrong working directory does not reliably announce itself.**

| Run from the outer root | What actually happens |
|---|---|
| `npx eslint …` | **passes, having read nothing** (below) |
| `npm install <package>` | **succeeds against the wrong repository.** The dependency lands in `myproject-app`'s `package.json` |
| `npx jest …` | fails loudly — a repository's `jest.config.js` is not the root's |

Only the last says so. The outer root's own `eslint.config.js` ignores `*-backend*/` and `*-frontend*/`, so every implementation file matches an ignore pattern: eslint exits `0`, and a check that never ran is indistinguishable from one that passed.

**`--config <repository>/eslint.config.js` from the root is not a substitute.** That config's relative `ignores` then resolve against the root, so files the repository excludes get linted anyway.

---

## Inspecting a repository

**While a checkpoint or a stage runs, plan every command a step needs before running any, then run them as one Bash call with an `echo` marker before each.** Each command still runs in its own repository (above), and a command a skill names runs exactly as written.

**Anchor a class-name match to a word boundary**, because one class name can be the tail of another.

---

## Invariants

These three must not be broken.

### 1. Ownership is split

| Directory | Who writes | What a hora skill may do |
|---|---|---|
| `specs/` | **`/hora-spec`, `/hora-plan`, and humans** | **write, and only with approval: `/hora-spec` a section at a time, `/hora-plan` an edit at a time. Every other skill is read-only** |
| `.hora/` | hora skills — plus the installers, each writing only its own: every package's installer its record (`equip-core.json` for Hora Kit, `<package>.json` for the rest), and each add-on's installer its wings and definition | write the records (humans read only). What the installers place is never written by a skill |

**Two skills may write there, and both do it the same way.**

```
1. state what is missing, or what was decided in the conversation
2. show the exact text, in full, as it will be written
3. wait for approval of THAT text
4. write it
```

| | Writes | Granularity of approval |
|---|---|---|
| **`/hora-spec`** | a whole version's spec, from a conversation with whoever wants the product — **and, from the second version on, that version's diff** | **a section**, at the end of the stage that drafted it |
| **`/hora-plan`** | the holes and contradictions found while planning | **an edit** |

**Approval is never blanket.** "Yes, fix them all" is not approval of text nobody has read. Go back to step 2 for each unit.

**What is protected is not the act of typing — it is that no requirement enters `specs/` without a human having read the exact words.** A skill that writes unapproved text has invented a requirement, which is invariant 2.

**An improvement a skill thought of is a proposal, and it is labelled one.** Proposing is expected; the silent proposal is what is forbidden.

**`specs/skeleton/spec.md` is written to by nobody, and is not a version.** It is the blank spec copied to `specs/1.0.0/spec.md`, **for the first version only** (`spec-format.md`). `/hora` reads only the directories under `specs/` whose name is a semver version, so the skeleton is never planned, implemented, or counted as unfinished.

**Every other skill — `/hora-setup`, `/hora-build`, `/hora-accept`, `/hora-hotfix`, and every agent — is strictly read-only on `specs/`.** They report a problem there; they never fix it. A typo and a broken layout are treated the same.

**`/hora-build`'s checkpoint 1 is where the routing happens, not an exception.** A design hole goes to `/hora-spec` at the stage that owns it, a one-line hole to `/hora-plan`'s propose-and-approve procedure (`../../hora-build/references/checkpoints.md`, checkpoint 1).

### 2. The boundary of inference

| | Example | Treatment |
|---|---|---|
| Classifying | `target` / `depends` | **May be inferred.** It attaches a label and adds no information |
| Filling in content | requirements / use cases / acceptance criteria / implementation scope / **which kind an API operation is** / **how far a feature was already built (`built`)** / **whether a feature is verified or merely listed (`baseline`)** / how existing assets are used | **Must not be inferred.** It would mean inventing what the spec does not say |
| **A permanent identifier** | **`id`** | **Must not be invented.** Derive it only where it can be derived (`/hora-plan`) |

**`id` is not `target`.** A wrong `target` changes which checkpoints apply; `id` is the permanent reference key from `.hora/tasks/`. Inferred from heading text, it changes the next time somebody edits the heading, and recorded references come loose in silence.

#### This forbids inferring. It does not forbid reading

```
read the code, draft what it shows, show it, let somebody confirm it   allowed
read the code and write the requirement it implies                     forbidden
```

The middle step is the whole invariant. Putting a reading to a person **as a check** — "I read it as this; is that right?" — invents nothing (`asking.md`).

**What no amount of reading settles is intent.** Which operations exist is a fact. Who they are *for*, who *should* be allowed to call them, and how much of a feature counts as finished are not in the tree.

**`Authority: as-built` is a human moving this invariant's reach, once, in writing** (`spec-format.md`, "Existing assets"). Somebody who writes it has decided that the running system is the requirement, for every feature the declaration covers — so drafting `built:` and use cases off the system is working out a stated decision. **Where no such line is written, this section applies in full.**

**`Baseline: inventoried` moves nothing about inference.** It admits that a feature may be *listed* rather than specified, and a listed feature is admissible precisely because nothing is drafted for it and nothing is claimed about it. **Whether a feature is verified or listed is itself intent: never derived, never batched as one answer over a whole document, and never recommended** (`asking.md`).

**Do not try to keep the number of questions down** (`asking.md`, "Do not economize on asking").

### 3. Pin things to stay reproducible

Follow upstream only on purpose.

- Boilerplates come from `--branch <newest tag>`, not the HEAD of `main`
- Supporting material referenced from a version's `spec.md` is closed inside that version
- Do not bump versions in `package-lock.json` by yourself (`npm update` is a human's action)

---

## Where a lever lives

**A lever is anything that reduces how much work happens** — a declaration, an annotation, a section left out, a step a run gives up. **This section is the rule that places them. It names no lever**; `levers.md` is the index of where the rule has been applied.

**A lever is homed by one property: the subject of its sentence.** Not how much work it saves, not which skill noticed it. Ask the three questions in order; the first match is the home.

```
1. Is it about THE PRODUCT?
     what must exist, who may use it, which side is the requirement when the
     spec and the code disagree, how much of something counts as finished or
     accepted
     -> intent (invariant 2's right-hand column). Only a person states it, and
        only in specs/, through show-the-text-and-wait, one unit at a time.
        Its SUBJECT'S REACH then picks the home:
          the whole project, needed before anything is read deeply, expensive
          to undo                        -> spec.md's own text
          this version's whole position  -> a required section of the resolved
                                            document
          one feature, as an exception   -> an annotation under its heading

2. Is it about ONE RUN?
     how much this invocation does, asserting nothing that outlives it
     -> the invocation form, and that run's own record. The kit narrows only
        against a written condition; a person may only widen

3. Does it merely FOLLOW from something already written under 1 or 2?
     -> a derivation. A skill writes it into .hora/, mechanically, checked
        against a written condition. NOTHING IS EVER DECLARED THERE, because
        humans read .hora/ and do not write it (invariant 1)
```

**Two clauses bind every home.**

**(a) A lever may reduce work. It may never reduce verification, and it may never reduce what is recorded.** A run that gave up a step pays for it **in the record, never in the verdict's wording**.

**(b) A lever states its own reach where it is declared** — whether it carries forward under the diff rule. **Omission is how `specs/` propagates**, so a reach nobody wrote down is a silent permanent grant.

**A lever that is a person's decision may never live in `.hora/`.** A skill that finds a decision waiting for it in the file that skill writes has not been given a decision — it has made one.

---

## What language to write for humans

**What stays in a file follows the declaration; what is said in the moment follows the person in front of you.**

| What is written | Language |
|---|---|
| Question text (`.hora/questions/`) | **The spec's declaration. Absent that, the language of whoever ran it** |
| Notes attached to a task or a checkpoint (constraints, conflict warnings) | same as above |
| An acceptance record (`.hora/acceptance/`) | same as above |
| **Anything said in conversation** — a proposed edit, a checkpoint's question, the closing report | **always the language of whoever ran it** |
| Task names, feature names | copied from the spec |
| Glossary terms | copied from the spec |
| Glossary identifiers | English (the lint rules assume English naming) |

The declaration lives in the spec's document information section.

```markdown
| Question language | Japanese |
```

**It has to be declarable** because a question stays in the file and is read by whoever edits `specs/` next. On a project whose client side includes foreign members, the operator's language leaves someone unable to read it.

**A proposed edit to `specs/` is the exception inside the exception:** discussed in that person's language, written into the file in the language the file is written in.

**Never write two languages side by side.** One copy gets updated and the two disagree.

**Existing questions are not retranslated.** The file is append-only, so it may hold more than one language. That is fine — retranslating changes what somebody else meant.

---

## Citing a question in a report

**A count is not a report.** "Three questions raised" says nothing about where they are, and a question nobody can find is a question nobody answers.

**Every question a run raised, or left open, is named and linked.** This holds in every report, from every skill, at every blocking value.

```
Q4  missing-authorization  blocking: yes
    `closeMonth` does not say who may call it
    → .hora/questions/1.0.0/open.md
```

| | |
|---|---|
| **a link, not a prose path** | a relative markdown link, so it opens from wherever the report is read |
| **the `Q<n>` id and its one-line title** | the file is append-only and grows. A link with no id is a link to a search |
| **never a bare count** | not for `blocking: yes`, not for `blocking: no`, not for the ones this run resolved |

**Where a run raised none, say that.**

**`blocking: no` gets the same treatment as `blocking: yes`.** Nothing is stopping *yet*: an `inferred-annotation` nobody checked and a `spec-assumption` nobody corrected are decisions made by default, cheapest to overturn in the run that raised them.

**An `eslint-exception` still gets its own line, by name, with the link alongside it.**

---

## Reporting progress

**When a checkpoint, a stage or the sweep passes, when a verdict sends the run back, and before the run waits for a person, write the line in the same reply that records it.** Each skill carries the line's shape beside the step that records it; the rules behind the shapes, and what may be said between two lines, live in `/hora-progress`.

---

## [wing] How to begin a run

**Nothing beyond resolving the add-ons**: the skill takes its own first step. Whatever has to be looked at before any step is taken, once per run rather than once per skill, is looked at here.

---

## [wing] How to close a run

**Close the run with the skill's own closing report**, in the shape "The closing report" gives, whether it stopped, was paused or finished. A stop is only a question put to whoever comes next, and the report is where they find it; an end is where the next run starts, and the report is how it knows.

---

## The closing report

**Every skill closes its run with one report, and it opens with what the person must do.** A person reads the top of a report and acts on it. A blocker placed under the work that passed goes unread until the next run hits it.

```
Needs you        every blocking: yes question, then every fail-loud item
Decided for you  every blocking: no question this run raised
Done             one line per checkpoint or stage, in the shape above
Next             the one command or decision that moves the run forward
```

**Fail-loud items join the first block even at `blocking: no`.** They are an `eslint-exception`, a `missingSkill` gap, and a checkpoint that ran with an empty convention list.

**Keep all four blocks, and write "none" in a block with nothing to report.** An absent block cannot tell the reader whether the run found nothing or never looked.

**Every question in the first two blocks is cited as "Citing a question in a report" shows.**

---

## What lives in `.hora/`

```
.hora/
  spec/<version>/_stages.md     the spec stages (0 to 7), what was decided in conversation
                                and is not visible in spec.md, the proposals that were
                                declined, and what one stage handed to a later one.
                                /hora-spec writes it
  spec/<version>/_assets.md     what stage 0 found in the existing repositories and the
                                declared sources, and the tag it read them at. A cache and
                                an audit trail, never a requirement
  spec/<version>/_divergence.md where the documents and the code disagree, one row per
                                divergence, each carrying where it was routed. Stage 7
                                refuses to pass while a row is unrouted
  tree/<repository>.md          what /hora-setup read in the real tree, and the tag it read it at
  digests/<skill-name>.md       one equipped skill's conventions in short form, and the
                                package and version they were derived from.
                                hora-digester writes it. A cache; the skill stays the authority
  tasks/<version>/
    _plan.md                    the feature order, and the acceptance tasks. /hora-plan writes it
    <feature-id>.md             one feature. /hora-plan creates it, checklist and all;
                                /hora-build writes the checkboxes, the matched skills and each
                                checkpoint's run record into it. A run record survives whoever
                                rewrites the line, and a clear adds cleared: and reopened-by: to it
    _fast.md                    the parallel scheduler's record: who chose it, the limit, and the
                                foundation with its run record. /hora-fast writes it
    _<addon-name>.md            an add-on's record for this version: whether it is declared on,
                                and what the add-on records about its run. The add-on writes it
  addon/config.json             which add-on comes first where two conflict. A person writes it,
                                through /hora-addon or by hand
  contracts/<version>/          one file per server whose consumer is elsewhere
  questions/<version>/open.md   append-only. Answered by editing specs/
  acceptance/<version>/
    <feature-id>.md             every acceptance run for one feature, one appended block each
    _sweep.md                   the whole-version sweep
  verification/<version>/
    <feature-id>.md             every checkpoint 8 run for one feature, one appended block each:
                                each finding's verdict and the commit it was judged at
  hotfix/<hotfix-id>.md         one urgent fix that went straight to main: what it changed,
                                what it skipped, and whether that debt is still open.
                                /hora-hotfix writes it; /hora-plan closes it
  replace/<version>/            what /hora-replace read from a running system it is to replace:
                                reference.md, as-is-spec.md, scope.md. /hora-replace writes them,
                                and a person commits them and places copies in specs/<version>/annex/ and request/
  glossary.md                   append-only, not split per version

  wings/<skill-name>/<addon-name>/
                                an add-on's wings. The add-on's installer writes them
  addons/<addon-name>.json      an add-on's definition. The add-on's installer writes it
  equip-core.json               what each installer placed on its last run, one record
  <package>.json                per package. Each installer writes its own
```

**Not everything under `.hora/` is committed.** The records above the blank line are, and `git log .hora/` is their history. What the installers write below it is regenerated on every install, and is never committed.

**There is no separate state file.** `git log .hora/` is the history of what ran, and the checkboxes hold what is done.
