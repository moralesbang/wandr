# Failed sign-ins are throttled by email, in the API's memory

After 5 failed sign-ins for one email within a fixed 15-minute window, sign-in answers 429 until the window ends, even with the right password. The key is the normalized email, not the user, so the throttle doesn't reveal whether an account exists. The counter lives in the API process because Railway runs a single replica; a deploy resets it.

## Considered Options

- **Key by IP.** Doesn't stop a spread-out attack on one account, and punishes shared networks.
- **A shared store (Redis, Postgres).** Survives deploys and replicas, but adds a service the MVP doesn't need yet.

## Consequences

Anyone can lock a known address out 15 minutes at a time; accepted for the MVP. A second replica breaks the throttle: move the counter to a shared store before scaling out.
