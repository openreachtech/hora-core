## Q7. F3 stores the access token as issued
<!-- spec: sign-in -->
<!-- blocking: no -->
<!-- category: audit-finding -->

The checkpoint 8 audit reports F3, an access token stored as issued. Storing its
digest instead changes the storage the approved spec states, so a person
decides whether to live with it or to change the spec.

- [x] resolved
      The product owner accepted F3 in this session, with a copy of the token
      table opening every session still inside its 15 minutes in front of them.
