#!/usr/bin/env node
// Lists available curriculum packs from the plugin's examples directory
// and any extra directories in TUTOR_CURRICULA_DIRS.
// Usage: node scripts/curriculum/list-curricula.mjs [--json]
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { curriculaSearchDirs } from '../utils/paths.mjs';
import { listSubdirs } from '../utils/fs-utils.mjs';
import { printJson } from '../utils/json-utils.mjs';
import { validateCurriculumFile } from './validate-curriculum.mjs';

export function listCurricula() {
  const results = [];
  const seenIds = new Set();
  for (const dir of curriculaSearchDirs()) {
    for (const sub of listSubdirs(dir)) {
      const yamlPath = path.join(dir, sub, 'curriculum.yaml');
      if (!fs.existsSync(yamlPath)) continue;
      const { valid, errors, curriculum } = validateCurriculumFile(yamlPath);
      const id = curriculum?.id ?? sub;
      if (seenIds.has(id)) continue;
      seenIds.add(id);
      results.push({
        id,
        title: curriculum?.title ?? '(unreadable)',
        level: curriculum?.level ?? null,
        description: curriculum?.description ?? null,
        estimated_hours: curriculum?.estimated_hours ?? null,
        lesson_count: valid
          ? curriculum.modules.reduce((n, m) => n + m.lessons.length, 0)
          : null,
        path: yamlPath,
        valid,
        errors: valid ? [] : errors,
      });
    }
  }
  return results;
}

function main() {
  const asJson = process.argv.includes('--json');
  const curricula = listCurricula();
  if (asJson) {
    printJson({ curricula });
    return;
  }
  if (curricula.length === 0) {
    console.log('No curriculum packs found.');
    return;
  }
  console.log('Available curricula:\n');
  for (const c of curricula) {
    const status = c.valid ? '' : '  [INVALID]';
    console.log(`- ${c.id}${status}`);
    console.log(`    title: ${c.title}`);
    if (c.level) console.log(`    level: ${c.level}`);
    if (c.lesson_count != null) console.log(`    lessons: ${c.lesson_count}`);
    if (c.description) console.log(`    description: ${c.description}`);
    console.log(`    path: ${c.path}`);
  }
}

if (process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  main();
}
