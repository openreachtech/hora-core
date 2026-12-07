# Check the spec against the resolved stack

Read `.hora/stack/resolved.json`.

1. For every repository row, find its `Origin` in `origins[].name`. Require `stack.backend`, a `stack.frontends` entry, or no `role`.
2. If an origin's `serves` and `consumes` are both empty and its `defaultProtocol` is `null`, it is undeclared. Record `protocols not declared for <origin>` in the report and, for an undeclared consumer, skip only that row's protocol check.
3. If the backend is undeclared, skip all protocol checks for its servers, including legacy names. Skip servers with no API protocol. Otherwise take the stated ID or `stack.defaultProtocol`. Match a legacy name case-insensitively to the part before `@` in `serves` and use it if exactly one ID matches.
4. Check each API server's protocol against the backend origin's `serves` and the `consumes` of every consuming row in `consumer`.

If an origin is ineligible, a legacy name has no match or several, a needed `null` default, or a protocol missing from `serves` or missing from a consuming row's `consumes`, stop and ask (`contradiction`, `blocking: yes`). Ask for a protocol only if the needed default is `null`. For an unsupported protocol, ask whether to change the server's protocol or the stack. For an ineligible origin, ask which origin to use. Write no contracts or tasks until resolved. Never edit stack files.
