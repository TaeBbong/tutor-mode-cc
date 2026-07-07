import test from 'node:test';
import assert from 'node:assert/strict';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { validateCurriculumFile } from '../scripts/curriculum/validate-curriculum.mjs';
import { loadCurriculumFromFile, flattenLessons } from '../scripts/curriculum/load-curriculum.mjs';

const here = path.dirname(fileURLToPath(import.meta.url));
const fixture = (name) => path.join(here, 'fixtures', name);
const example = (name) => path.join(here, '..', 'examples', 'curricula', name, 'curriculum.yaml');

test('valid curriculum loads successfully', () => {
  const { curriculum } = loadCurriculumFromFile(fixture('valid-curriculum.yaml'));
  assert.equal(curriculum.id, 'fixture-basics');
  assert.equal(curriculum.modules.length, 2);
  const flat = flattenLessons(curriculum);
  assert.equal(flat.length, 3);
  assert.deepEqual(
    flat.map((entry) => entry.key),
    ['mod-one/lesson-a', 'mod-one/lesson-b', 'mod-two/lesson-c']
  );
});

test('invalid curriculum fails validation with errors', () => {
  const { valid, errors } = validateCurriculumFile(fixture('invalid-curriculum.yaml'));
  assert.equal(valid, false);
  assert.ok(errors.length > 0);
  assert.throws(() => loadCurriculumFromFile(fixture('invalid-curriculum.yaml')));
});

test('missing file fails gracefully', () => {
  const { valid, errors } = validateCurriculumFile(fixture('does-not-exist.yaml'));
  assert.equal(valid, false);
  assert.match(errors[0], /not found/);
});

test('bundled example curricula are valid', () => {
  for (const id of ['ios-beginner', 'get-it-analysis']) {
    const { valid, errors } = validateCurriculumFile(example(id));
    assert.deepEqual(errors, [], `${id} should have no validation errors`);
    assert.equal(valid, true);
  }
});
