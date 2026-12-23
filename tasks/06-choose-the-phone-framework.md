# Choose the phone framework

## Context

Opened at the kickoff, 2026-12-19, by the developer. The phone is React Native (Expo) or Kotlin; it was left open at the kickoff. The board is the fold running live on the draft, so a Kotlin phone means a second engine or a web view running the TypeScript one (`docs/SPEC.md`, *Stack*).

**Promise** — The developer has an empty app of the chosen kind on their own phone, with the engine's fold answering inside it, so that every later step is about scoring and not about tools.

**Acceptance**

- [x] The developer chooses, and the choice is a decision in this file with the other option as rejected
- [x] The spec's stack table has a row for each dependency the choice brings, and `docs/SETUP.md` lists the tools and versions it needs
- [x] The unities configuration's `source` and `test` rules match where the phone's code and tests live
- [x] An empty app is built from `phone/` and shows the result of folding a three-entry log with the engine
- [x] The developer installs that app on their phone and sees that result on the screen

## Decisions

### 2026-12-23 · The phone is React Native, with Expo

**Decision** — The phone app is React Native (0.88) built with Expo (SDK 58), for Android. The developer's choice.
**Rejected** — Kotlin and Compose, with a second engine; Kotlin with a web view running the TypeScript engine; Kotlin with the TypeScript engine run by Android's own JavaScript library (`androidx.javascriptengine`).
**Why** — The board is the engine's fold running on every tap, and React Native calls the TypeScript engine as it is, in the language the server will also use. A second engine would be two sets of baseball rules to keep the same. Either way of running the engine beside Kotlin sends every tap across as JSON and gives the engine a build step it does not have. What is given up: the developer already has a Kotlin app and its tools, and React Native brings more packages and more frequent upgrades.

### 2026-12-23 · The Android project is generated, not kept

**Decision** — `phone/app.json` is the source of the Android project; Expo generates `phone/android/` from it, and git ignores that folder.
**Rejected** — committing the generated project and editing it by hand.
**Why** — A hand-edited native project is merged by hand at every React Native upgrade. The app needs nothing `app.json` cannot say.

### 2026-12-23 · The phone is a pnpm workspace package, and reads the engine by path

**Decision** — `phone/package.json` holds the phone's dependencies, `pnpm-workspace.yaml` joins it to the root, and there is one lockfile. The phone imports `../../engine/src/…` directly.
**Rejected** — the phone's packages in the root `package.json`; a separate install and lockfile in `phone/`; making `engine/` a package.
**Why** — The engine stays free of dependencies and of packaging, and one `pnpm install` and one `pnpm test` cover both parts.

### 2026-12-23 · Expo is pinned to a release pnpm's age check accepts

**Decision** — `expo` is pinned to 58.1.4 exactly.
**Rejected** — 58.1.5, which Expo's own checker asks for.
**Why** — pnpm holds back packages published very recently, because a hijacked release is usually found within days. 58.1.5 was that recent, and installing it made pnpm write twelve exceptions into `pnpm-workspace.yaml`. One patch behind costs nothing.

### 2026-12-23 · `pnpm phone` installs a release build

**Decision** — `pnpm phone` builds the release variant, with the JavaScript inside it, and starts no bundler.
**Rejected** — the debug variant, which is Expo's default.
**Why** — A debug build loads its JavaScript from the Mac each time it starts, and the scorer uses the app away from it. The release build is signed with the debug key of Expo's template, which is enough for one person's phone.

### 2026-12-23 · `pnpm test` checks and tests the engine and the phone

