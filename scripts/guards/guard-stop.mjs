#!/usr/bin/env node
// Stop hook: when a lesson is active and not passed, make sure the tutor's
// final message leaves the learner with a clear next action (task, hint
// command, checkpoint command). Blocks at most once per stop thanks to
// stop_hook_active, so it can never loop.
import fs from 'node:fs';
import { readStdin, printJson } from '../utils/json-utils.mjs';
import { readProgress, activeLessonKey } from '../progress/update-progress.mjs';

/** Extract the text of the last assistant message from a transcript .jsonl file. */
function lastAssistantText(transcriptPath) {
  try {
    const lines = fs.readFileSync(transcriptPath, 'utf8').trim().split('\n');
    for (let i = lines.length - 1; i >= 0; i--) {
      let entry;
      try {
        entry = JSON.parse(lines[i]);
      } catch {
        continue;
      }
      if (entry.type !== 'assistant') continue;
      const content = entry.message?.content;
      if (typeof content === 'string') return content;
      if (Array.isArray(content)) {
        const text = content
          .filter((block) => block.type === 'text')
          .map((block) => block.text)
          .join('\n');
        if (text) return text;
      }
    }
  } catch {
    // Unreadable transcript: fail open.
  }
  return null;
}

async function main() {
  let input = {};
  try {
    input = JSON.parse(await readStdin());
  } catch {
    process.exit(0);
  }

  // Never loop: if we already blocked once this stop, let it end.
  if (input.stop_hook_active) process.exit(0);

  const cwd = input.cwd || process.cwd();
  const progress = readProgress(cwd);
  if (!progress || progress.curriculum_completed) process.exit(0);

  const key = activeLessonKey(progress);
  if (!key) process.exit(0);
  const attempt = progress.lesson_attempts[key];

  const text = lastAssistantText(input.transcript_path);
  if (!text) process.exit(0);

  // Lenient keyword check — we only intervene when the reply clearly gives
  // the learner nothing to act on.
  const mentionsNextAction =
    /\/tutor-(hint|checkpoint|next|review|status)/i.test(text) ||
    /(your (next )?task|next step|try (to|implementing|writing)|checkpoint|hint)/i.test(text);

  if (attempt?.checkpoint_status === 'passed') {
    if (!/\/tutor-next/i.test(text)) {
      printJson({
        decision: 'block',
        reason:
          `[tutor-mode-cc] The active lesson (${key}) checkpoint has passed. ` +
          'End your reply by telling the learner to run /tutor-next to start the next lesson.',
      });
    }
    process.exit(0);
  }

  if (!mentionsNextAction) {
    printJson({
      decision: 'block',
      reason:
        `[tutor-mode-cc] The lesson ${key} is still in progress (checkpoint: ${attempt?.checkpoint_status ?? 'not_started'}). ` +
        'Before ending, restate for the learner: (1) the current task, (2) their concrete next action, ' +
        '(3) that /tutor-hint gives a progressive hint, and (4) that /tutor-checkpoint validates the lesson. Keep it brief.',
    });
  }
  process.exit(0);
}

main().catch(() => process.exit(0));
