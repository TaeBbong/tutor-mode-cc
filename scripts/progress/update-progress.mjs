#!/usr/bin/env node
// Core progress read/write library plus a small CLI.
// Usage:
//   node scripts/progress/update-progress.mjs init <curriculum-id-or-path> [--force]
//   node scripts/progress/update-progress.mjs set-lesson <module-id> <lesson-id>
//   node scripts/progress/update-progress.mjs checkpoint <not_started|needs_work|passed|skipped>
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { progressPath, activeCurriculumPath, logsDir, workspaceDir } from '../utils/paths.mjs';
import { readJsonIfExists, writeJson, printJson } from '../utils/json-utils.mjs';
import { ensureDir, exists, ensureGitignore } from '../utils/fs-utils.mjs';
import {
  resolveCurriculum,
  loadActiveCurriculum,
  flattenLessons,
  findLesson,
  lessonKey,
} from '../curriculum/load-curriculum.mjs';

export const PLUGIN_VERSION = '0.1.0';
export const CHECKPOINT_STATUSES = ['not_started', 'needs_work', 'passed', 'skipped'];

export function readProgress(cwd = process.cwd()) {
  return readJsonIfExists(progressPath(cwd));
}

/** Read progress or throw a friendly error telling the learner to run /tutor-init. */
export function requireProgress(cwd = process.cwd()) {
  const progress = readProgress(cwd);
  if (!progress) {
    throw new Error(
      'No guided learning progress found in this project. Run /tutor-init to pick a curriculum first.'
    );
  }
  return progress;
}

export function saveProgress(progress, cwd = process.cwd()) {
  writeJson(progressPath(cwd), progress);
  return progress;
}

function newAttempt() {
  return {
    started_at: new Date().toISOString(),
    completed_at: null,
    hint_count: 0,
    review_count: 0,
    checkpoint_status: 'not_started',
    last_review_summary: null,
  };
}

/** Get (or lazily create) the attempt record for a lesson key. */
export function ensureAttempt(progress, key) {
  if (!progress.lesson_attempts[key]) {
    progress.lesson_attempts[key] = newAttempt();
  }
  return progress.lesson_attempts[key];
}

export function activeLessonKey(progress) {
  if (!progress.active_module_id || !progress.active_lesson_id) return null;
  return lessonKey(progress.active_module_id, progress.active_lesson_id);
}

/**
 * Initialize progress for a curriculum in the current project.
 * Refuses to overwrite existing progress unless force is set.
 */
export function initProgress(idOrPath, { force = false, cwd = process.cwd() } = {}) {
  if (exists(progressPath(cwd)) && !force) {
    throw new Error(
      `Progress already exists at ${progressPath(cwd)}. ` +
        'Pass --force to overwrite, or use /tutor-reset first.'
    );
  }
  const { curriculum, path: yamlPath } = resolveCurriculum(idOrPath);
  const first = flattenLessons(curriculum)[0];

  const progress = {
    plugin_version: PLUGIN_VERSION,
    active_curriculum_id: curriculum.id,
    active_module_id: first.module_id,
    active_lesson_id: first.lesson_id,
    curriculum_completed: false,
    completed_lessons: [],
    lesson_attempts: {},
  };
  ensureAttempt(progress, first.key);

  ensureDir(logsDir(cwd));
  writeJson(activeCurriculumPath(cwd), {
    curriculum_id: curriculum.id,
    curriculum_path: yamlPath,
    activated_at: new Date().toISOString(),
  });
  saveProgress(progress, cwd);
  const gitignore = ignoreWorkspace(cwd);
  return { progress, curriculum, gitignore };
}

/**
 * Add the tutor workspace to the project's .gitignore so it doesn't get
 * committed. Guided learning targets an individual learner, so the whole
 * `.tutor-mode-cc/` dir — per-learner progress, logs, and locally generated
 * curricula — is treated as personal and ignored by default. No-op when the
 * workspace lives outside the project (e.g. TUTOR_WORKSPACE_DIR in tests).
 */
