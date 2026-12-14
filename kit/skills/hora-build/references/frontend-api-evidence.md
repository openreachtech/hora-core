# Frontend API evidence

## Two local launch targets

Use the stack handbook for the launch mechanism. Record the local target, command and endpoint each check uses.

- **Stub-only launch target.** Serve the checkpoint 4 contract from a source that cannot reach the actual implementation, even after checkpoint 6 adds it. A stub the actual server's process selects by launch configuration counts, where it cannot switch while running and the sentinel check below tells them apart. Use it for the checkpoint 14 client checks and the checkpoint 15 responsive checks.
- **Actual launch target.** Run the local actual API and its backing services for checkpoint 16, so the operations the browser journey exercises reach their actual implementations. Use existing local launch mechanisms and keep normal resolver precedence, protected configuration and production routing.

Prove the targets differ with the same operation implemented on both sides and returning distinct sentinels. For example, expect `stub-note` from the stub and `actual-note` from the actual API. Record each target's expected and observed value as it is used. The actual target need not run at checkpoint 14. If the stub-only target returns the actual sentinel, an unexpected value or no verifiable result, leave checkpoint 14 `[ ]`. A matching schema or an HTTP success alone cannot identify which implementation answered.

## Browser submission against the actual API

The main session checks this evidence at checkpoint 16 for each applicable frontend row. Keep the checkpoint 15 narrow and wide layout checks on the stub. For a row with an API-backed form, type a known nonempty value into the app's real component, submit it in the browser, and verify the submitted input and the expected actual API outcome. A passing unit test with component doubles does not establish the browser result. For a read-only row, drive its actual read in the browser and record why submission does not apply.

For flows that depend on same-origin routing, verify the relative client endpoint and its local proxy route together. Match the browser-observed request URL to the page's same origin (scheme, host and port), and verify the request reaches the actual API through that route. For sign-in, reload the protected page after a successful sign-in and verify an authenticated read from the actual API after reload. For a flow that writes data, reload and verify the saved result from the API. Record the operation, origin, input assertion and result without recording secrets or credentials.

If any required evidence fails or is missing, leave checkpoint 16 `[ ]`, name the failed check and repeat it after the fix. If the required environment is unavailable, raise a `lacked-environment` question and leave the checkpoint open. This evidence feeds later acceptance, which follows its own human approval rules.
