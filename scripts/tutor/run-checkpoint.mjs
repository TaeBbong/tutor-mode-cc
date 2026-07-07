#!/usr/bin/env node
// Runs (or records) the checkpoint for the active lesson.
//
// Usage:
//   node scripts/tutor/run-checkpoint.mjs            # auto-run safe validation, or report what is needed
//   node scripts/tutor/run-checkpoint.mjs --result pass|fail   # record a tutor/learner-evaluated outcome
//   node scripts/tutor/run-checkpoint.mjs --skip     # learner explicitly skips this lesson
//
// Exit codes:
//   0 = passed (lesson completed, progress advanced) or skipped
//   2 = needs_work (validation failed or outcome recorded as fail)
//   3 = evaluation required (unsafe command printed for manual run, or rubric
//       requirements printed for the tutor to assess) — nothing was recorded
//   1 = unexpected error
import path from 'node:path';
import { execSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';
import { getCurrentLesson } from './get-current-lesson.mjs';
import {
  requireProgress,
  setCheckpointStatus,
  completeActiveLesson,
} from '../progress/update-progress.mjs';
import { loadActiveCurriculum } from '../curriculum/load-curriculum.mjs';
import { printJson } from '../utils/json-utils.mjs';

/**
 * Run a safe validation command in the learner's project.
 * Returns { passed, output }.
 */
function runValidationCommand(command, cwd) {
  try {
    const output = execSync(command, {
      cwd,
      encoding: 'utf8',
      stdio: ['ignore', 'pipe', 'pipe'],
      timeout: 120_000,
    });
    return { passed: true, output: output.slice(-4000) };
  } catch (err) {
    const output = [err.stdout, err.stderr, err.message]
      .filter(Boolean)
      .join('\n')
      .slice(-4000);
    return { passed: false, output };
  }
}

/** Complete the lesson and describe what comes next. */
function finish(progress, curriculum, status, extra = {}, cwd = process.cwd()) {
  const { completed_key, next } = completeActiveLesson(progress, curriculum, status, cwd);
  return {
    checkpoint_status: status,
    completed_lesson: completed_key,
    next_lesson: next
      ? { module_id: next.module_id, lesson_id: next.lesson_id, title: next.lesson.title, type: next.lesson.type }
      : null,
    curriculum_completed: next === null,
    message: next
      ? `Lesson ${completed_key} recorded as ${status}. Tell the learner to run /tutor-next to start "${next.lesson.title}".`
      : `Lesson ${completed_key} recorded as ${status}. The curriculum is complete — congratulate the learner!`,
    ...extra,
  };
}

export function runCheckpoint({ result = null, skip = false, cwd = process.cwd() } = {}) {
  const current = getCurrentLesson(cwd);
  if (current.curriculum_completed) {
    return { code: 0, body: { curriculum_completed: true, message: 'Curriculum already completed.' } };
  }
  const progress = requireProgress(cwd);
  const { curriculum } = loadActiveCurriculum(cwd);
  const lesson = current.lesson;
  const requirements = lesson.checkpoint?.requirements ?? [];

  if (skip) {
    return { code: 0, body: finish(progress, curriculum, 'skipped', {}, cwd) };
  }

  if (result === 'pass') {
    return { code: 0, body: finish(progress, curriculum, 'passed', {}, cwd) };
  }
  if (result === 'fail') {
    setCheckpointStatus(progress, 'needs_work', cwd);
    return {
      code: 2,
      body: {
        checkpoint_status: 'needs_work',
        lesson_key: current.lesson_key,
        requirements,
        message: 'Checkpoint recorded as needs_work. Tell the learner what to improve and suggest /tutor-review after their next attempt.',
      },
    };
  }

  const validation = lesson.exercise?.validation;

  // Safe command validation: run it and record the outcome automatically.
  if (validation?.type === 'command' && validation.command) {
    if (validation.safe !== true) {
      // Never auto-run commands the curriculum has not explicitly marked safe.
      return {
        code: 3,
        body: {
          checkpoint_status: 'evaluation_required',
          lesson_key: current.lesson_key,
          unsafe_command: validation.command,
          requirements,
          message:
            'This validation command is NOT marked safe, so it was not executed. ' +
            'Show the command to the learner, ask them to review and run it manually, ' +
            'then record the outcome with: node run-checkpoint.mjs --result pass|fail',
        },
      };
    }
    const { passed, output } = runValidationCommand(validation.command, cwd);
    if (passed) {
      return { code: 0, body: finish(progress, curriculum, 'passed', { validation_output: output }, cwd) };
    }
    setCheckpointStatus(progress, 'needs_work', cwd);
    return {
      code: 2,
      body: {
        checkpoint_status: 'needs_work',
        lesson_key: current.lesson_key,
        validation_output: output,
        requirements,
        message: 'Validation command failed. Walk the learner through the failure output — do not fix it for them.',
      },
    };
  }

  // Rubric / manual / no validation: the tutor evaluates against the
  // checkpoint requirements, then records --result pass|fail.
  return {
    code: 3,
    body: {
      checkpoint_status: 'evaluation_required',
      lesson_key: current.lesson_key,
      lesson_type: lesson.type,
      requirements,
      rubric: validation?.rubric ?? null,
      message:
        'Evaluate the learner against each checkpoint requirement (ask them to explain in their own words if needed). ' +
        'Then record the outcome with: node run-checkpoint.mjs --result pass|fail',
    },
  };
}

function main() {
  const args = process.argv.slice(2);
  const skip = args.includes('--skip');
  let result = null;
  const resultIdx = args.indexOf('--result');
  if (resultIdx !== -1) {
    result = args[resultIdx + 1];
    if (result !== 'pass' && result !== 'fail') {
      console.error('Usage: run-checkpoint.mjs [--skip | --result pass|fail]');
      process.exit(1);
    }
  }
  try {
    const { code, body } = runCheckpoint({ result, skip });
    printJson(body);
    process.exit(code);
  } catch (err) {
    console.error(err.message);
    process.exit(1);
  }
}

if (process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  main();
}
