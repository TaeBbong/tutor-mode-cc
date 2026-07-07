# tutor-mode-cc

A curriculum-driven tutoring plugin for Claude Code. It turns Claude Code into a guided developer tutor that runs **curriculum packs** — iOS basics, open-source package analysis, clean architecture practice, or anything you author — while the plugin runtime stays completely **topic-agnostic**.

```text
select curriculum → start lesson → explain concept → give task
→ learner attempts → hints (progressive, not answers) → review
→ checkpoint → update progress → unlock next lesson
```

## Why this exists

A plain "act as a tutor" output style forgets everything between sessions and happily hands over full solutions the moment you ask. This plugin adds the missing structure:

- **State** — progress lives in a file, so lessons, hints, and checkpoints survive across sessions.
- **Curriculum as data** — packs are YAML + markdown, validated against a schema. The runtime never hard-codes a technology.
- **Light enforcement** — hooks nudge Claude back to teaching when a prompt tries to bypass the flow, warn when Claude is about to write the learner's exercise file, and stop lessons from ending without a clear next action.
- **Honest checkpoints** — a lesson is only completed when its checkpoint is `passed` (or the learner explicitly skips, recorded as `skipped`).

It is guardrails, not a security sandbox — a determined learner can always bypass it, and that's fine.

## Installation

