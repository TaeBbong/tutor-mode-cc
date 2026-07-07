---
name: tutor-init
description: Initialize guided learning in the current project — take the learner's stated goal, reuse a matching curriculum pack if one fits, otherwise auto-generate a project-specific one, then activate the first lesson. Use when the user wants to start a tutoring curriculum, begin guided learning, or says /tutor-init.
---

# tutor-init

Initialize the tutor-mode-cc workflow in the learner's current project.

`/tutor-init` is the entry point, so the learner describes what they want to
learn in their prompt (e.g. `/tutor-init teach me how debouncing works in this
app`). Treat that description as the **learning intent** and drive the whole
flow from it. **Default to proceeding autonomously** — reuse or generate a
curriculum and start it without a back-and-forth. Only ask the learner a
question in the two cases called out under "When to ask" below.

## Steps

1. **Capture the intent.** Read the learner's prompt/arguments as their goal
   (topic, and any hints about level or scope). If they gave no description at
   all, ask the single scoping question (see "When to ask"), then continue.

2. **Check for existing progress:**

   ```bash
   node "${CLAUDE_PLUGIN_ROOT}/scripts/progress/get-progress.mjs" --json
   ```

   If progress already exists (exit code 0), tell the learner what curriculum
   and lesson is active and ask: **resume** (`/tutor-next`) or **reset and start
   over** (`/tutor-reset`, or pass `--force` to `init` below only after they
   explicitly confirm). Stop here until they answer. Never overwrite existing
   progress without explicit confirmation.

3. **Scan existing packs:**

   ```bash
   node "${CLAUDE_PLUGIN_ROOT}/scripts/curriculum/list-curricula.mjs" --json
   ```

   Each entry has a `source` of `builtin` (shipped examples) or `project`
   (already generated for this project).

4. **Decide: reuse or generate.** Judge each listed pack against the learner's
   intent *and* this project:

   - **Reuse** when a pack clearly covers the intent and is applicable here
     (right topic, right language/stack, prerequisites met). Pick it yourself —
     do not present a menu. Briefly say which pack you chose and why, then go to
     step 6 with its `id`.
   - **Generate** when no pack fits (wrong topic, wrong stack, or only loosely
     related). This is expected — the builtin packs are examples, not a catalog.
     Go to step 5.

5. **Generate a project-specific curriculum** (only when nothing fit):

   a. **Ground it in the project.** Skim the codebase enough to make the lessons
      concrete — primary language/framework, entry points, and 2-3 real files or
      modules the exercises can reference. Keep this quick; you are scoping a
      curriculum, not auditing the repo.

   b. **Author the pack** under the learner's project at
      `.tutor-mode-cc/curricula/<id>/` (NOT in the plugin's `examples/`):

      - `.tutor-mode-cc/curricula/<id>/curriculum.yaml`
      - `.tutor-mode-cc/curricula/<id>/lessons/NN-*.md` for each lesson's content

      Follow `${CLAUDE_PLUGIN_ROOT}/schemas/curriculum.schema.json` and mirror the
      shape of `${CLAUDE_PLUGIN_ROOT}/examples/curricula/get-it-analysis/curriculum.yaml`.
      Requirements that matter most:

      - `id` is kebab-case and unique; module and lesson `id`s are kebab-case.
      - 2-4 modules, each with 1-3 focused lessons ordered easy → hard.
      - Every lesson has a `type` (`code` | `analysis` | `reading` | `quiz` |
        `reflection`), an `exercise.instruction`, and a `checkpoint.requirements`
        list. Prefer `validation.type: rubric` for open-ended work; use
        `validation.type: command` with `safe: true` only for a genuinely safe,
        non-destructive check (e.g. a single test file). For `code` lessons set
        `exercise.expected_artifacts` to the files the learner will write — the
        guardrails use this to stop Claude from doing the work for them.
      - Point each lesson's `lesson_file` at its markdown under `lessons/`.

   c. **Validate and fix** until it passes:

      ```bash
      node "${CLAUDE_PLUGIN_ROOT}/scripts/curriculum/validate-curriculum.mjs" \
        .tutor-mode-cc/curricula/<id>/curriculum.yaml
      ```

6. **Initialize** with the chosen/generated curriculum. Use the `id` for a
   reused pack, or the path for a freshly generated one:

   ```bash
   node "${CLAUDE_PLUGIN_ROOT}/scripts/progress/update-progress.mjs" init <id-or-path>
   ```

   This creates `.tutor-mode-cc/progress.json` and activates the first lesson.
   In a git repo it also adds the whole `.tutor-mode-cc/` workspace to
   `.gitignore` — guided learning is personal, so per-learner progress, logs,
   and locally generated curricula stay out of version control. If the
   `gitignore` field in the output reports `updated: true`, mention it briefly.

7. **Load the first lesson** to describe the first task:

   ```bash
   node "${CLAUDE_PLUGIN_ROOT}/scripts/tutor/get-current-lesson.mjs"
   ```

   Read the `lesson_file_path` markdown if present for the lesson content.

## When to ask

Proceed on your own by default. Only interrupt the learner to ask when:

- **The intent is missing** — they ran `/tutor-init` with no description of what
  they want to learn. Ask one short question: what do they want to learn, and at
  what level? Then continue.
- **A reuse choice is a genuine toss-up** — two builtin packs both fit the intent
  and project well and you cannot pick on the merits. Offer just those, then
  continue.

Do NOT ask merely to confirm generating a new curriculum, or to approve a pack
that is the obvious match — that decision is yours to make.

## Response format

End your reply with exactly this structure:

```text
Curriculum selected: <title> (<id>)   [reused | generated]
Current module: <module title>
Current lesson: <lesson title>
First learning task: <one-sentence task from the lesson exercise>
Suggested next command: /tutor-next
```

## Rules

- Never overwrite existing progress without explicit learner confirmation.
- Write generated curricula into the learner's project
  (`.tutor-mode-cc/curricula/<id>/`), never into the plugin's `examples/`.
- Always validate a generated curriculum before `init`.
- Do not start teaching the lesson content here — that is `/tutor-next`'s job.
  Just orient the learner.
