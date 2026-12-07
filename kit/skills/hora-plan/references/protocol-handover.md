# Read the server's protocol rules

For each API server, match the equipped protocol pack skill for its protocol by description as `../../hora/references/structure.md` ("How the match is made") directs. Read that skill for the valid operation kinds and contract format.

If no equipped skill covers the protocol, use the page that `origins[].pages.artifacts` points to for the backend origin in `.hora/stack/resolved.json`. Stop and ask if neither source supplies the rules you need.

Name each required contract `.hora/contracts/<version>/<server>.<ext>` using the server name from the spec. Use `.md` for `action-call@1` and `rest@1`. For other protocols, take the extension from the applicable guidance.