Requires Node.js ≥ 18.17 (used by the plugin's scripts and hooks).

1. Get the plugin and install its two dependencies (`yaml`, `ajv`):

   ```bash
   git clone <this-repo> tutor-mode-cc
   cd tutor-mode-cc && npm install
   ```

2. Install it as a Claude Code plugin — either add the repo to a plugin marketplace you use, or for local development load it directly:

   ```bash
   claude --plugin-dir /path/to/tutor-mode-cc
   ```

   (See the Claude Code plugin docs for `/plugin` marketplace installation.)

3. Optionally select the **Tutor Mode CC** output style (`/output-style`) for the strongest tutoring behavior. The skills work without it, but the output style keeps Claude in tutor mode between commands.

## Quick start

In the project where you want to learn:

```text
/tutor-init          # list packs, pick one, create progress
/tutor-next          # get the concept + your first small task
... attempt it ...
/tutor-hint          # stuck? hints escalate gradually
/tutor-review        # structured feedback on your attempt
/tutor-checkpoint    # validate and unlock the next lesson
/tutor-status        # where am I?
/tutor-reset         # wipe progress (asks for confirmation)
```

## Commands

| Command | What it does |
|---------|--------------|
| `/tutor-init` | Lists available curriculum packs, initializes `.tutor-mode-cc/progress.json`, activates the first lesson. Refuses to overwrite existing progress without confirmation. |
| `/tutor-status` | Active curriculum/module/lesson, completed count, hint usage, checkpoint status, and the recommended next action. |
| `/tutor-next` | Teaches the current lesson: concept → why it matters → one small task → hint boundary → checkpoint condition. Never solves the exercise. |
| `/tutor-hint` | One progressive hint per call: 1 conceptual nudge → 2 specific direction → 3 pseudocode/file-level walkthrough → 4+ minimal fragment. |
| `/tutor-review` | Reviews your attempt: what's good, what's missing, one concrete improvement, checkpoint readiness. Does not rewrite your solution. |
| `/tutor-checkpoint` | Runs safe validation commands, evaluates rubric requirements, records `passed` / `needs_work` / `skipped`, and advances on pass/skip. |
| `/tutor-reset` | Deletes progress after explicit confirmation. |

## How progress is stored

Learner state lives in **your project**, never inside the plugin directory:

```text
.tutor-mode-cc/
  progress.json            # progress, per-lesson attempts, checkpoint states
  active-curriculum.json   # which pack is active and where its YAML lives
  logs/
```

`progress.json` follows [schemas/progress.schema.json](schemas/progress.schema.json):

```json
{
  "plugin_version": "0.1.0",
  "active_curriculum_id": "ios-beginner",
  "active_module_id": "swift-basics",
  "active_lesson_id": "optionals",
  "completed_lessons": [],
  "lesson_attempts": {
    "swift-basics/optionals": {
      "started_at": "2026-07-07T00:00:00.000Z",
      "completed_at": null,
      "hint_count": 0,
      "review_count": 0,
      "checkpoint_status": "not_started",
      "last_review_summary": null
    }
  }
}
```

Checkpoint statuses: `not_started` → `needs_work` → `passed` (or `skipped` on explicit learner request). A lesson only counts as completed when passed or skipped — the runtime never advances otherwise.

Add `.tutor-mode-cc/` to your project's `.gitignore` unless you want to version your learning progress.

## Curriculum pack structure

A pack is a directory with a `curriculum.yaml` (validated against [schemas/curriculum.schema.json](schemas/curriculum.schema.json)) plus lesson markdown files:

```text
my-pack/
  curriculum.yaml
  lessons/
    01-first-lesson.md
```

```yaml
id: my-pack
title: My Curriculum
version: 0.1.0
level: beginner            # beginner | intermediate | advanced
description: What this teaches.
modules:
  - id: module-one
    title: Module One
    objective: What this module achieves.
    lessons:
      - id: lesson-one
        title: Lesson One
        lesson_file: lessons/01-first-lesson.md
        type: code         # code | analysis | reading | quiz | reflection
        concepts: [thing-a, thing-b]
        exercise:
          instruction: The small thing the learner should do.
          expected_artifacts:          # files the learner writes (code lessons)
            - src/Thing.swift
          validation:
            type: command              # command | rubric | manual
            command: npm test
            safe: false                # see security note below!
        checkpoint:
          requirements:
            - Explain thing-a in your own words.
            - Validation passes.
```

- **`code`** lessons: the learner implements something; the tool-use hook discourages Claude from writing `expected_artifacts` itself before the checkpoint.
- **`analysis`** lessons: the learner navigates and explains a codebase (see the bundled `get-it-analysis` pack); checkpoints are rubric-based.
- `reading` / `quiz` / `reflection` parse and display fine but have no special runtime behavior yet.

The lesson markdown file is what the tutor teaches from — put the concept explanation, exercise details, hint boundaries, and checkpoint description there. See [examples/curricula/](examples/curricula/) for two complete packs.

### Where packs are discovered

By default, packs are discovered in the plugin's [examples/curricula/](examples/curricula/) directory. Add your own search directories via the `TUTOR_CURRICULA_DIRS` environment variable (multiple paths separated by your OS path delimiter — `;` on Windows, `:` elsewhere). You can also pass a direct path to any `curriculum.yaml` to `/tutor-init`.

## ⚠️ Security: validation commands

Curriculum files can declare a validation command (`validation.type: command`). **The runtime never auto-executes a command unless the curriculum explicitly marks it `safe: true`.** For unmarked commands, the checkpoint prints the command and asks the learner to review and run it manually, then report the result.

`safe: true` is a claim made by the curriculum author — **treat third-party curriculum packs like any other code you download**: read `curriculum.yaml` (especially every `validation.command`) before running a pack from someone you don't trust. A config-level allowlist is on the roadmap; the MVP keeps it simple.

## Creating a new curriculum pack

1. Copy one of the [examples/curricula/](examples/curricula/) packs as a template.
2. Edit `curriculum.yaml` (ids are kebab-case; every module needs ≥1 lesson).
3. Write one markdown file per lesson: concept, why it matters, exercise, hint boundaries, checkpoint.
4. Validate it:

   ```bash
   node scripts/curriculum/validate-curriculum.mjs path/to/curriculum.yaml
   ```

5. Point the plugin at it: place it in a `TUTOR_CURRICULA_DIRS` directory, or run `/tutor-init` with the path.

Authoring tips: keep exercises small enough to attempt in one sitting; write checkpoint requirements as things a learner can *demonstrate*, not vibes; only mark validation commands `safe: true` when they are genuinely harmless (e.g. a test runner in the learner's own project).

## Development

```bash
npm install
npm test                  # node --test, 18 tests
npm run validate:examples # validate the bundled packs
```

Everything is plain-JavaScript ESM (`.mjs`), two runtime dependencies (`yaml`, `ajv`), Node's built-in test runner. Scripts double as libraries (exported functions) and CLIs.

```text
scripts/
  curriculum/   load, validate, list packs
  progress/     read / update / reset learner state
  tutor/        current/next lesson, hints, reviews, checkpoints
  guards/       hook entry points (prompt, tool-use, stop)
  utils/        paths, JSON I/O, fs helpers
```

Hooks (see [hooks/hooks.json](hooks/hooks.json)):

- **UserPromptSubmit** — detects bypass prompts ("just give me the answer", "skip all lessons") and injects tutor context. Never blocks.
- **PreToolUse** — denies destructive-looking shell commands during a lesson; asks before Claude writes the lesson's expected artifact files pre-checkpoint. Fails open on any internal error.
- **Stop** — if a lesson is unfinished and the final reply gives the learner nothing to act on, blocks once (loop-safe via `stop_hook_active`) and asks for a task/next-action recap.

## Roadmap

- Curriculum registry (install packs by name from a shared index)
- Richer rubrics (weighted criteria, per-requirement pass/fail records)
- Per-project config file (`.tutor-mode-cc/config.json`)
- Safe-command allowlist the learner controls, replacing blanket `safe: true` trust
- Generated quizzes from lesson concepts
- Source-code navigation helpers for analysis lessons (symbol maps, call-path scaffolds)
- Support for other agentic coding tools

## License

[MIT](LICENSE)
