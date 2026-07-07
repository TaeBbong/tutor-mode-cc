---
name: tutor-status
description: Show the learner's current guided-learning progress — active curriculum, module, lesson, completed lessons, hint usage, and checkpoint status. Use when the user asks where they are in the curriculum or says /tutor-status.
---

# tutor-status

Report the learner's current progress at a glance.

## Steps

1. Get progress:

   ```bash
   node "${CLAUDE_PLUGIN_ROOT}/scripts/progress/get-progress.mjs" --json
   ```

   If there is no progress (exit code 2), tell the learner to run `/tutor-init` and stop.

2. Get current lesson details:

   ```bash
   node "${CLAUDE_PLUGIN_ROOT}/scripts/tutor/get-current-lesson.mjs"
   ```

## Response format

Report concisely:

- **Curriculum**: title and id
- **Module**: active module title
- **Lesson**: active lesson title and type (code / analysis / ...)
- **Completed**: N of M lessons (compute M from the curriculum's total lesson count)
- **Hints used** for the current lesson
- **Checkpoint status**: not_started / needs_work / passed / skipped
- **Next recommended action**, chosen like this:
  - checkpoint `passed` → run `/tutor-next`
  - `needs_work` → improve the attempt, then `/tutor-review`
  - `not_started` and the learner has not begun → `/tutor-next` to get the task
  - learner has an attempt in progress → `/tutor-review` or `/tutor-checkpoint`
  - curriculum completed → congratulate; suggest `/tutor-init` with another pack

Do not teach lesson content here; keep this a status report.
