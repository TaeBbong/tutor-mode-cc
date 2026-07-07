#!/usr/bin/env node
// Prints the active lesson (metadata, exercise, checkpoint, attempt state) as JSON.
// Usage: node scripts/tutor/get-current-lesson.mjs
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { loadActiveCurriculum, findLesson } from '../curriculum/load-curriculum.mjs';
import { requireProgress, activeLessonKey, ensureAttempt } from '../progress/update-progress.mjs';
import { printJson } from '../utils/json-utils.mjs';

/**
 * Resolve the learner's current lesson. Returns
 * { curriculum, entry, attempt, lesson_file_path } or a completed marker.
 */
export function getCurrentLesson(cwd = process.cwd()) {
  const progress = requireProgress(cwd);
  const loaded = loadActiveCurriculum(cwd);
  if (!loaded) {
    throw new Error('Active curriculum could not be loaded. Run /tutor-init again.');
  }
  const { curriculum, dir } = loaded;

  if (progress.curriculum_completed || !activeLessonKey(progress)) {
    return { curriculum_completed: true, curriculum, progress };
  }

  const entry = findLesson(curriculum, progress.active_module_id, progress.active_lesson_id);
  if (!entry) {
    throw new Error(
      `Active lesson ${activeLessonKey(progress)} is not in curriculum ${curriculum.id}. ` +
        'The curriculum may have changed; consider /tutor-reset.'
    );
  }
  const attempt = ensureAttempt(progress, entry.key);
  return {
    curriculum_completed: false,
    curriculum_id: curriculum.id,
    curriculum_title: curriculum.title,
    module_id: entry.module_id,
    module_title: entry.module_title,
    lesson: entry.lesson,
    lesson_key: entry.key,
    lesson_file_path: entry.lesson.lesson_file
      ? path.resolve(dir, entry.lesson.lesson_file)
      : null,
    attempt,
    progress,
  };
}

function main() {
  try {
    const result = getCurrentLesson();
    if (result.curriculum_completed) {
      printJson({
        curriculum_completed: true,
        curriculum_id: result.curriculum.id,
        message: 'All lessons are completed. Congratulate the learner and suggest a next curriculum.',
      });
      return;
    }
    const { progress, ...rest } = result;
    printJson(rest);
  } catch (err) {
    console.error(err.message);
    process.exit(2);
  }
}

if (process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  main();
}
