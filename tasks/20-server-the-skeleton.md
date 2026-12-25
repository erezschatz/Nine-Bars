# Server: the skeleton

## Context

From the server track of Build Spec v4 §11 (`git show ca290be:docs/nine-bars-build-spec-v4.md`), put back in the plan by the developer on 2026-12-24 (`tasks/the-server-track-is-back-in-the-plan.md`). It runs alongside the phone steps and needs none of them.

A standalone Node program in `server/`, TypeScript and SQLite (`docs/SPEC.md`, *Architecture*, §10). It runs on the developer's Mac; Atrium comes later. The gate's configuration learns that `server/` and `stats/` hold source and tests.

**Promise** — There is a server the stats pages and the scored games can live on, started with one command.

**Acceptance**

- [ ] One command starts the server, and the developer opens its first page in a desktop browser
- [ ] The server makes its database on first start, and stopping and starting it loses nothing
- [ ] The server calls the engine as it is, from source
- [ ] A change under `server/` or `stats/` with no test, doc line or task record is refused by the gate
- [ ] The agent asks MLB for all players' season stats in one call, and writes here whether it answers; the later steps depend on it