function ignoreWorkspace(cwd) {
  const rel = path.relative(cwd, workspaceDir(cwd));
  if (!rel || rel.startsWith('..') || path.isAbsolute(rel)) {
    return { updated: false, added: [] };
  }
  const base = rel.split(path.sep).join('/');
  return ensureGitignore(cwd, [`${base}/`], {
    header: '# tutor-mode-cc: per-learner guided-learning workspace',
  });
}

/** Point the active lesson at a specific module/lesson. */
export function setActiveLesson(progress, curriculum, moduleId, lessonId, cwd = process.cwd()) {
  const entry = findLesson(curriculum, moduleId, lessonId);
  if (!entry) {
    throw new Error(`Lesson ${moduleId}/${lessonId} does not exist in curriculum ${curriculum.id}.`);
  }
  progress.active_module_id = moduleId;
  progress.active_lesson_id = lessonId;
  progress.curriculum_completed = false;
  ensureAttempt(progress, entry.key);
  return saveProgress(progress, cwd);
}

/** Set the checkpoint status of the active lesson. */
export function setCheckpointStatus(progress, status, cwd = process.cwd()) {
  if (!CHECKPOINT_STATUSES.includes(status)) {
    throw new Error(`Invalid checkpoint status "${status}". Use one of: ${CHECKPOINT_STATUSES.join(', ')}`);
  }
  const key = activeLessonKey(progress);
  if (!key) throw new Error('No active lesson to update.');
  const attempt = ensureAttempt(progress, key);
  attempt.checkpoint_status = status;
  return saveProgress(progress, cwd);
}

/**
 * Mark the active lesson as done (status must be "passed" or "skipped"),
 * then advance to the next lesson or flag the curriculum as completed.
 * Returns { progress, completed_key, next } where next is a flattened
 * lesson entry or null.
 */
export function completeActiveLesson(progress, curriculum, status, cwd = process.cwd()) {
  if (status !== 'passed' && status !== 'skipped') {
    throw new Error('A lesson can only be completed with status "passed" or "skipped".');
  }
  const key = activeLessonKey(progress);
  if (!key) throw new Error('No active lesson to complete.');

  const attempt = ensureAttempt(progress, key);
  attempt.checkpoint_status = status;
  attempt.completed_at = new Date().toISOString();
  if (!progress.completed_lessons.includes(key)) {
    progress.completed_lessons.push(key);
  }

  const flat = flattenLessons(curriculum);
  const idx = flat.findIndex((entry) => entry.key === key);
  const next = idx >= 0 && idx + 1 < flat.length ? flat[idx + 1] : null;

  if (next) {
    progress.active_module_id = next.module_id;
    progress.active_lesson_id = next.lesson_id;
    ensureAttempt(progress, next.key);
  } else {
    progress.active_module_id = null;
    progress.active_lesson_id = null;
    progress.curriculum_completed = true;
  }
  saveProgress(progress, cwd);
  return { progress, completed_key: key, next };
}

function main() {
  const [, , command, ...args] = process.argv;
  try {
    switch (command) {
      case 'init': {
        const idOrPath = args.find((a) => !a.startsWith('--'));
        if (!idOrPath) throw new Error('Usage: update-progress.mjs init <curriculum-id-or-path> [--force]');
        const force = args.includes('--force');
        const { progress, curriculum, gitignore } = initProgress(idOrPath, { force });
        printJson({ initialized: true, curriculum_id: curriculum.id, gitignore, progress });
        break;
      }
      case 'set-lesson': {
        const [moduleId, lessonId] = args;
        if (!moduleId || !lessonId) throw new Error('Usage: update-progress.mjs set-lesson <module-id> <lesson-id>');
        const progress = requireProgress();
        const loaded = loadActiveCurriculum();
        if (!loaded) throw new Error('Active curriculum could not be loaded. Run /tutor-init again.');
        printJson({ updated: true, progress: setActiveLesson(progress, loaded.curriculum, moduleId, lessonId) });
        break;
      }
      case 'checkpoint': {
        const [status] = args;
        const progress = requireProgress();
        printJson({ updated: true, progress: setCheckpointStatus(progress, status) });
        break;
      }
      default:
        console.error('Usage: update-progress.mjs <init|set-lesson|checkpoint> ...');
        process.exit(1);
    }
  } catch (err) {
    console.error(err.message);
    process.exit(1);
  }
}

if (process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  main();
}
