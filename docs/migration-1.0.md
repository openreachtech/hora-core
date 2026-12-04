<!-- 日本語版: [migration-1.0.ja.md](./migration-1.0.ja.md)。片方を直したら、同じコミットでもう片方も直してください -->

# Migrating to 1.0.0

*[日本語](./migration-1.0.ja.md)*

A project that already runs on hora-core 0.x moves to 1.0.0 in seven steps. **Nothing in `specs/` changes, and neither do the records `.hora/` keeps of past runs.** Each step says what to do and what stops when it is skipped, and the last section checks the result with two commands.

---

## What 1.0.0 changes

Hora Kit now reads the stack from the packages the project has installed. **`hora-core resolve` runs at the start of every hora skill a person calls, and it writes `.hora/stack/resolved.json`.** Every skill reads the stack from that file. When a check fails, `resolve` stops with the reason and leaves the previous file in place, so a broken setup shows before any work begins.

hora-core also ships `/hora-setup` itself now.

---

## The steps

### 1. Delete the project's own `/hora-setup`

**Before you delete anything, copy any change made under `kit/skills/hora-setup/` or `.claude/skills/hora-setup/` to a copy of your own outside both, because this step deletes the first, and step 3's run or any later `hora-core uninstall` deletes the second.** Then delete `kit/skills/hora-setup/` from the hora repository, before the install step. **A project copy takes the place of the shipped skill, so the shipped `/hora-setup` never runs while the copy exists.** `resolve` does not stop on it. It prints a warning that names the path.

`hora-core install` removes whatever is named after a skill it distributes before it copies the kit, so the stale `.claude/skills/hora-setup` is replaced by the shipped skill on the run of step 3. `hora-core uninstall` removes the same entries and copies nothing back, so it deletes a `.claude/skills/hora-setup` the project wrote as well, not only the one hora-core installed. A project that has no `kit/skills/hora-setup/` and never edited `.claude/skills/hora-setup/` has nothing to do here.

### 2. Raise the add-ons and the origin packages

An add-on whose `horaKit` range ends below 1.0.0, such as `>=0.10.0 <1.0.0`, must be raised to a release of that add-on that accepts 1.0.0. Raise its version in `package.json` before the install step, in the same edit that raises `@openreachtech/hora`. **The add-on's installer runs in the project's `postinstall`, checks the range against the installed hora-core, and installs nothing when it is outside.**

A skills package that carries a `kit/hora-package.json` is checked by `resolve` instead, and `resolve` stops with `requires hora-core <range>, and this is 1.0.0`. Its range is read as comparators, such as `>=1.0.0 <2.0.0`, and a caret range is a range it cannot read.

In the same edit, raise each origin package to a release that declares its origin in `kit/hora-package.json`, `@openreachtech/hora-skills-ort-renchan` to `0.7.0` or later and `@openreachtech/hora-skills-ort-furo` to `0.10.0` or later. **An older release declares no origin, so the origin comes only from its row of `docs/stack/README.md`, with no template and no default protocol.** `/hora-setup` then treats the row as one that adopts an existing repository, and when that origin is the backend and there is no `hora.stack.json`, the stack has no default protocol, which `/hora-spec-backend` stops on.

### 3. Raise the package and run the installers again

Set `@openreachtech/hora` to `1.0.0` in `package.json`, beside the versions step 2 raised, and run `npm install` with no arguments, which re-runs the project's `postinstall`. Each installer records the version it last ran for, and `resolve` stops on a package whose version differs, with a message that names the installer to run again.

Naming the package on the command line, as in `npm install @openreachtech/hora@1.0.0`, does not re-run `postinstall`. Follow it with the command that runs every installer, the origin packages' included, which is `npm run hora:init` in a project made from the boilerplate and whatever the project's own `postinstall` runs otherwise.

### 4. Ignore `.hora/stack/`

Add this line to `.gitignore`:

```gitignore
.hora/stack/
```

`resolved.json` is rebuilt on every run, and it is written through a temporary file beside it, so the directory is what to ignore. **hora-core never edits `.gitignore`.**

A project with its own init script may end it with `hora-core resolve`, so that a failed check shows at install time instead of at the first skill. This is optional, because every skill runs `resolve` anyway, and it belongs only where the installed hora-core has the command. `hora-core help` lists the commands it has.

