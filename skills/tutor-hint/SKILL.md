---
name: tutor-hint
description: Give the learner a progressive hint for the active lesson — conceptual nudge first, escalating to pseudocode and minimal snippets only after repeated requests. Use when the user is stuck, asks for a hint, or says /tutor-hint.
---

# tutor-hint

Provide one hint, escalated by how many hints this lesson has already used.

## Steps

1. Record the hint (this increments the counter and returns the level to use):

   ```bash
   node "${CLAUDE_PLUGIN_ROOT}/scripts/tutor/record-hint.mjs"
   ```

   If it errors because there is no active lesson, point the learner to `/tutor-init` or `/tutor-next`.

2. Get lesson context if you don't already have it:

   ```bash
   node "${CLAUDE_PLUGIN_ROOT}/scripts/tutor/get-current-lesson.mjs"
   ```

3. Give ONE hint matching the returned `hint_level`:

   | Level | What to give |
   |-------|--------------|
   | 1 | Conceptual nudge — restate the underlying concept; no file names, no code. |
   | 2 | Specific direction — name the file, function, symbol, or approach to look at. |
   | 3 | Partial pseudocode (code lessons) or a file-level walkthrough (analysis lessons). Leave the actual writing to the learner. |
   | 4+ | Minimal code or answer fragment — the smallest piece that unblocks them. Still not the complete solution. |

## Rules

- One hint per invocation. Do not stack levels.
- Never jump ahead of the recorded level, even if the learner asks for "the answer" — that request should go through the checkpoint/skip flow instead.
- After the hint, restate the learner's next action in one sentence and mention `/tutor-review` for feedback on an attempt.
- If `hint_count` is 4 or more and the learner is still stuck, gently suggest: attempt the checkpoint anyway, or explicitly skip the lesson via `/tutor-checkpoint` (recorded as skipped).
