# Heavy commands, one at a time

**Every heavy command this skill starts goes through `../scripts/run-heavy.mjs`, which runs one at a time across the machine, first come, first served.** That covers every test run, including step 8 of `/hora-build`'s "Running one checkpoint" and the unit suites of `/hora-accept`'s gate run and sweep, every dependency install, a whole-row type-check, and bringing up the local end-to-end stack. ESLint on a checkpoint's own files stays out. `/hora-build` and `/hora-accept` run unchanged under `/hora`, so this rule lives here.

```
cd <repository or worktree> && node <this skill's directory>/scripts/run-heavy.mjs \
    --output <file> [--worker-memory <MB>] -- <command>
```

| | |
|---|---|
| `--output` | the file the command's output is written to as it is produced, with the launch's configuration at its head and the processes holding the most memory at its start and end. Read it whole |
| `--worker-memory` | the per-worker memory the stack handbook declares for the row's origin (`docs/stack/origins/<origin>.md`). The script works out the worker count from it, caps each worker's heap with it, and hands the count to any runner as `HORA_MAX_WORKERS` |
| jest | started as `npx jest`, so the script can add its worker flags. Without `--worker-memory` the script refuses it with exit 78: a `lacked-environment` question naming the missing figure |
| the exit code | the command's own. One killed by a signal exits with 128 plus the signal, named on the output's last line: `/hora-build` step 8's run that dies, and the output's head and snapshots are the configuration it died under |

**A command that waits is not stuck.** The script prints which command holds the queue, its PID and since when. Run it in the background as any long command, and never stop the holder to get ahead of it.
