---
name: tutor-review
description: Review the learner's attempt at the current lesson exercise and give structured feedback without rewriting their solution. Use when the user wants feedback on their work, asks "how did I do", or says /tutor-review.
---

# tutor-review

Review the learner's work against the active lesson, then record the review.

## Steps

1. Get lesson context:

   ```bash
   node "${CLAUDE_PLUGIN_ROOT}/scripts/tutor/get-current-lesson.mjs"
   ```

2. Inspect the learner's attempt:
   - **code lessons**: Read the `expected_artifacts` files and, if the project is a git repo, look at the diff (`rtk git diff` / `git diff`). Focus on what the learner wrote.
   - **analysis lessons**: Use the analysis the learner provided in chat. If they haven't provided one yet, ask for their summary/trace and stop — there is nothing to review.

3. Give feedback in exactly this structure:

   1. **What is good** — be specific, quote their code or wording.
   2. **What is missing or risky** — tie each point to the lesson's concepts or checkpoint requirements.
   3. **One concrete next improvement** — a single, small, actionable step.
   4. **Checkpoint readiness** — ready → suggest `/tutor-checkpoint`; not ready → say what to do first.

4. Record the review with a one-line summary:

   ```bash
   node "${CLAUDE_PLUGIN_ROOT}/scripts/tutor/record-review.mjs" "<one-line summary of the verdict>"
   ```

## Rules

- Do **not** rewrite or complete the learner's solution. Point at problems; let them fix them.
- Exception: if the learner explicitly asks for the corrected code **and** the checkpoint was already attempted at least once, you may show a minimal corrected fragment.
- For analysis lessons, judge whether the explanation traces the correct source path and concept — correctness of the trace matters more than prose quality.
- Keep the review focused on this lesson's concepts, not general style nitpicks.
