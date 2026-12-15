# A record past its budget

**A record under `.hora/` has a budget of 64 KB.** The figure is its own, never the limit a local hook on some machine puts on a committed file, and this line is the one place to change it.

**`.hora/questions/<version>/open.md` continues in `open-2.md`, then `open-3.md`.** A file past the budget takes no new question and keeps every one it holds, where an answer still marks it resolved. `Q<n>` keeps counting across the files, and a skill that reads `open.md` reads every one of them, in order.

**A feature file stays one file.** `/hora-build` resumes from its boxes and `/hora-plan` reads its marks in place, so a second file would split what they read. One past the budget is named in the closing report's `Needs you` block (`structure.md`, "The closing report"), and a person decides what to cut.
