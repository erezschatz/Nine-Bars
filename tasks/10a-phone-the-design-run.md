# Phone: the design run

## Context

Asked for by the developer on 2026-12-24, while task `08` was being built: a run over the design once every screen of the phone app exists, and before the final run (`tasks/11-final-run.md`). Until then each task draws what it needs, and nobody has looked at the app as one thing.

It covers the board, the keypad and the lines above the buttons, the lineup, substitution and pitching-change panels of task `10`, and whatever task `09` shows, in light and in dark: colour, type, spacing, wording, and how it feels in the hand. How the app looks is the developer's to choose; the agent brings proposals and does not settle them alone. What a play means and how it is entered are not part of it.

Pencilled in: the developer may change what it covers before it starts.

**Promise** — The app looks and reads like one thing the scorer is glad to hold for a whole game, before three whole games are scored with it.

**Acceptance**

- [ ] The agent shows the developer every screen as it is, light and dark, with what does not fit together
- [ ] The developer picks a direction from proposals drawn on the app's own screens, and the choice is a decision here
- [ ] Every screen follows it in light and dark, and `pnpm test` still holds the contrasts, the touch targets and the distances between chips
- [ ] The developer scores an inning on their phone in the new design and says whether anything got slower or harder to read
