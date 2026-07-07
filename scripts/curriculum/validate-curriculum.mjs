#!/usr/bin/env node
// Validates a curriculum YAML file against schemas/curriculum.schema.json.
// Usage: node scripts/curriculum/validate-curriculum.mjs <path/to/curriculum.yaml>
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import AjvModule from 'ajv';

// ajv ships CJS; depending on Node interop the class is the default export
// itself or nested under .default.
const Ajv = AjvModule.default ?? AjvModule;
import YAML from 'yaml';
import { CURRICULUM_SCHEMA_PATH } from '../utils/paths.mjs';
import { readJson } from '../utils/json-utils.mjs';

let compiledValidator = null;

function getValidator() {
  if (!compiledValidator) {
    const ajv = new Ajv({ allErrors: true, useDefaults: true });
    compiledValidator = ajv.compile(readJson(CURRICULUM_SCHEMA_PATH));
  }
  return compiledValidator;
}

function formatErrors(errors) {
  return (errors || []).map((e) => `${e.instancePath || '(root)'} ${e.message}`);
}

/**
 * Structural checks the JSON schema cannot express:
 * duplicate ids and missing lesson files.
 */
function extraChecks(curriculum, curriculumDir) {
  const problems = [];
  const moduleIds = new Set();
  for (const mod of curriculum.modules) {
    if (moduleIds.has(mod.id)) problems.push(`duplicate module id: ${mod.id}`);
    moduleIds.add(mod.id);
    const lessonIds = new Set();
    for (const lesson of mod.lessons) {
      if (lessonIds.has(lesson.id)) {
        problems.push(`duplicate lesson id in module ${mod.id}: ${lesson.id}`);
      }
      lessonIds.add(lesson.id);
      if (lesson.lesson_file && curriculumDir) {
        const lessonPath = path.resolve(curriculumDir, lesson.lesson_file);
        if (!fs.existsSync(lessonPath)) {
          problems.push(`lesson file not found: ${lesson.lesson_file} (lesson ${mod.id}/${lesson.id})`);
        }
      }
      const validation = lesson.exercise?.validation;
      if (validation?.type === 'command' && !validation.command) {
        problems.push(`validation type is "command" but no command given (lesson ${mod.id}/${lesson.id})`);
      }
    }
  }
  return problems;
}

/**
 * Validate a parsed curriculum object.
 * Pass curriculumDir to also check that referenced lesson files exist.
 * Returns { valid, errors }.
 */
export function validateCurriculum(curriculum, curriculumDir = null) {
  const validate = getValidator();
  const errors = [];
  if (!validate(curriculum)) {
    errors.push(...formatErrors(validate.errors));
  } else {
    errors.push(...extraChecks(curriculum, curriculumDir));
  }
  return { valid: errors.length === 0, errors };
}

/** Parse and validate a curriculum YAML file. Returns { valid, errors, curriculum }. */
export function validateCurriculumFile(yamlPath) {
  if (!fs.existsSync(yamlPath)) {
    return { valid: false, errors: [`file not found: ${yamlPath}`], curriculum: null };
  }
  let curriculum;
  try {
    curriculum = YAML.parse(fs.readFileSync(yamlPath, 'utf8'));
  } catch (err) {
    return { valid: false, errors: [`YAML parse error: ${err.message}`], curriculum: null };
  }
  if (!curriculum || typeof curriculum !== 'object') {
    return { valid: false, errors: ['curriculum file is empty or not a mapping'], curriculum: null };
  }
  const result = validateCurriculum(curriculum, path.dirname(path.resolve(yamlPath)));
  return { ...result, curriculum };
}

function main() {
  const target = process.argv[2];
  if (!target) {
    console.error('Usage: node validate-curriculum.mjs <path/to/curriculum.yaml>');
    process.exit(1);
  }
  const { valid, errors, curriculum } = validateCurriculumFile(target);
  if (valid) {
    console.log(`OK: ${curriculum.id} (${curriculum.title}) is a valid curriculum.`);
    process.exit(0);
  }
  console.error(`INVALID: ${target}`);
  for (const err of errors) console.error(`  - ${err}`);
  process.exit(1);
}

if (process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  main();
}
