# A repository without `origin`

**A local repository with no `origin` and a remote that cannot be read both make `git fetch origin` exit `128`, so the exit code alone cannot tell them apart.** `git remote get-url origin` can: it exits `2` where no `origin` is configured, and `0` where one is.

**Step 0 of `../SKILL.md` asks it of each repository before fetching.**

| `git remote get-url origin` | Step 0 |
|---|---|
| exits `2` | skip that repository's fetch, and every check of step 0 that reads its `origin/`, and name it once in the closing report as a repository with no `origin` |
| exits `0`, and the fetch fails | **stop.** The remote exists and could not be read. Report the exit code and the remote |
