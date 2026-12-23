# Setup

Read this for toolchain problems. For how to work on a task, read
`docs/working-on-a-task.md`.

## What is needed

| Tool | Version | For |
|---|---|---|
| Node | 22.18 or later | Runs the engine's TypeScript directly and its tests; runs the Unities gate and compilers. |
| pnpm | the one `packageManager` in `package.json` names | Installs the development dependencies and runs the scripts. |
| git | any recent | The gate and the changelog compiler call it. |

The engine needs nothing installed to run. `pnpm install` brings the development
dependencies (`typescript`, which checks the types, and the type definitions) and the
phone's packages.

For the phone app, as well:

| Tool | Version | For |
|---|---|---|
| Android Studio | current stable | Brings the Android SDK, and the Java that runs the build (its own, 25). |
| Java 17 | 17 | What the build compiles with. Gradle downloads it in the first build when none is installed; nothing to do. |
| Android SDK platform | 37.0 | What the app is compiled against. |
| Android SDK build tools | 37.0.0 | |
| Android NDK | 27.1.12297006 | Compiles React Native's native code. The first build downloads it, and CMake with it. |
| An Android phone in developer mode | Android 7 or later | Where the app is installed. |

`ANDROID_HOME` names the SDK folder (`~/Library/Android/sdk` on the Mac), and `JAVA_HOME`
the Java inside Android Studio. On the Mac:

    export JAVA_HOME="/Applications/Android Studio.app/Contents/jbr/Contents/Home"

## The app on a phone

Connect the phone by USB, with USB debugging on, and run `pnpm phone`. It builds the app,
installs it and opens it; after that the app runs without the computer. The first build
downloads the NDK, CMake and Java 17 and takes a few minutes. After a small change it takes
seconds, and up to about a minute when `phone/android/` is made again. If more than one device is connected,
the first is used; `pnpm phone --device` asks which.

`phone/android/` is generated, and `pnpm phone` carries into it what is added or changed in
`phone/app.json`. It does not take out what is removed there. After removing something from
`app.json`, a change to `phone/always-bundle.cjs`, or a new version of `expo` or
`react-native`, delete that folder; the next `pnpm phone` makes it again.

## Once, after cloning

    pnpm install

This installs the type-checker and also points git at the repository's own hook folder
(`.githooks/`), so that a commit made from a shell is checked like one made through an
agent. `pnpm prepare` does the second part alone.

    pnpm fetch:game

This downloads the MLB game feed that `engine/test/mlb.test.ts` reads. The feed is MLB's
data, so git ignores it. Without it `pnpm test` still passes, and reports the tests that
need it as skipped.

## Commands

| Command | What it does |
|---|---|
| `pnpm test` | Checks the types of both parts, then runs their tests (`engine/test/`, `phone/test/`) with `node --test`. Takes a few seconds. |
| `pnpm typecheck` | Checks the types alone (`tsc --noEmit`, for the engine, the phone and the phone's tests). Writes no files. |
| `pnpm phone` | Builds the app, installs it on the connected phone or emulator, and opens it. |
| `pnpm test:gate` | Runs the Unities gate's own tests. They build throwaway git repositories and take about five minutes; run them after the gate's files are replaced by a newer version of the plugin, not for daily work. |
| `pnpm fetch:game` | Downloads the MLB game feed the real-game tests read, into `engine/test/`. |
| `pnpm record` | Compiles `docs/DECISIONS.md` and `docs/PLAN.md` from `tasks/`. Run before each commit. |
| `pnpm changelog <version>` | Compiles `CHANGELOG.md` from the task records, at a release. |
| `node .claude/hooks/check-unit.mjs --staged` | Says what the staged commit still lacks. Prints nothing when it is complete. |

## Machines

| Machine | Node |
|---|---|
| The developer's Mac, where the agent's session also runs | v26.15.0 |

The project is developed on the Mac only (a decision in task `01`).
