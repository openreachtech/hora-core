# Read the server's protocol rules

Match the equipped protocol pack skill for the server's resolved protocol ID via `../../hora/references/structure.md` ("How the match is made"). Read it for operation kinds and contract format.

For each rule the skill lacks, or if no skill matches, read the backend origin's `origins[].pages.artifacts` page from `.hora/stack/resolved.json`. Stop and ask only if neither supplies that rule.

Name the contract `.hora/contracts/<version>/<server>.<ext>` using the spec's server name. Use `.md` for `action-call@1` and `rest@1`. For other protocols, keep the format and extension their guidance specifies.
