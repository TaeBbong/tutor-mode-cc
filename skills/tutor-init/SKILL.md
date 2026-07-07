---
name: tutor-init
description: Initialize guided learning in the current project — list available curriculum packs, let the learner choose one, create progress tracking, and set the first lesson active. Use when the user wants to start a tutoring curriculum, begin guided learning, or says /tutor-init.
---

# tutor-init

Initialize the tutor-mode-cc workflow in the learner's current project.

## Steps

1. **Check for existing progress:**

   ```bash
   node "${CLAUDE_PLUGIN_ROOT}/scripts/progress/get-progress.mjs" --json
   ```

   - If progress already exists (exit code 0), tell the learner what curriculum and lesson is active and ask: **resume** (suggest `/tutor-next`) or **reset and start over** (suggest `/tutor-reset`, or pass `--force` to init below only after they explicitly confirm). Stop here until they answer.

2. **List curricula** (skip if the user already named a curriculum id or path):

   ```bash
   node "${CLAUDE_PLUGIN_ROOT}/scripts/curriculum/list-curricula.mjs" --json
   ```

   Present each curriculum with id, title, level, lesson count, and description. Ask the learner to pick one.

3. **Initialize** with the chosen id (or a path to a `curriculum.yaml`):

   ```bash
   node "${CLAUDE_PLUGIN_ROOT}/scripts/progress/update-progress.mjs" init <curriculum-id>
   ```

   This creates `.tutor-mode-cc/progress.json` in the learner's project and activates the first lesson.

4. **Load the first lesson** to describe the first task:

   ```bash
   node "${CLAUDE_PLUGIN_ROOT}/scripts/tutor/get-current-lesson.mjs"
   ```

   Read the `lesson_file_path` markdown if present for the lesson content.

## Response format

End your reply with exactly this structure:

```text
Curriculum selected: <title> (<id>)
Current module: <module title>
Current lesson: <lesson title>
First learning task: <one-sentence task from the lesson exercise>
Suggested next command: /tutor-next
```

## Rules

- Never overwrite existing progress without explicit learner confirmation.
- Do not start teaching the lesson content here — that is `/tutor-next`'s job. Just orient the learner.
