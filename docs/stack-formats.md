<!-- 日本語版: [stack-formats.ja.md](./stack-formats.ja.md) — 片方を直したら、同じコミットでもう片方も直してください -->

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
| `defaultProtocol` | `origin` | the protocol a project without `hora.stack.json` gets, one of `serves` for a backend or of `consumes` for a frontend. Left out, the first entry of that list |
| `template` | `origin` | `{ repository, tags }` of the implementation template, or `null` when the origin only adopts an existing repository |
| `requires` | `origin` | `datastores` the origin needs and how it runs `jobs` |
| `protocols` | `protocol` | every protocol the pack knows, including ones it has no skill for yet |
| `skillProtocols` | `protocol` | the protocol each skill belongs to |
| `skillLanguages` | `principles` | the language each skill is written for, or `any` |

**The build refuses a skill that `skillProtocols` or `skillLanguages` leaves out.** A missing mark would otherwise let a JavaScript skill reach a Python row without anyone noticing.

### Peers

An origin package lists the language and protocol packs it needs in `peerDependencies`. npm installs peers at the top of `node_modules`, where the install scripts find them.

- **Publish a peer before any package that names it.** `npm install` stops on a peer that is not on the registry.
- **Write peer ranges wide**, such as `>=0.2.0 <1.0.0`, or `>=1.0.0 <2.0.0` for a pack that starts at 1.0.0. With a caret range on a 0.x pack, every minor of the pack forces a release of every origin, and a pair whose ranges do not overlap stops `npm install` with `ERESOLVE`.
- **Never mark a peer optional, and never list it in `dependencies`.** npm does not install an optional peer, and a dependency lands nested where the install scripts do not look. The build refuses both.

---

## `hora.stack.json`

A project keeps the file at the root of its hora repository. **It decides only what the project installs.** Which origin each row uses, and which protocol each server speaks, stay in the spec, and `/hora-plan` stops when the two disagree. A person or a tool that generates the project writes the file. No hora skill rewrites it.

| Field | Meaning |
|---|---|
| `topology` | `spa`: one backend origin serves one or more frontend origins |
| `backend` | the backend origin name |
| `frontends` | the frontend origin names, at least one |
| `defaultProtocol` | the protocol a new server gets when the spec names none |
| `layout` | how the implementation repositories are laid out (below) |

**`defaultProtocol` must be in the backend's `serves` and in every frontend's `consumes`.** The schema cannot see the declarations, so `resolve` checks it and stops with the reason. A project without `hora.stack.json` installs every origin it has, uses `multi-repo`, and takes the backend origin's `defaultProtocol`.

### Layout values

| Value | Shape | Supported by hora-core |
|---|---|---|
| `multi-repo` | one implementation repository per row | yes, and the default |
| `shared-repo` | two rows share one implementation repository, such as a frontend in the backend repository's `web/` | not yet |
| `monorepo` | the implementation lives in the hora repository | not yet |

The two later values are in the format now so that a file written today stays valid when hora-core learns them.

---

## Protocol IDs

An ID is a name and a major version. The protocol pack is `@openreachtech/hora-skills-protocols`.

| ID | What it covers |
|---|---|
| `graphql@1` | GraphQL APIs |
| `rest@1` | REST APIs, both the side that answers and the side that calls an external service |
| `action-call@1` | one `POST` endpoint that takes an action name and its arguments |
| `json-rpc@1` | JSON-RPC 2.0, reserved by name |
