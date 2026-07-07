#!/usr/bin/env node
// Shows what comes after the active lesson. Does NOT advance progress —
// advancing happens only through run-checkpoint.mjs (passed or skipped).
// Usage: node scripts/tutor/get-next-lesson.mjs
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { loadActiveCurriculum, nextLessonAfter } from '../curriculum/load-curriculum.mjs';
import { requireProgress, activeLessonKey } from '../progress/update-progress.mjs';
import { printJson } from '../utils/json-utils.mjs';

export function getNextLesson(cwd = process.cwd()) {
  const progress = requireProgress(cwd);
  const loaded = loadActiveCurriculum(cwd);
  if (!loaded) {
    throw new Error('Active curriculum could not be loaded. Run /tutor-init again.');
  }
  if (progress.curriculum_completed || !activeLessonKey(progress)) {
    return { curriculum_completed: true, next: null };
  }
  const next = nextLessonAfter(
    loaded.curriculum,
    progress.active_module_id,
    progress.active_lesson_id
  );
  return {
    curriculum_completed: false,
    current_key: activeLessonKey(progress),
    current_checkpoint_status:
      progress.lesson_attempts[activeLessonKey(progress)]?.checkpoint_status ?? 'not_started',
    next: next
      ? { module_id: next.module_id, lesson_id: next.lesson_id, title: next.lesson.title, type: next.lesson.type }
      : null,
    note: 'Progress only advances when run-checkpoint.mjs records a pass or an explicit skip.',
  };
}

function main() {
  try {
    printJson(getNextLesson());
  } catch (err) {
    console.error(err.message);
    process.exit(2);
  }
}

if (process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  main();
}
