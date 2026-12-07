# Check the spec against the resolved stack

Read `.hora/stack/resolved.json` and the resolved spec's repository and server tables.

1. For every repository row, find its `Origin` in `origins[].name`.
2. If an origin's `serves` and `consumes` are both empty and its `defaultProtocol` is `null`, its protocols are undeclared. Record `protocols not declared for <origin>` in the closing report and skip only that row's protocol check.
3. For each API server, read its protocol ID, or `stack.defaultProtocol` if left at default. Skip servers explicitly marked as having no API protocol.
4. Check each API server's protocol against the backend origin's `serves` and the `consumes` of every consuming row in `consumer`, except undeclared rows. External consumers have no row to check.

If an origin is absent, the protocol is `null` and a checked row needs it, or the protocol is missing from `serves` or missing from a consuming row's `consumes`, stop and ask (`contradiction`, `blocking: yes`). Name the mismatch. Ask for an explicit protocol if the default is `null`. Otherwise ask whether the spec or installed stack should change. Write no contracts or tasks until resolved. Never edit `hora.stack.json` or `resolved.json` here.
