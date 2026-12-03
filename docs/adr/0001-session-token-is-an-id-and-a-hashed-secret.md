# A session token is an ID and a secret, and only the secret's hash is stored

The session cookie holds two random values: an ID that finds the row and a secret that proves the token. The database stores only the secret's SHA-256, compared in constant time, so a database leak holds no usable token and the comparison leaks no timing (#33 AC4). Sign-out checks the secret too, so knowing a session's ID isn't enough to end it.

## Considered Options

- **Store the token as is.** Simpler, but a leaked table is a table of live sessions.
- **A signed, stateless token (JWT).** No row to look up, but a session can't be revoked before it expires, and sign-out has to end it at once.

## Consequences

Changing the format invalidates every open session: everyone signs in again.
