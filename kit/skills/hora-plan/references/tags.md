# Reading a version's tag when `ls-remote` fails

**`git ls-remote --tags origin` fails for two reasons, and only one of them is a stop.** A remote that exists and cannot be read stops the run. A local repository with no `origin` has no remote to read, and `git remote get-url origin` tells the two apart (`../../hora/references/no-origin.md`).

```bash
git remote get-url origin   # 0 = origin exists and could not be read: stop
git tag -l <version>        # where it exits 2: empty = unreleased, the version = released
```

**With no `origin`, nothing was ever pushed, so the local tags are the record.**