### 5. Keep or drop `hora.stack.json`

The file is optional now. **Without it, every installed origin counts as selected, the layout is `multi-repo`, and the default protocol is the backend origin's.** Each origin has a default protocol of its own, which the origin package declares, and the stack takes the one of the backend.

Three things need the file. A project that installs more than one backend origin must keep it, because `resolve` stops with `More than one backend origin is installed` and asks for the one to use. A project that selects fewer origins than it has installed must keep it too. So must a project whose backend's default protocol is not one every frontend consumes, because without the file `resolve` stops with `<protocol> is not consumed by <origin>, a frontend`, and the file lets it name a `defaultProtocol` they all consume.

A file you keep must hold all six keys: `schemaVersion`, `topology`, `backend`, `frontends`, `defaultProtocol` and `layout`. `resolve` stops on a missing key, on a name that is not an installed origin, and on a `defaultProtocol` the backend does not serve or a frontend does not consume. It checks protocols only for origins a package declares, so an origin that only a row of `docs/stack/` names is never stopped on them. [`stack-formats.md`](./stack-formats.md) has every field.

### 6. Leave `docs/stack/` as the project's own overrides

`docs/stack/` stays the project's own document, and the origin packages now carry the handbook it used to hold. Two things in it still win over a package. **A page under `docs/stack/` replaces the package's page at the same path, file by file**, and the `Role` and `Boilerplate` cells of a row in its `README.md` replace the declared role and template repository.

A row for an origin no package declares still makes an origin, so a project that keeps only `docs/stack/` still passes the start check. **Such a row gets no template and no default protocol.** `/hora-setup` adopts an existing repository for it, so the spec's repository layout must give the row a `Directory`. When the row is the backend's and there is no `hora.stack.json`, the stack also has no default protocol, which `/hora-spec-backend` stops on. A `Directory` settles `/hora-setup` only, and raising the origin package as step 2 says settles both. Delete the pages that repeat what the package says, if you want the package's wording to apply, and keep the ones where the project differs.

### 7. Install the protocol pack when you list installers by hand

A project whose `hora:init` script lists the installers one by one should add `hora-skills-protocols install` once `@openreachtech/hora-skills-protocols` is installed, and then run `npm run hora:init` again. An origin package lists the pack as a peer, so npm installs it at the top of `node_modules` whether or not the script mentions it.

**The line matters once the pack carries skills.** `resolve` checks a package's installer only when the package has skills to place, and the pack's `1.0.0` release carries none, so `resolve` does not stop on the missing line today. On a release of the pack that carries skills, `resolve` stops with `@openreachtech/hora-skills-protocols is installed but not equipped`, and the message names the installer to add. A script that finds the packages by name, with a loop over `node_modules/@openreachtech/hora-skills-*`, needs no change.

---

## Check the result

If step 4 or step 7 changed the init script, run it first. Then run this at the root of the hora repository:

```sh
npx --no hora-core resolve
```

It exits with zero and prints `Wrote .hora/stack/resolved.json`, or `.hora/stack/resolved.json is up to date` on a second run. Any other exit prints the reasons, and the previous file stays in place.

**A zero exit is not enough, because `resolve` also succeeds when it finds no origin, and then writes an empty `origins`.** It takes an origin from each installed package that declares one and from each row of `docs/stack/README.md`, so the list is empty only when neither exists. A row keeps its origin on the list even when its package was never raised as step 2 says, so a name on the list does not prove that the package is current. List the origins it found with this command.

```sh
node -p "require('./.hora/stack/resolved.json').origins.map(it => it.name).join('\n')"
```

Every origin the project builds on must be on that list, the backend and each frontend. `/hora` checks this list and `/hora-setup` before it decides anything else. It stops when the list is empty, and it stops when `.claude/skills/hora-setup/` is missing, which the run of step 3 places.

---

## Where to go next

| Question | Destination |
|---|---|
| what `hora.stack.json` and `kit/hora-package.json` hold | [`stack-formats.md`](./stack-formats.md) |
| how an add-on declares the Hora Kit it is built for | [`addons.md`](./addons.md) |
| what `/hora-setup` does | [`commands.md`](./commands.md) |
