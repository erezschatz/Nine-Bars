# Server: the skeleton

## Context

From the server track of Build Spec v4 §11 (`git show ca290be:docs/nine-bars-build-spec-v4.md`), put back in the plan by the developer on 2026-12-24 (`tasks/the-server-track-is-back-in-the-plan.md`). It runs alongside the phone steps and needs none of them.

A chamber of Atrium in `server/`, TypeScript and SQLite (`docs/SPEC.md`, *Architecture*, §10; the decision below). It runs on the developer's Mac, in the host that already runs their other chamber. The gate's configuration learns that `server/` and `stats/` hold source and tests.

What Atrium asks of a chamber is in its own repository: `docs/SPEC.md`, *What a chamber is* and *What Atrium gives a chamber*, and `src/api.ts`. Read there on 2026-12-25, to be checked when this is built:

- The package's name gives its address: `nine-bars` is at `nine-bars.atrium.localhost`.
- The host's install is the only one a chamber's folder has, while `engine/` and `phone/` are installed by this repository's own. So `server/` is not listed in this repository's `pnpm-workspace.yaml`.
- `atrium dev` starts again when a file in the chamber's folder changes. `engine/` and `stats/` are outside it.
- Atrium needs Node 26; the engine's floor stays as it is.

**Promise** — There is a server the stats pages and the scored games can live on, started with one command.

**Acceptance**

- [ ] One command in the host's folder starts Atrium with the server in it, and the developer opens its first page in a desktop browser
- [ ] `pnpm test` in this repository runs the server's tests where there is no Atrium on the machine
- [ ] The server makes its database on first start, and stopping and starting it loses nothing
- [ ] The server calls the engine as it is, from source
- [ ] A change under `server/` or `stats/` with no test, doc line or task record is refused by the gate
- [ ] The agent asks MLB for all players' season stats in one call, and writes here whether it answers; the later steps depend on it

## Decisions

### 2026-12-25 · The server is a chamber of Atrium from its first step

**Decision** — `server/` is a package named `nine-bars` that Atrium imports and runs. Atrium has the web server, the login, the settings, the data folder, and the start and stop. One file speaks to Atrium; the rest is plain Node, and its tests run without Atrium. The server has no way to run by itself. The developer decided this.
**Rejected** — A standalone Node program mounted in Atrium later, as decided at the kickoff. A server that runs both ways, which is a second way of starting, logging in and finding its data to keep working.
**Why** — The kickoff's reason is gone: Atrium runs on Node now, its API for chambers is built, and one app of the developer's already runs as one. Written this way at the start, nothing is moved later. Atrium is still in its first phase, so what may change in it is kept to one file. What it does not have yet is not needed here: a login for the phone and a way for the phone to reach it (task `24`), and a machine that is always on (task `22`).
Supersedes: D8
