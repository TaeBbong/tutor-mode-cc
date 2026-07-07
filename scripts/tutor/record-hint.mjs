#!/usr/bin/env node
// Increments the hint counter for the active lesson and prints which
// hint level the tutor should give next.
// Usage: node scripts/tutor/record-hint.mjs
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import {
  requireProgress,
  activeLessonKey,
  ensureAttempt,
  saveProgress,
} from '../progress/update-progress.mjs';
import { printJson } from '../utils/json-utils.mjs';

export const HINT_LEVELS = {
  1: 'conceptual nudge — point at the underlying concept, no specifics',
  2: 'specific direction — name the file, symbol, or approach to look at',
  3: 'partial pseudocode or a concrete file-level walkthrough',
  4: 'minimal code or answer fragment — still not the full solution',
};

export function recordHint(cwd = process.cwd()) {
  const progress = requireProgress(cwd);
  const key = activeLessonKey(progress);
  if (!key) throw new Error('No active lesson. Run /tutor-next first.');
  const attempt = ensureAttempt(progress, key);
  attempt.hint_count += 1;
  saveProgress(progress, cwd);
  const level = Math.min(attempt.hint_count, 4);
  return {
    lesson_key: key,
    hint_count: attempt.hint_count,
    hint_level: level,
    hint_guidance: HINT_LEVELS[level],
  };
}

function main() {
  try {
    printJson(recordHint());
  } catch (err) {
    console.error(err.message);
    process.exit(2);
  }
}

if (process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  main();
}
