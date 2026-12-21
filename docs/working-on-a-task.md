# Working on a task

For whoever does the work here: the developer, and the agent acting for them. The format
of a task file is in `tasks/README.md`; this page is how a task goes from open to done.

## 1. Receiving a task

- Tasks are files in `tasks/`. A step of the plan is named `NN-description.md`; the
  number is its place in the order. `docs/PLAN.md` lists them with their status.
- Steps are done in order unless a decision says otherwise.
- `## Context` is the brief: the promise and the acceptance boxes. It is not edited to
  fit what was built.
- When something new turns up (a request, a finding, a change of scope), it becomes a
  task file of its own. It is not added to another task and not kept in a chat.

## 2. Doing the work

- Work on `main`. There are no pull requests here unless the developer asks for one.
- Run `pnpm install` once after cloning. It brings the type-checker and turns on the
  commit check for commits made from a shell.
- A commit is a complete scene. Which files count as what:

| Role | Files | Rule |
|---|---|---|
| source | `engine/src/`, `phone/src/` | A commit that changes one also needs a test, a doc and a task record. |
| test | `engine/test/`, `phone/test/` | |
| doc | `docs/`, `README.md`, `CLAUDE.md` | `docs/DECISIONS.md` and `docs/PLAN.md` do not count: they are compiled. |
| task | `tasks/*.md`, except `README.md` and `_template.md` | |
| never edited by hand | `docs/DECISIONS.md`, `docs/PLAN.md`, `CHANGELOG.md` | Compiled from the task files. |
| never edited here | `.claude/hooks/check-unit.mjs`, its test, `scripts/compile-*.mjs`, `docs/UNITIES.md` | Copies from the Unities plugin. A fix is made in the plugin. |

- If you are unsure, stop and ask. Ending a turn does not end the scene; the change
  stays uncommitted until it is finished. An abandoned change is reverted.

## 3. Finishing

Code, test, document and review are one unit.

1. The code and its test.
2. The doc line: `docs/SPEC.md` is changed in the same commit whenever behaviour or
   structure changed.
3. Where the work chose one thing over another, an entry under `## Decisions` in the
   task file. Nobody writes in `docs/DECISIONS.md` or `docs/PLAN.md`.
4. A `## What was done` section in the task file, written last. It becomes the
   changelog entry.
5. The reading: a reader that has not seen the work reads the staged diff against the
   task file, by `docs/reviewer.md`. What it finds is written into the task file as a
   `## Review · <date>` section, and its name goes on the record's last line,
   `Reviewed by: <who>`.
6. Where the commit changes source, a design reader also reads the staged diff, with the
   task's `## Context` and nothing else of the task file. Each of its findings about
   this change is answered before the commit: by the change, or by a decision.
7. `pnpm record`, so the commit carries the compiled decisions and plan.

Who ticks a box: whoever performed its check. The agent ticks a box it checked by reading
the code or by a command whose output it reports, the engine's tests (`pnpm test`)
included: the agent's session runs on the development machine, so the developer running
the same tests again only repeats that run. The developer approves the reported run. A
box that can only be checked by running the program on the phone stays open and is
handed to the developer, with what to do and what should be seen.

A record refers to people by role: the developer, the scorer, the reviewer.

## 4. At the commit

`git commit` runs the gate. It refuses a commit that changes source without a test, a
doc and a task record; a record without `Reviewed by:`; compiled files that are out of
date; and a hand edit of a compiled file. It names what is missing. To ask it beforehand:

    node .claude/hooks/check-unit.mjs --staged

It prints nothing when the commit is complete.

## 5. A review round

A review appears in the task's own file as `## Review · <date>`. Each item has three
parts: **Found**, **Done when** (one box per case, written `case → outcome`), and
**Not asked**.

- An item is done when every *Done when* line holds for the running program, not when
  its wording is satisfied. A test for it exercises the behaviour.
- Anything the fix needs beyond the item is written under `## Decisions` before it is
  built. What *Not asked* names is not built without asking.
- After the last item, read the whole diff of the round once for what the fixes
  themselves added or broke.

The answer to a round is a further `## What was done` section.

## 6. Checklist

- [ ] code and its test
- [ ] `docs/SPEC.md` agrees with the code
- [ ] decisions written in the task file
- [ ] `## What was done`, ending with `Reviewed by:`
- [ ] the reader's findings written as `## Review`, each answered
- [ ] the design reader's findings answered, where source changed
- [ ] `pnpm record`
- [ ] `node .claude/hooks/check-unit.mjs --staged` prints nothing
