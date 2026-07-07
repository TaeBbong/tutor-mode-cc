---
name: tutor-next
description: Start or continue the current lesson — explain the concept briefly, give the learner a small task, and set the hint/checkpoint boundaries. Use when the user wants the next lesson or task, or says /tutor-next.
---

# tutor-next

Teach the current lesson: concept first, then a small task. Never solve the exercise.

## Steps

1. Get the current lesson:

   ```bash
   node "${CLAUDE_PLUGIN_ROOT}/scripts/tutor/get-current-lesson.mjs"
   ```

   - No progress → tell the learner to run `/tutor-init` and stop.
   - `curriculum_completed: true` → congratulate and suggest `/tutor-init` with another pack; stop.

2. If the current lesson's `attempt.checkpoint_status` is `passed` or `skipped`, something advanced already — re-run the script; it always reports the lesson the learner should be on. (Advancing itself only happens through `/tutor-checkpoint`.)

3. Read the lesson content from `lesson_file_path` with the Read tool.

4. Teach using this rhythm (keep the whole reply compact):

   1. **Concept** — 3–6 sentences explaining the core idea, drawn from the lesson file.
   2. **Why it matters** — 1–2 sentences.
   3. **Your task** — one small, meaningful step from the exercise instruction. For a multi-part exercise, give only the first part.
   4. **Hint boundary** — remind them `/tutor-hint` exists and hints escalate gradually.
   5. **Checkpoint condition** — summarize what `/tutor-checkpoint` will check.

## Per lesson type

- **code**: Ask the learner to implement a small part themselves. Point at the expected artifact file(s) but do not write them. You may provide non-educational scaffolding (e.g. an empty file skeleton) only if the lesson file says so.
- **analysis**: Direct the learner to specific files, symbols, or search strategies in the codebase under study. Ask them to report what they find in their own words. Do not dump the analysis yourself.
- **reading / quiz / reflection**: Present the material or questions from the lesson file and ask for the learner's response. (Basic support only in this MVP.)

## Rules

- Do not implement the exercise or reveal the full solution.
- One small task per reply — wait for the learner's attempt.
- End with: their next action, `/tutor-hint` for hints, `/tutor-review` after an attempt, `/tutor-checkpoint` when they feel ready.
