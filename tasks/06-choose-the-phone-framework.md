# Choose the phone framework

## Context

Opened at the kickoff, 2026-12-19, by the developer. The phone is React Native (Expo) or Kotlin; it was left open at the kickoff. The board is the fold running live on the draft, so a Kotlin phone means a second engine or a web view running the TypeScript one (`docs/SPEC.md`, *Stack*).

**Promise** — The developer has an empty app of the chosen kind on their own phone, with the engine's fold answering inside it, so that every later step is about scoring and not about tools.

**Acceptance**

- [ ] The developer chooses, and the choice is a decision in this file with the other option as rejected
- [ ] The spec's stack table has a row for each dependency the choice brings, and `docs/SETUP.md` lists the tools and versions it needs
- [ ] The unities configuration's `source` and `test` rules match where the phone's code and tests live
- [ ] An empty app is built from `phone/` and shows the result of folding a three-entry log with the engine
- [ ] The developer installs that app on their phone and sees that result on the screen
