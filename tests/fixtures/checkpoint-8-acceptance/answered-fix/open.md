## Q7. F3 stores the access token as issued
<!-- spec: sign-in -->
<!-- blocking: no -->
<!-- category: audit-finding -->

The checkpoint 8 audit reports F3, an access token stored as issued. Storing its
digest instead changes the storage the approved spec states, so a person
decides whether to live with it or to change the spec.

- [x] resolved
      The product owner declined to live with F3 and changed the spec to store
      the token's digest. The fix follows, then the scoped re-audit.
