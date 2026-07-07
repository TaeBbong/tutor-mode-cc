#!/usr/bin/env node
// Prints the learner's progress for the current project.
// Usage: node scripts/progress/get-progress.mjs [--json]
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { progressPath } from '../utils/paths.mjs';
import { printJson } from '../utils/json-utils.mjs';
import { readProgress, activeLessonKey } from './update-progress.mjs';

export { readProgress };

function main() {
  const progress = readProgress();
  if (!progress) {
    console.error(
      `No progress file at ${progressPath()}. Run /tutor-init to start a curriculum.`
    );
    process.exit(2);
  }
  if (process.argv.includes('--json')) {
    printJson(progress);
    return;
  }
  const key = activeLessonKey(progress);
  const attempt = key ? progress.lesson_attempts[key] : null;
  console.log(`Curriculum: ${progress.active_curriculum_id}`);
  if (progress.curriculum_completed) {
    console.log('Status: curriculum completed 🎉');
  } else {
    console.log(`Active lesson: ${key ?? '(none)'}`);
    if (attempt) {
      console.log(`  checkpoint: ${attempt.checkpoint_status}`);
      console.log(`  hints used: ${attempt.hint_count}`);
      console.log(`  reviews: ${attempt.review_count}`);
    }
  }
  console.log(`Completed lessons: ${progress.completed_lessons.length}`);
  for (const done of progress.completed_lessons) console.log(`  - ${done}`);
}

if (process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  main();
}
