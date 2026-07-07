#!/usr/bin/env node
// Deletes learner progress for the current project.
// Requires --confirm so it is never destructive by accident.
// Usage: node scripts/progress/reset-progress.mjs --confirm [--keep-curriculum]
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { progressPath, activeCurriculumPath } from '../utils/paths.mjs';
import { exists, removeFile } from '../utils/fs-utils.mjs';
import { printJson } from '../utils/json-utils.mjs';

/**
 * Remove progress.json (and active-curriculum.json unless keepCurriculum).
 * Returns a summary of what was removed.
 */
export function resetProgress({ keepCurriculum = false, cwd = process.cwd() } = {}) {
  const removed = [];
  if (exists(progressPath(cwd))) {
    removeFile(progressPath(cwd));
    removed.push(progressPath(cwd));
  }
  if (!keepCurriculum && exists(activeCurriculumPath(cwd))) {
    removeFile(activeCurriculumPath(cwd));
    removed.push(activeCurriculumPath(cwd));
  }
  return { removed };
}

function main() {
  if (!process.argv.includes('--confirm')) {
    console.error('Refusing to reset without --confirm.');
    console.error(`This would delete: ${progressPath()}`);
    console.error('Ask the learner to confirm, then re-run with --confirm.');
    process.exit(2);
  }
  const result = resetProgress({ keepCurriculum: process.argv.includes('--keep-curriculum') });
  if (result.removed.length === 0) {
    console.log('Nothing to reset: no progress files found.');
  } else {
    printJson({ reset: true, ...result });
  }
}

if (process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  main();
}