**Decision** — `pnpm test` runs `pnpm typecheck` (`tsc --noEmit` for the engine, for `phone/src/` and for `phone/test/`, each with its own `tsconfig.json`), then the tests of `engine/test/` and `phone/test/`. What D17 decided besides stands: `typescript` and `@types/node` are development dependencies, the checker writes no files, and the gate's own tests stay out, as `pnpm test:gate`. pnpm in place of npm (D84) stands too; only its line on how `test` calls the checker is changed by this.
**Rejected** — a separate command for the phone's tests; one `tsconfig.json` for both parts; one for the phone's app and tests together.
**Why** — A change in the engine can break the phone, so one command has to show both. The phone's files are checked with React Native's settings, which the engine must not depend on. The app is checked without the globals of Node and of a browser, which the phone does not have: `crypto`, for one, would pass the check and the tests and fail on the phone. `process` and `require` are the exceptions: Expo's own types declare them, so their misuse still passes.
Supersedes: D17

### 2026-12-23 · Every Android build bundles the JavaScript again

**Decision** — `phone/always-bundle.cjs`, an Expo config plugin named in `phone/app.json`, tells Gradle never to treat the task that puts the JavaScript into the app as up to date.
**Rejected** — naming `engine/src/` as an input of that task, which was built first; a line added by hand in `phone/android/`; a clean build every time.
**Why** — Left alone, Gradle bundles again only when a code file in `phone/` has changed. After a change to the engine only, `pnpm phone` installed the app with the old engine and reported success. The same holds for a package's new version, an image and the bundler's configuration, and a list of inputs has to be kept right for each. A hand-made line is lost when the project is generated again, and a clean build costs far more than bundling.

### 2026-12-23 · The phone's type check resolves imports as Node does

**Decision** — `phone/tsconfig.json` sets `nodenext` for modules, as the engine's does, over the `bundler` setting of Expo's base.
**Rejected** — Expo's setting, which accepts an import without its `.ts` ending.
**Why** — `CLAUDE.md` says `pnpm test` refuses such an import, and the phone's tests run in Node, where it fails.

### 2026-12-23 · `pnpm phone` updates the generated project in place

**Decision** — `pnpm phone` runs `expo prebuild --no-clean` before the build, so what is added or changed in `phone/app.json` reaches the app. After something is removed from `app.json`, which this step leaves in the project, after a change to `phone/always-bundle.cjs`, or a new version of `expo` or `react-native`, the developer deletes `phone/android/`.
**Rejected** — `expo prebuild` as it comes, which deletes the project and makes it again each time; deleting the folder by hand after every change to `app.json`.
**Why** — Without this step an old configuration was installed and reported as a success. Making the project again each time takes the build from about four seconds to thirty when little has changed.

## Review · 2026-12-23

The cold reader found boxes 1, 3 and 4 to hold and the record to describe the diff but for the omissions below. It made five findings, each answered by this change.

### SETUP says no Java but Android Studio's is needed, and the build uses Java 17 too

**Found** — `docs/SETUP.md` said no other Java is needed. React Native's Gradle plugin compiles with Java 17, and Gradle downloaded one during the first build.

**Done when**

- [x] the Java that runs Gradle → still given as Android Studio's own, 25, through `JAVA_HOME`
- [x] the Java the build compiles with → SETUP names 17, and says Gradle downloads it when none is installed
- [x] what the first build downloads, in both places SETUP says it → includes Java 17
- [x] the NDK, CMake, platform and build tools versions → unchanged

**Not asked** — no Java 17 installed by hand, and no change to the toolchain version.

### The decisions on what `pnpm test` runs no longer hold, and no entry supersedes them

**Found** — `test` now checks two projects and runs the phone's tests, where D17 and D84 describe the engine's alone.

**Done when**

- [x] the compiled decisions on `pnpm test` → a dated entry describes the present script and names the entries it changes
- [x] the gate's own tests staying out of `pnpm test` → unchanged
- [x] the type-checker as a development dependency, and pnpm in place of npm → still stand

**Not asked** — no change to the scripts, and no edit to the older entries.

### The spec's pnpm row still says there are two development dependencies

**Found** — `docs/SPEC.md`, *Stack*, the pnpm row.

**Done when**

- [x] the pnpm row → says pnpm installs the development dependencies and the phone's packages
- [x] the rest of the row → unchanged

**Not asked** — no list of the phone's indirect packages.

### The spec's `expo` row says SQLite and haptics come from `expo`, and they are separate packages

