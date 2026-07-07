#!/usr/bin/env node
// Loads (and validates) a curriculum by id or by path to its curriculum.yaml.
// Usage: node scripts/curriculum/load-curriculum.mjs <curriculum-id | path/to/curriculum.yaml>
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { curriculaSearchDirs, activeCurriculumPath } from '../utils/paths.mjs';
import { readJsonIfExists, printJson } from '../utils/json-utils.mjs';
import { validateCurriculumFile } from './validate-curriculum.mjs';

/** Load and validate a curriculum from a curriculum.yaml path. Throws on invalid. */
export function loadCurriculumFromFile(yamlPath) {
  const resolved = path.resolve(yamlPath);
  const { valid, errors, curriculum } = validateCurriculumFile(resolved);
  if (!valid) {
    const err = new Error(`Invalid curriculum at ${resolved}:\n  - ${errors.join('\n  - ')}`);
    err.validationErrors = errors;
    throw err;
  }
  return { curriculum, path: resolved, dir: path.dirname(resolved) };
}

/** Find a curriculum.yaml for the given id across the curricula search dirs. */
export function findCurriculumById(id) {
  for (const dir of curriculaSearchDirs()) {
    const candidate = path.join(dir, id, 'curriculum.yaml');
    if (fs.existsSync(candidate)) return candidate;
  }
  return null;
}

/** Resolve an id or a file/directory path to a loaded curriculum. Throws if not found/invalid. */
export function resolveCurriculum(idOrPath) {
  if (fs.existsSync(idOrPath)) {
    const stat = fs.statSync(idOrPath);
    const yamlPath = stat.isDirectory() ? path.join(idOrPath, 'curriculum.yaml') : idOrPath;
    return loadCurriculumFromFile(yamlPath);
  }
  const found = findCurriculumById(idOrPath);
  if (!found) {
    throw new Error(
      `Curriculum "${idOrPath}" not found. Run list-curricula.mjs to see available packs, ` +
        'or pass a path to a curriculum.yaml file.'
    );
  }
  return loadCurriculumFromFile(found);
}

/**
 * Load the curriculum the learner activated via tutor-init.
 * Reads .tutor-mode-cc/active-curriculum.json for the stored path.
 * Returns null when nothing is initialized.
 */
export function loadActiveCurriculum(cwd = process.cwd()) {
  const active = readJsonIfExists(activeCurriculumPath(cwd));
  if (!active?.curriculum_path) return null;
  return loadCurriculumFromFile(active.curriculum_path);
}

/** Canonical key used in progress.json for a lesson. */
export function lessonKey(moduleId, lessonId) {
  return `${moduleId}/${lessonId}`;
}

/** Flatten modules/lessons into an ordered list for navigation. */
export function flattenLessons(curriculum) {
  const flat = [];
  for (const mod of curriculum.modules) {
    for (const lesson of mod.lessons) {
      flat.push({
        module_id: mod.id,
        module_title: mod.title,
        lesson_id: lesson.id,
        key: lessonKey(mod.id, lesson.id),
        lesson,
      });
    }
  }
  return flat;
}

/** Find a flattened lesson entry by module and lesson id. Returns null if absent. */
export function findLesson(curriculum, moduleId, lessonId) {
  return (
    flattenLessons(curriculum).find(
      (entry) => entry.module_id === moduleId && entry.lesson_id === lessonId
    ) || null
  );
}

/** The flattened lesson entry after the given one, or null at the end. */
export function nextLessonAfter(curriculum, moduleId, lessonId) {
  const flat = flattenLessons(curriculum);
  const idx = flat.findIndex(
    (entry) => entry.module_id === moduleId && entry.lesson_id === lessonId
  );
  if (idx === -1 || idx + 1 >= flat.length) return null;
  return flat[idx + 1];
}

function main() {
  const target = process.argv[2];
  if (!target) {
    console.error('Usage: node load-curriculum.mjs <curriculum-id | path/to/curriculum.yaml>');
    process.exit(1);
  }
  try {
    const { curriculum, path: yamlPath } = resolveCurriculum(target);
    printJson({ path: yamlPath, curriculum });
  } catch (err) {
    console.error(err.message);
    process.exit(1);
  }
}

if (process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  main();
}
