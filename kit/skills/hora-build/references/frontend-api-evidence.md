# Frontend API evidence

## Two local launch targets

Use the stack handbook for the launch mechanism. Record which local target, command and endpoint each check uses.

- **Stub-only launch target.** Serve the checkpoint 4 contract with a resolver source that cannot load the actual implementation, even after checkpoint 6 adds it. Use this target for the checkpoint 14 client checks and the checkpoint 15 responsive checks. A stub selected by configuration in the actual server's process meets it when that configuration is set at launch, the process cannot switch to the actual implementation while it runs, and the sentinel check below tells the two targets apart.
- **Actual launch target.** Run the local actual API and its backing services for checkpoint 16. For the browser journey, the operations it exercises must reach their actual implementations. Reuse the local stack already needed at 16. Use existing local launch mechanisms and preserve normal resolver precedence, protected configuration and production routing.

Prove the targets differ with the same operation implemented on both sides and returning distinct sentinels. For example, expect `stub-note` from the isolated stub and `actual-note` from the actual API with local fixture data. Record the expected and observed value for each target as it is used. The actual target need not run at checkpoint 14. If the stub-only target returns the actual sentinel, an unexpected value or no verifiable result, leave checkpoint 14 `[ ]`. A matching schema or an HTTP success alone cannot identify which implementation answered.

## Browser submission against the actual API

The main session checks this evidence at checkpoint 16 for each applicable frontend row. Keep the checkpoint 15 narrow and wide layout checks on the stub. For a row with an API-backed form, type a known nonempty value into the app's real component, submit it in the browser, and verify the submitted input and the expected actual API outcome. Keep unit tests with component doubles for their own assertions. A passing double test does not establish the browser result. For a read-only row, drive its actual read in the browser and record why submission does not apply.

For flows that depend on same-origin routing, verify the relative client endpoint and its local proxy route together. Match the browser-observed request URL to the page's same origin (scheme, host and port), and verify the request reaches the actual API through that route. For sign-in, reload the protected page after a successful sign-in and verify an authenticated read from the actual API after reload. For a flow that writes data, reload and verify the saved result from the API. Record the operation, origin, input assertion and result without recording secrets or credentials.

If any required evidence fails or is missing, leave checkpoint 16 `[ ]`, name the failed check and repeat it after the fix. If the required environment is unavailable, raise a `lacked-environment` question and leave the checkpoint open. This evidence feeds later acceptance, which follows its own human approval rules.
