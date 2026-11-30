# Decisions — Workspace

Entries `DEC-WS-*`, in the format of the [README](README.md#entries).

### DEC-WS-001 — The image builds the SPA with Vite alone

`Dockerfile`

Railway builds the image only once CI's checks have passed on `main` (architecture §12), and CI has already typechecked and tested the SPA. The image runs `vite build` instead of the workspace's `build` script, which would run the type check again.

### DEC-WS-002 — One Compose stack serves every checkout

`docker-compose.yml`

Compose names a project after its folder unless told otherwise, so each worktree would start its own Postgres and bucket on the same ports. The project is named `wandr`, and every checkout and worktree shares one stack, database and buckets. The test database's init script is inline for the same reason: a bind-mounted file resolves to a different host path in each worktree, and compose would recreate `postgres` whenever another checkout ran `bun run services`.
