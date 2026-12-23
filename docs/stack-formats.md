<!-- 日本語版: [stack-formats.ja.md](./stack-formats.ja.md)。片方を直したら、同じコミットでもう片方も直してください -->

# Stack formats

*[日本語](./stack-formats.ja.md)*

Two files tell the kit which technology a project uses. **A skill package declares what it is in `kit/hora-package.json`, and a project says what it installs in `hora.stack.json`.** `hora-core resolve` reads both and writes the result to `.hora/stack/`. The JSON Schemas live in [`schemas/`](./schemas/), with valid examples in [`schemas/examples/`](./schemas/examples/) and files the schemas must refuse in [`schemas/invalid/`](./schemas/invalid/).

**Both files carry `"schemaVersion": 1`.** A change that a reader of version 1 would misread raises it, so a tool that writes these files can check which version it holds.

---

## `kit/hora-package.json`

The package's build validates the file against [`hora-package.schema.json`](./schemas/hora-package.schema.json) and copies it to `dist/`. **A package without the file stays usable on every row**, which is how support packages, review packages and add-ons keep working unchanged.

| Field | Kinds | Meaning |
|---|---|---|
| `kind` | all | `origin`, `protocol`, `language` or `principles` |
| `horaKit` | all, required for `origin` | the hora-core versions the package works with, as a range such as `>=1.0.0 <2.0.0` |
| `name` | `origin` | the origin name a spec row and `hora.stack.json` use, such as `django` |
| `displayName` | `origin` | the name shown to a person, such as `React (Next.js)` |
| `role` | `origin` | `backend`, `frontend` or `fullstack`. A `fullstack` origin cannot be named in `hora.stack.json` until a topology for it is added |
| `language` | `origin`, `language` | the language the origin is written in, such as `js-ts` or `python` |
| `serves`, `consumes` | `origin` | protocol IDs the origin answers and calls |
| `defaultProtocol` | `origin` | the protocol a project without `hora.stack.json` gets, one of `serves` for a backend or a fullstack origin, and of `consumes` for a frontend. Left out, the first entry of that list |
| `template` | `origin` | `{ repository, tags }` of the implementation template, or `null` when the origin only adopts an existing repository |
| `requires` | `origin` | `datastores` the origin needs and how it runs `jobs` |
| `protocols` | `protocol` | every protocol the pack knows, including ones it has no skill for yet |
| `skillProtocols` | `protocol` | the protocol each skill belongs to |
| `skillLanguages` | `principles` | the language each skill is written for, or `any` |

**The build refuses a skill that `skillProtocols` or `skillLanguages` leaves out.** A missing mark would otherwise let a JavaScript skill reach a Python row without anyone noticing.

The schema checks only that `horaKit` and `template.tags` are non-empty strings. `hora-core resolve` reads them as version ranges and stops on one it cannot read.

### Handbook pages

An origin package ships the pages a hora skill reads for its rows in `kit/stack/`, and the build copies them to `dist/stack/`. The paths match the project's `docs/stack/`, so a project file at the same path replaces the package's page.

| Path | What it holds |
|---|---|
| `origins/<origin>.md` | where the template comes from, what to fill in and place, what to read once it is there, and what the environment needs, including the `--worker-memory` figure for jest |
| `middleware.md` | the origin's default middleware and versions, and what may never be dropped |
| `artifacts.md` | what each kind of API operation produces at each implementation layer |

### Peers

An origin package lists the language and protocol packs it needs in `peerDependencies`. npm installs peers at the top of `node_modules`, where the install scripts find them.

- **Publish a peer before any package that names it.** `npm install` stops on a peer that is not on the registry.
- **Write peer ranges wide**, such as `>=0.2.0 <1.0.0`, or `>=1.0.0 <2.0.0` for a pack that starts at 1.0.0. With a caret range on a 0.x pack, every minor of the pack forces a release of every origin, and a pair whose ranges do not overlap stops `npm install` with `ERESOLVE`.
- **Never mark a peer optional, and never list it in `dependencies`.** npm does not install an optional peer, and a dependency lands nested where the install scripts do not look. The build refuses both, and it refuses any `@openreachtech/hora-skills-*` package in `dependencies` for the same reason.

