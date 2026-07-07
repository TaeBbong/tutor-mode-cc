import test, { beforeEach, afterEach } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import {
  initProgress,
  readProgress,
  completeActiveLesson,
} from '../scripts/progress/update-progress.mjs';
import { loadActiveCurriculum } from '../scripts/curriculum/load-curriculum.mjs';
import { getCurrentLesson } from '../scripts/tutor/get-current-lesson.mjs';
import { getNextLesson } from '../scripts/tutor/get-next-lesson.mjs';
import { runCheckpoint } from '../scripts/tutor/run-checkpoint.mjs';

const here = path.dirname(fileURLToPath(import.meta.url));
const FIXTURE = path.join(here, 'fixtures', 'valid-curriculum.yaml');

let workspace;

beforeEach(() => {
  workspace = fs.mkdtempSync(path.join(os.tmpdir(), 'tutor-test-'));
  process.env.TUTOR_WORKSPACE_DIR = workspace;
  initProgress(FIXTURE);
});

afterEach(() => {
  delete process.env.TUTOR_WORKSPACE_DIR;
  fs.rmSync(workspace, { recursive: true, force: true });
});

test('current and next lesson resolve without advancing', () => {
  const current = getCurrentLesson();
  assert.equal(current.lesson_key, 'mod-one/lesson-a');
  assert.equal(current.lesson.type, 'code');

  const next = getNextLesson();
  assert.equal(next.current_key, 'mod-one/lesson-a');
  assert.equal(next.next.lesson_id, 'lesson-b');
  // Peeking must not move the active lesson.
  assert.equal(readProgress().active_lesson_id, 'lesson-a');
});

test('completing a lesson advances to the next lesson', () => {
  const progress = readProgress();
  const { curriculum } = loadActiveCurriculum();
  const { completed_key, next } = completeActiveLesson(progress, curriculum, 'passed');

  assert.equal(completed_key, 'mod-one/lesson-a');
  assert.equal(next.key, 'mod-one/lesson-b');

  const onDisk = readProgress();
  assert.deepEqual(onDisk.completed_lessons, ['mod-one/lesson-a']);
  assert.equal(onDisk.active_lesson_id, 'lesson-b');
  assert.equal(onDisk.lesson_attempts['mod-one/lesson-a'].checkpoint_status, 'passed');
  assert.ok(onDisk.lesson_attempts['mod-one/lesson-a'].completed_at);
  assert.equal(onDisk.lesson_attempts['mod-one/lesson-b'].checkpoint_status, 'not_started');
});

test('completing across a module boundary and finishing the curriculum', () => {
  let progress = readProgress();
  const { curriculum } = loadActiveCurriculum();
  completeActiveLesson(progress, curriculum, 'passed'); // a -> b
  progress = readProgress();
  const step = completeActiveLesson(progress, curriculum, 'skipped'); // b -> c (module two)
  assert.equal(step.next.module_id, 'mod-two');

  progress = readProgress();
  const last = completeActiveLesson(progress, curriculum, 'passed'); // c -> done
  assert.equal(last.next, null);

  const onDisk = readProgress();
  assert.equal(onDisk.curriculum_completed, true);
  assert.equal(onDisk.active_lesson_id, null);
  assert.equal(onDisk.completed_lessons.length, 3);
  assert.equal(onDisk.lesson_attempts['mod-one/lesson-b'].checkpoint_status, 'skipped');
});

test('completeActiveLesson rejects non-terminal statuses', () => {
  const progress = readProgress();
  const { curriculum } = loadActiveCurriculum();
  assert.throws(() => completeActiveLesson(progress, curriculum, 'needs_work'));
});

test('runCheckpoint auto-runs a safe validation command and advances', () => {
  // lesson-a's fixture validation is `node -e "process.exit(0)"` with safe: true.
  const { code, body } = runCheckpoint();
  assert.equal(code, 0);
  assert.equal(body.checkpoint_status, 'passed');
  assert.equal(body.next_lesson.lesson_id, 'lesson-b');
  assert.equal(readProgress().active_lesson_id, 'lesson-b');
});

test('runCheckpoint requires evaluation for rubric lessons and records results', () => {
  runCheckpoint(); // pass lesson-a via safe command; now on lesson-b (rubric)
  const pending = runCheckpoint();
  assert.equal(pending.code, 3);
  assert.equal(pending.body.checkpoint_status, 'evaluation_required');
  assert.ok(pending.body.requirements.length > 0);
  // Nothing recorded yet.
  assert.equal(
    readProgress().lesson_attempts['mod-one/lesson-b'].checkpoint_status,
    'not_started'
  );

  const failed = runCheckpoint({ result: 'fail' });
  assert.equal(failed.code, 2);
  assert.equal(
    readProgress().lesson_attempts['mod-one/lesson-b'].checkpoint_status,
    'needs_work'
  );

  const passed = runCheckpoint({ result: 'pass' });
  assert.equal(passed.code, 0);
  assert.equal(readProgress().active_lesson_id, 'lesson-c');
});

test('runCheckpoint --skip records skipped and advances', () => {
  const { code, body } = runCheckpoint({ skip: true });
  assert.equal(code, 0);
  assert.equal(body.checkpoint_status, 'skipped');
  const onDisk = readProgress();
  assert.equal(onDisk.lesson_attempts['mod-one/lesson-a'].checkpoint_status, 'skipped');
  assert.equal(onDisk.active_lesson_id, 'lesson-b');
});
