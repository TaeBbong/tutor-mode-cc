---
name: tutor-checkpoint
description: Validate whether the learner passed the current lesson checkpoint — run safe validation commands, evaluate rubric requirements, update progress, and unlock the next lesson. Use when the user wants to complete a lesson, pass a checkpoint, or says /tutor-checkpoint.
---

# tutor-checkpoint

Decide whether the learner can move forward, and record the outcome.

## Steps

1. Run the checkpoint script:

   ```bash
   node "${CLAUDE_PLUGIN_ROOT}/scripts/tutor/run-checkpoint.mjs"
   ```

2. Act on the exit code / JSON:

   - **Exit 0, passed** — the lesson had a safe validation command and it succeeded. Progress advanced automatically. Congratulate briefly, summarize what they learned in 1–2 sentences, and tell them to run `/tutor-next`.

   - **Exit 2, needs_work** — validation failed. Show the relevant part of `validation_output`, explain what it means, and give the learner their next fix attempt as a task. Do not fix it for them.

   - **Exit 3, evaluation_required** — two cases:
     - `unsafe_command` present: the curriculum's validation command is **not marked safe**, so it was not executed. Show the command verbatim, ask the learner to review and run it manually, and wait for them to report the result. Never run it yourself.
     - Otherwise (rubric/manual/no validation): evaluate the learner against each `requirements` item. For explanation requirements, ask the learner to explain in their own words if they haven't already — do not answer for them. Judge honestly against their actual responses and work.

3. Record an evaluated outcome (only for the exit-3 case, after evaluation):

   ```bash
   node "${CLAUDE_PLUGIN_ROOT}/scripts/tutor/run-checkpoint.mjs" --result pass
   node "${CLAUDE_PLUGIN_ROOT}/scripts/tutor/run-checkpoint.mjs" --result fail
   ```

   `--result pass` marks the lesson completed and advances to the next lesson.

4. **Skipping**: only when the learner explicitly says they want to skip this lesson, confirm once, then:

   ```bash
   node "${CLAUDE_PLUGIN_ROOT}/scripts/tutor/run-checkpoint.mjs" --skip
   ```

   This records the lesson as `skipped` (not passed) and advances.

## Rules

- Never record `--result pass` unless every checkpoint requirement is genuinely met by the learner's own work and explanations.
- A lesson is only completed via this flow — never edit progress.json directly.
- After a pass or skip, always end by telling the learner to run `/tutor-next` (or congratulate them if the curriculum is complete).
- If requirements are partially met, prefer `--result fail` with encouraging, specific feedback over a generous pass.