**Found** — `docs/SPEC.md`, *Stack*, the `expo` row; read as written, a later task could add them without a row of their own.

**Done when**

- [x] SQLite and haptics → the row says they are packages of their own, added by the step that needs them, each with its own row
- [x] keep-awake → not described as missing from what is installed now
- [x] what `expo` does today → unchanged

**Not asked** — neither package installed in this change.

### Every `pnpm test` prints a module warning the record does not mention

**Found** — `phone/package.json` had no `"type"`, so Node warned that it read the phone's test again as a module.

**Done when**

- [x] `pnpm test` → prints no module warning: `phone/package.json` says `"type": "module"`, and the bundler's configuration is `phone/metro.config.cjs`
- [x] the bundler → still loads its configuration, and the app still bundles
- [x] the count → still 157 pass, 0 fail

**Not asked** — no silencing of Node's warnings in general.

## Review · 2026-12-23 · the design reader

The design reader, given the staged diff and this task's Context, made two findings, both of this change and both answered by it.

### `pnpm phone` after an engine-only change installs the app with the old engine

**Found** — `phone/package.json`, `phone/metro.config.cjs`: the bundler was told of `engine/src/`, Gradle was not. The agent confirmed it in a copy of the repository: after a change to the engine alone, Gradle printed `createBundleReleaseJsAndAssets UP-TO-DATE` and the bundle was the old one.

**Done when**

- [x] `pnpm phone`, then a change to a file in `engine/src/` alone that alters what the screen shows, then `pnpm phone` again → the installed app shows the new result
- [x] A change to a file in `phone/src/` alone, then `pnpm phone` → the installed app shows it, as now
- [x] `phone/android/` deleted and made again by `pnpm phone`, then the first case repeated → it still holds, so the fix is not a hand edit inside the generated folder
- [x] `pnpm phone --device` → still asks which device

**Not asked** — a copy of the engine inside `phone/`, a build step for the engine, a full clean of the native build on every run, or a development-server workflow.

### The phone's type check accepts imports without the `.ts` ending

**Found** — `phone/tsconfig.json` took `bundler` module resolution from Expo's base, where `CLAUDE.md` says the check refuses such an import.

**Done when**

- [x] `phone/src/App.tsx` importing `'./first-fold'` → `pnpm test` fails and names the import
- [x] `phone/src/App.tsx` importing `'../../engine/src/fold'` → the same outcome
- [x] The imports as they are now, with their endings, and those of `react-native` and `expo` → still pass
- [x] An `enum` in `phone/src/` → still refused, as now

**Not asked** — a linter or any other new dependency, or a change to the engine's own `tsconfig.json`.

## Review · 2026-12-23 · the second cold read

A fresh cold reader found boxes 1 to 4 and both rounds above to hold, and made one finding, answered by this change.

### `phone/package.json` has a `start` script that nothing asked for and the record does not mention

**Found** — `phone/package.json`, `scripts`: `"start": "expo start"` ran Expo's development server, which no command uses and the installed app does not load from.

**Done when**

- [x] the scripts in `phone/package.json` → each one is used by a root script: `start` is gone
- [x] `pnpm phone` → still runs `expo run:android --variant release --no-bundler` (the second design read put `expo prebuild --no-clean` before it), and still builds, installs and opens the app
- [x] `pnpm phone --device` → still passes `--device` to Expo
- [x] `pnpm test` → still 157 pass, 0 fail

**Not asked** — a development-server workflow, a debug variant, or a new root command.

## Review · 2026-12-23 · the second design read

A fresh design reader made two findings, both of this change and both answered by it.

### The phone's type check accepts globals the phone does not have

**Found** — `phone/tsconfig.json` checked the app with Node's types and a browser's library, so `crypto.randomUUID()` in `phone/src/` passed the check and would have failed on the phone.

**Done when**

