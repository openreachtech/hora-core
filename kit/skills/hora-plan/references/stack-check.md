# Check the spec against the resolved stack

Read `.hora/stack/resolved.json` and the resolved spec's `Repository layout` and `Servers` tables. The spec chooses the origin of each row and the protocol of each server. The resolved stack tells you whether those choices are supported.

1. For every repository row, find its `Origin` in `origins[].name`. Use the origin of the backend row in the spec for the server checks below.
2. For each API server, read the protocol ID from its `protocol` cell. If the cell leaves it at the default, use `stack.defaultProtocol`. Skip a server explicitly marked as having no API protocol, such as a worker.
3. Check that each API server's protocol is in the backend origin's `serves` and in the `consumes` of every consuming row named in the server's `consumer` cell. Check only `serves` for a consumer outside the spec's repository layout.

If an origin is absent, the server's protocol resolves to `null`, or a protocol is missing from `serves` or missing from a consuming row's `consumes`, stop and ask (`contradiction`, `blocking: yes`). Identify the row or server and the unsupported origin or protocol. Ask for an explicit protocol if the default is `null`; otherwise ask whether the spec or the installed stack should change. Do not write contracts or tasks until the mismatch is resolved. Never edit `hora.stack.json` or `resolved.json` here.
