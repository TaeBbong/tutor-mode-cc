---
name: tutor-reset
description: Reset guided-learning state for this project after explicit confirmation — deletes .tutor-mode-cc/progress.json. Use when the user wants to start over, switch curricula, or says /tutor-reset.
---

# tutor-reset

Reset the learner's progress. This is destructive, so confirm first.

## Steps

1. Show what would be deleted:

   ```bash
   node "${CLAUDE_PLUGIN_ROOT}/scripts/progress/get-progress.mjs"
   ```

   If there is no progress, say so and stop.

2. **Ask the learner to confirm** they want to delete this progress (mention the curriculum name and how many lessons they completed). Do not proceed without an explicit yes in their reply.

3. After confirmation:

   ```bash
   node "${CLAUDE_PLUGIN_ROOT}/scripts/progress/reset-progress.mjs" --confirm
   ```

4. Tell the learner progress was reset and suggest `/tutor-init` to start a curriculum.

## Rules

- Never run the reset script with `--confirm` before the learner has confirmed in this conversation.
- If the learner only wants to switch lessons (not wipe history), suggest `/tutor-checkpoint --skip` flow or re-initialization instead, and explain the difference.
