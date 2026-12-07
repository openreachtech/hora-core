# Check the spec against the resolved stack

Read `.hora/stack/resolved.json`.

1. For every repository row, find its `Origin` in `origins[].name`. Require `stack.backend`, `stack.frontends` membership, or no `role`.
2. If an origin's `serves` and `consumes` are both empty and its `defaultProtocol` is `null`, its protocols are undeclared. Record `protocols not declared for <origin>` in the closing report and skip only that row's protocol check.
3. For each API server, use its ID or `stack.defaultProtocol` if defaulted. Skip servers marked as having no API protocol. Match a legacy name case-insensitively to the part before `@` in backend `serves`. Use it only if exactly one ID matches.
4. Check each API server's protocol against the backend origin's `serves` and the `consumes` of every consuming row in `consumer`. Skip undeclared rows.

If the origin is ineligible, a legacy name has no match or several, a needed default is `null`, or the protocol is missing from `serves` or missing from a consuming row's `consumes`, stop and ask (`contradiction`, `blocking: yes`). Ask for a protocol only if the needed default is `null`. For an unsupported protocol, ask whether to change the server's protocol or the stack. For an ineligible origin, ask whether to change the row's origin or the stack. Write no contracts or tasks until resolved. Never edit the stack files here.
