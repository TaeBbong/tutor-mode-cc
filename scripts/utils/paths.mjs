import path from 'node:path';
import { fileURLToPath } from 'node:url';

/** Absolute path to the plugin root (the directory containing .claude-plugin/). */
export const PLUGIN_ROOT = path.resolve(
  path.dirname(fileURLToPath(import.meta.url)),
  '..',
  '..'
);

export const SCHEMAS_DIR = path.join(PLUGIN_ROOT, 'schemas');
export const CURRICULUM_SCHEMA_PATH = path.join(SCHEMAS_DIR, 'curriculum.schema.json');
export const PROGRESS_SCHEMA_PATH = path.join(SCHEMAS_DIR, 'progress.schema.json');

/** Built-in example curriculum packs shipped with the plugin. */
export const EXAMPLES_CURRICULA_DIR = path.join(PLUGIN_ROOT, 'examples', 'curricula');

/**
 * The learner workspace lives in the user's project, not in the plugin
 * directory. TUTOR_WORKSPACE_DIR overrides it (used by tests).
 */
export function workspaceDir(cwd = process.cwd()) {
  return process.env.TUTOR_WORKSPACE_DIR || path.join(cwd, '.tutor-mode-cc');
}

export function progressPath(cwd = process.cwd()) {
  return path.join(workspaceDir(cwd), 'progress.json');
}

export function activeCurriculumPath(cwd = process.cwd()) {
  return path.join(workspaceDir(cwd), 'active-curriculum.json');
}

export function logsDir(cwd = process.cwd()) {
  return path.join(workspaceDir(cwd), 'logs');
}

/**
 * Curriculum packs generated for (and stored inside) the learner's project.
 * tutor-init writes auto-generated curricula here so they persist per-project
 * and show up in future listings.
 */
export function projectCurriculaDir(cwd = process.cwd()) {
  return path.join(workspaceDir(cwd), 'curricula');
}

/**
 * Directories scanned for curriculum packs. Extra directories can be added
 * with the TUTOR_CURRICULA_DIRS env var (path-delimiter separated). The
 * learner's project curricula dir is scanned last so generated packs are
 * discoverable by id and appear in listings.
 */
export function curriculaSearchDirs(cwd = process.cwd()) {
  const dirs = [EXAMPLES_CURRICULA_DIR];
  if (process.env.TUTOR_CURRICULA_DIRS) {
    dirs.push(...process.env.TUTOR_CURRICULA_DIRS.split(path.delimiter).filter(Boolean));
  }
  dirs.push(projectCurriculaDir(cwd));
  return dirs;
}