- [x] `crypto.randomUUID()`, `crypto.getRandomValues()` or `localStorage` used in `phone/src/` with nothing providing it → `pnpm typecheck` fails
- [x] `import ... from 'node:fs'` in `phone/src/` → `pnpm typecheck` fails
- [x] `phone/test/` importing `node:test` and `node:assert/strict` → still passes
- [x] `phone/src/` as it stands, and the engine files it imports → still pass

**Not asked** — a polyfill, an id generator or a random-number package now; any change to the engine's `tsconfig.json`.

### `pnpm phone` reports success with an out-of-date Android project

**Found** — Expo generates `phone/android/` only when the folder is missing, so after an edit to `phone/app.json` the old configuration was built and installed, and nothing said so.

**Done when**

- [x] `app.json` changed, `phone/android/` present, `pnpm phone` run → the app has the new configuration; what is removed from `app.json` is the exception, answered in the fourth cold read below
- [x] the plugin (then `engine-input.cjs`) changed, or `expo` / `react-native` upgraded → `docs/SETUP.md` says to delete the folder
- [x] only `phone/src/` or `engine/src/` changed → no regeneration from nothing, and the build stays incremental

**Not asked** — committing `phone/android/`, or regenerating it on every build.

## Review · 2026-12-23 · the third design read

A fresh design reader made one finding, of this change and answered by it.

### The build is told about the engine, but not about the other things the JavaScript is made from

**Found** — the plugin, then `phone/engine-input.cjs`, watched `engine/src/` alone. The bundler's configuration, the packages' JavaScript and files that are not code go into the bundle too, and after a change to only one of these the old bundle was installed.

**Done when**

- [x] Only `phone/metro.config.cjs` changes, then `pnpm phone` → the JavaScript is bundled again
- [x] Only the installed version of a package the app imports changes, then `pnpm phone` → the installed app has that version's JavaScript
- [x] Only an image or `.json` the app imports changes, then `pnpm phone` → the installed app has the new one
- [x] Only a file in `engine/src/` changes → the JavaScript is bundled again, as now
- [x] Nothing changes → the bundle task is still up to date, or the task record says that bundling every time was chosen
- [x] The comment in the plugin and the paragraph in SETUP → say what is really watched

**Not asked** — a plugin per input, a watch on all of `node_modules`, or a build step for the engine.

## Review · 2026-12-23 · the third cold read

A fresh cold reader found boxes 1 to 4 and every earlier round to hold, and made two findings, answered by this change.

### The type check still lets Node's `process` through, and the record says Node's globals are refused

**Found** — the comment in `phone/tsconfig.json` and the decision on `pnpm test`. Expo's own type files declare `process` and `require`.

**Done when**

- [x] `process.cwd()` or `process.exit()` in `phone/src/` → the `tsconfig.json` comment and the decision say that `process` and `require` are the exceptions, because `expo` declares them
- [x] `require('node:fs')` in `phone/src/` → the same outcome
- [x] `process.env.NODE_ENV` in `phone/src/` → still passes; the phone has it
- [x] `crypto`, `localStorage`, `Buffer` and `import … from 'node:fs'` in `phone/src/` → still refused
- [x] `phone/src/` as it stands, and `phone/test/` with Node's types → still pass

**Not asked** — a linter, a patch to Expo's type files, or a change to the engine's `tsconfig.json`.

### The record places the unchanged build in the copy, and it ran in the real folder

**Found** — *What was done*, the *Runs* line.

**Done when**

- [x] the run with nothing changed → the record says it was in the repository itself, with that run's number of tasks
- [x] the runs with a changed engine, a changed `phone/src/` and a changed `app.json` → still said to be in the copy

**Not asked** — no new build, and no list of every run.

## Review · 2026-12-23 · the fourth cold read

A fresh design reader made no finding. A fresh cold reader found boxes 1 to 4 to hold, and every earlier round but for the line on `app.json` in the second design read. It made two findings, answered by this change.

### Something removed from `phone/app.json` stays in the installed app, and nothing says so

**Found** — `expo prebuild --no-clean` adds and changes, and does not remove: with a permission, `orientation` and the plugin taken out of `app.json`, all three were still in `phone/android/`.

