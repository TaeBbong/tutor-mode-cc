import test, { beforeEach, afterEach } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import {
  initProgress,
  readProgress,
  setCheckpointStatus,
  ensureAttempt,
  activeLessonKey,
} from '../scripts/progress/update-progress.mjs';
import { resetProgress } from '../scripts/progress/reset-progress.mjs';
import { recordHint } from '../scripts/tutor/record-hint.mjs';
import { recordReview } from '../scripts/tutor/record-review.mjs';

const here = path.dirname(fileURLToPath(import.meta.url));
const FIXTURE = path.join(here, 'fixtures', 'valid-curriculum.yaml');

let workspace;

beforeEach(() => {
  workspace = fs.mkdtempSync(path.join(os.tmpdir(), 'tutor-test-'));
  process.env.TUTOR_WORKSPACE_DIR = workspace;
});

afterEach(() => {
  delete process.env.TUTOR_WORKSPACE_DIR;
  fs.rmSync(workspace, { recursive: true, force: true });
});

test('progress initializes correctly with the first lesson active', () => {
  const { progress } = initProgress(FIXTURE);
  assert.equal(progress.active_curriculum_id, 'fixture-basics');
  assert.equal(progress.active_module_id, 'mod-one');
  assert.equal(progress.active_lesson_id, 'lesson-a');
  assert.deepEqual(progress.completed_lessons, []);
  assert.equal(progress.curriculum_completed, false);

  const onDisk = readProgress();
  assert.equal(onDisk.active_lesson_id, 'lesson-a');
  const attempt = onDisk.lesson_attempts['mod-one/lesson-a'];
  assert.equal(attempt.checkpoint_status, 'not_started');
  assert.equal(attempt.hint_count, 0);
  assert.ok(attempt.started_at);
});

test('init refuses to overwrite existing progress without force', () => {
  initProgress(FIXTURE);
  assert.throws(() => initProgress(FIXTURE), /already exists/);
  const { progress } = initProgress(FIXTURE, { force: true });
  assert.equal(progress.active_lesson_id, 'lesson-a');
});

test('hint count increments and escalates the hint level', () => {
  initProgress(FIXTURE);
  const first = recordHint();
  assert.equal(first.hint_count, 1);
  assert.equal(first.hint_level, 1);
  recordHint();
  recordHint();
  recordHint();
  const fifth = recordHint();
  assert.equal(fifth.hint_count, 5);
  assert.equal(fifth.hint_level, 4, 'hint level caps at 4');
  assert.equal(readProgress().lesson_attempts['mod-one/lesson-a'].hint_count, 5);
});

test('review count increments and stores the summary', () => {
  initProgress(FIXTURE);
  const result = recordReview('good start, missing empty-string case');
  assert.equal(result.review_count, 1);
  assert.equal(result.last_review_summary, 'good start, missing empty-string case');
});

test('checkpoint status updates and rejects invalid values', () => {
  initProgress(FIXTURE);
  const progress = readProgress();
  setCheckpointStatus(progress, 'needs_work');
  assert.equal(
    readProgress().lesson_attempts['mod-one/lesson-a'].checkpoint_status,
    'needs_work'
  );
  assert.throws(() => setCheckpointStatus(readProgress(), 'perfect'), /Invalid checkpoint status/);
});

test('ensureAttempt is idempotent and activeLessonKey reflects state', () => {
  initProgress(FIXTURE);
  const progress = readProgress();
  assert.equal(activeLessonKey(progress), 'mod-one/lesson-a');
  const a = ensureAttempt(progress, 'mod-one/lesson-a');
  a.hint_count = 3;
  assert.equal(ensureAttempt(progress, 'mod-one/lesson-a').hint_count, 3);
});

test('reset removes progress files', () => {
  initProgress(FIXTURE);
  assert.ok(readProgress());
  const { removed } = resetProgress();
  assert.equal(removed.length, 2);
  assert.equal(readProgress(), null);
});