---

## `hora.stack.json`

A project keeps the file at the root of its hora repository. **It decides only what the project installs.** Which origin each row uses, and which protocol each server speaks, stay in the spec. `resolve` checks the role of each origin it names, as the row's `Role` cell or the declaration gives it, and checks `defaultProtocol` against what the packages declare they serve and consume (below). A person or a tool that generates the project writes the file. No hora skill rewrites it.

| Field | Meaning |
|---|---|
| `topology` | `spa`: one backend origin serves one or more frontend origins |
| `backend` | the backend origin name |
| `frontends` | the frontend origin names, at least one |
| `defaultProtocol` | the protocol a new server gets when the spec names none |
| `layout` | how the implementation repositories are laid out (below) |

**`defaultProtocol` must be in the backend's `serves` and in every frontend's `consumes`.** The schema cannot see the declarations, so `resolve` checks it and stops with the reason. A project without `hora.stack.json` installs every origin it has, uses `multi-repo`, and takes the backend origin's `defaultProtocol`. When no backend origin is installed, a sole `fullstack` origin stands as the backend, and the stack takes its `defaultProtocol`.

### Layout values

| Value | Shape | Supported by hora-core |
|---|---|---|
| `multi-repo` | one implementation repository per row | yes, and the default |
| `shared-repo` | two rows share one implementation repository, such as a frontend in the backend repository's `web/` | not yet |
| `monorepo` | the implementation lives in the hora repository | not yet |

The two later values are in the format now so that a file written today stays valid when hora-core learns them.

---

## `.hora/stack/resolved.json`

`hora-core resolve` writes this file, and nothing else does. Git ignores it. Every hora skill reads the stack from here, and only `resolve` reads `docs/stack/README.md` and the declarations. [`hora-stack-resolved.schema.json`](./schemas/hora-stack-resolved.schema.json) describes it.

| Field | Meaning |
|---|---|
| `horaCore` | the hora-core version that wrote the file |
| `stack` | `hora.stack.json` as read, or with `source` `installed-origins` when the file is absent: every installed origin, `multi-repo`, and the backend origin's `defaultProtocol` |
| `packages` | every installed `@openreachtech` package with its version and its declared `kind`, or `null` without a declaration. A feature file's `scope:` line copies the versions from here, once |
| `origins` | every origin, with its declaration fields, the row of `docs/stack/README.md` that names it, and the path of each handbook page |
| `skills.anyRow` | skills every row may match: language-free principles skills, packages without a declaration, and the project's own skills |
| `skills.byOrigin` | per origin, its package's skills, every skill of a `language` package that declares the origin's `language`, the protocol skills whose mark it serves or consumes, and the principles skills marked with its language |

**A row of `docs/stack/README.md` wins over a declaration of the same origin**, cell by cell, and a row with no declaration still makes an origin, so a project with only `docs/stack/` passes the start check. **A page under `docs/stack/` wins over the package's page at the same path**, file by file. Existing projects keep their whole `docs/stack/` as overrides, and new projects run on the packages' pages alone.

`resolve` runs at the start of every hora skill a person calls. It writes to a temporary file and renames it, so a session running at the same time never reads half a file, and it leaves the file untouched when the content has not changed. When another run changed the file in the meantime, it stops and leaves that result in place, and running it again resolves the stack from what is installed now. When a check fails, it stops with the reason and leaves the previous file in place.

A parent directory's `node_modules/@openreachtech` that answers `EACCES` is skipped, as Node resolution skips it, and `resolve` prints a warning that names the directory. A package installed only there is left out of the file. **Any other error reading a scope still stops `resolve`**, and so does the project's own `node_modules/@openreachtech` when it cannot be read.

---

## Protocol IDs

An ID is a name and a major version. The protocol pack is `@openreachtech/hora-skills-protocols`.

| ID | What it covers |
|---|---|
| `graphql@1` | GraphQL APIs |
| `rest@1` | REST APIs, both the side that answers and the side that calls an external service |
| `action-call@1` | one `POST` endpoint that takes an action name and its arguments |
| `json-rpc@1` | JSON-RPC 2.0, reserved by name |
