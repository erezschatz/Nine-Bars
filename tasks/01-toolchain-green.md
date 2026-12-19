# Toolchain green

## Context

Opened at the kickoff, 2026-12-19, by the developer. Before any rule of baseball is written, the tools are proven on the developer's own machines: Node runs a TypeScript file as it is, the test runner finds a test, and the Unities gate answers.

The phone's tools are not part of this step; task `06` chooses the phone framework and proves its build.

**Promise** — The developer can clone the repository, run one command, and see a passing test, on each machine they work on.

**Acceptance**

- [ ] The agent adds `engine/src/` and `engine/test/` with one real function and one test of it, and reports the output of `npm test` as it came
- [ ] The developer runs `npm run prepare` and `npm test` on macOS and sees the test pass
- [ ] The developer runs `npm run prepare` and `npm test` on WSL2 and sees the test pass
- [ ] The developer stages a file under `engine/src/` alone, tries to commit it from a shell, and sees the commit refused with the missing roles named
- [ ] `docs/SETUP.md` names the Node version each machine ran the tests with
