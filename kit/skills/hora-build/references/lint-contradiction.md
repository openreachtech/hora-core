# Two lint rules that contradict each other

Rarely, two lint rules conflict outright: fixing one trips the other, with no code satisfying both. This is a defect in that repository's own lint config (**never the outer root's**).

**Once "A lint rule contradiction" of `../SKILL.md` calls it a loop:**

1. **If a wing or equipped convention for this row sets a suppression rule (such as a line-level ignore), follow it** and re-run lint.
2. **On a JS row**, pick the rule lowest on the protection order below, cut `adhoc/<rule-name>-in-<filename>`, add a file-scoped override in **that repository's own lint config**, merge it, report `eslint-exception` (`blocking: no`, **fail-loud**), reset retries, and run lint again.
3. **On any other row with no suppression convention**, record the conflicting rules as a `contradiction` question (`blocking: yes`) and stop the loop.

**Which rule gets disabled follows a fixed protection order, most-protected first:**

```
1. no-restricted-syntax                         (never disable this over the others)
2. any other no-restricted-*                    (no-restricted-imports, and the like)
3. any rule that is neither no-restricted-* nor @stylistic/*
4. @stylistic/* (formatting only)               (disable this first, given the choice)
```

**When more than one distinct rule lands on the same, lowest tier, break the tie mechanically, in this order:** prefer the rule with no configurable options; then the one with fewer; then whichever name sorts first alphabetically. **Never leave this to judgment** — a reader of an existing `adhoc/` override can only tell whether the right rule was disabled if the same fixed order always produces the same answer.

**One override is one self-contained block, a `// TODO:` comment directly above it, never merged into another block:**

```js
// TODO: Kick out this block after resolved the issue.
{
  files: [
    '<filename>',
  ],
  rules: {
    '@stylistic/xxxx': 'off',
  },
},
```

Keeping every `adhoc/` override in its own block is what makes it possible to find and remove later.
