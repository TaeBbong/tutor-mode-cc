#!/usr/bin/env node
// Records a review of learner work: increments the review counter and
// stores a short summary for later checkpoint context.
// Usage: node scripts/tutor/record-review.mjs "<one-line review summary>"
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import {
  requireProgress,
  activeLessonKey,
  ensureAttempt,
  saveProgress,
} from '../progress/update-progress.mjs';
import { printJson } from '../utils/json-utils.mjs';

export function recordReview(summary, cwd = process.cwd()) {
  const progress = requireProgress(cwd);
  const key = activeLessonKey(progress);
  if (!key) throw new Error('No active lesson. Run /tutor-next first.');
  const attempt = ensureAttempt(progress, key);
  attempt.review_count += 1;
  if (summary) attempt.last_review_summary = String(summary).slice(0, 500);
  saveProgress(progress, cwd);
  return {
    lesson_key: key,
    review_count: attempt.review_count,
    last_review_summary: attempt.last_review_summary,
  };
}

function main() {
  try {
    printJson(recordReview(process.argv[2] ?? null));
  } catch (err) {
    console.error(err.message);
    process.exit(2);
  }
}

if (process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  main();
}
