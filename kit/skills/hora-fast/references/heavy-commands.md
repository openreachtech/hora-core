# Heavy commands, one at a time

**Every heavy command this skill starts goes through `../scripts/run-heavy.mjs`, which runs one at a time across the machine, first come, first served.** Every test run counts, step 8 of `/hora-build`'s "Running one checkpoint" and the unit suites of `/hora-accept` included. So do every dependency install, a whole-row type-check, and bringing up the local end-to-end stack. Linting a checkpoint's own files stays out.

**Outside `/hora-fast`, only the unit suites of `/hora-accept` go through it** (`../../hora-accept/SKILL.md`, step 2), whether `/hora`, `/hora-build` or a person started the run. There a refusal of a command and of its parts stops nothing, a `null` figure included: the suite runs without the script, and the record says why. **A refusal is exit 78 with a `lacked-environment:` line in the output.** A 78 without that line is the command's own.

```
cd <repository or worktree> && node <the directory of /hora-fast>/scripts/run-heavy.mjs \
    --output <file> [--worker-memory <MB>] -- <command>
```

| | |
|---|---|
| `--output` | the file the command's output is written to as it is produced. Its head holds the launch's configuration, and the processes holding the most memory open and close it. Read it whole |
| `--worker-memory` | the resident peak of one jest worker that the row's origin page in `resolved.json` declares (under `/hora-fast`, ask when it is `null`). The script recycles a worker whose heap passes a quarter of it after a file, caps each worker's heap at it plus that quarter so the next file still fits, divides the available memory, less a quarter for the jest parent, by that cap for the worker count, and hands the count to any runner as `HORA_MAX_WORKERS`, set only inside the launched command, so a runner's flag reads it there: `-- sh -c '<runner> --workers="$HORA_MAX_WORKERS" ...'` |
| jest | started as `npx jest`, never with `--runInBand`, which the script refuses, or as `npm test` where the package's test script runs jest, so the script can add its worker flags. Without `--worker-memory` the script refuses it with exit 78, a `lacked-environment` question naming the missing figure. It refuses `npm test` the same way unless the test script's last command starts jest plainly, with no worker flags of its own and `NODE_OPTIONS` extended rather than replaced. It reads every script npm runs for it, the `pre` and `post` scripts, a nested `npm run` and the workspaces `-w` selects included, refuses npm's `node-options` config that drops the heap cap, and refuses what it cannot read. The script ends whatever jest leaves running. **A refused test command goes through in parts**: read what it runs, and keep its order, its environment and its stop at the first failure. Run each setup as a command of its own, then each jest as `npx jest` with the arguments it had, less its worker flags. One it runs in band or with one worker may need that order, so start that one unchanged as `-- sh -c '<that command>'`, which only queues it: what it leaves running holds the queue unless it was killed |
| the exit code | the command's own. A command killed by a signal exits with 128 plus the signal, and the output's last line names the signal. That is `/hora-build` step 8's run that dies, and the output's head and snapshots name the configuration it died under |

**A command holds the queue until every process it started has ended**, a backgrounded one included, so a process meant to outlive the command is started outside the script. What a killed command leaves running, the script ends, and the output says so. A process that leaves the command's process group, as a daemon does, no longer holds it.

The script prints which command holds the queue, its PID and since when, while a command waits. Run it in the background as any long command. **Never stop the holder to get ahead of it.**