**Done when**

- [x] a permission, `orientation` or a plugin removed from `phone/app.json`, with `phone/android/` present → `docs/SETUP.md` says to delete `phone/android/` after a removal
- [x] the sentences in `docs/SETUP.md`, `docs/SPEC.md`, the decision and *What was done* → claim no more than what `--no-clean` does
- [x] a name, version or package changed, or a permission added → still reaches the app with no folder deleted
- [x] `phone/always-bundle.cjs` changed, or `expo` / `react-native` upgraded → SETUP still says to delete the folder
- [x] only `phone/src/` or `engine/src/` changed → the build stays incremental

**Not asked** — committing `phone/android/`, regenerating it on every build, or a script that compares configurations.

### SETUP says later builds take about a minute, and they take seconds

**Found** — `docs/SETUP.md`, *The app on a phone*, against the agent's build logs.

**Done when**

- [x] a later `pnpm phone` with little or nothing changed → SETUP gives a time of seconds
- [x] `pnpm phone` after `phone/android/` was deleted → SETUP gives up to about a minute
- [x] the first build, which downloads the NDK, CMake and Java 17 → still given as a few minutes

**Not asked** — a benchmark, or any change to the build.

## What was done

The phone app exists: React Native with Expo, for Android, and empty but for one screen that shows the engine's fold of a three-entry log.

- **The app.** `phone/src/first-fold.ts` holds the log (a lineup, a single, a strikeout) and turns the state `foldLog` gives into five lines. `phone/src/App.tsx` draws them; `phone/src/index.ts` registers the app. No baseball rule is in `phone/`.
- **The engine in it.** The phone imports `engine/src/` by path, `.ts` endings included, and `phone/metro.config.cjs` lets the bundler read that folder. `phone/always-bundle.cjs` makes every Android build bundle the JavaScript again, the engine's included. Nothing in `engine/` changed.
- **Configuration.** `phone/app.json` (name, portrait, Android only, package `net.erezschatz.ninebars`), `phone/package.json`, and a `tsconfig.json` each for the app and for `phone/test/`. `pnpm-workspace.yaml` joins the phone to the root, and `pnpm-lock.yaml` now locks the phone's packages. `.gitignore` leaves out the generated Android project and Expo's own files.
- **Commands.** `pnpm phone` carries what is added or changed in `phone/app.json` into the generated Android project, then builds, installs and opens the app. `pnpm test` and `pnpm typecheck` now cover the phone as well.
- **Docs.** `docs/SPEC.md`: four rows in the *Stack* table in place of the undecided one, and a paragraph on the generated project and the import. `docs/SETUP.md`: the Android tools and versions, both Javas, `JAVA_HOME`, and putting the app on a phone.
- **The commit gate's rules.** `.claude/hooks/unities.json` already names `phone/src/` as source and `phone/test/` as test, which is where they are; it is unchanged.
- **Runs, by the agent on the Mac.** `pnpm test`: 157 pass, 0 fail; two of them are the phone's (`phone/test/first-fold.test.ts`). `pnpm phone`, with an Android 17 emulator running, built and installed the app, and its screen read: "Inning: top 1", "Outs: 1", "On first: Away 1", "At bat: Away 3", "Issues: 0". Run again with nothing changed, it ran 20 of the build's 286 tasks. In a copy of the repository, a change to one thing alone was looked for in the app Gradle built next, and was there each time: an engine file, an imported `.json`, a package's code, the bundler's configuration, and the name and version in `app.json`. The engine change was also seen on the emulator's screen and a change to `phone/src/` in the bundle, both before `phone/always-bundle.cjs` took the place of the first plugin.
- **On the phone.** The developer installed the app on their phone and saw the five lines, 2026-12-23.

Reviewed by: a cold reader (read-only subagent, fifth read, no findings) and a design reader (unities:design-reader, fifth read, no findings), 2026-12-23. The last box and the line *On the phone* were written after that read, on the developer's word.
