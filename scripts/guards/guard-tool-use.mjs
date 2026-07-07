#!/usr/bin/env node
// PreToolUse hook: light guardrails during an active lesson.
// - Blocks obviously destructive shell commands.
// - Asks for confirmation when Claude tries to write the lesson's expected
//   artifact files before the checkpoint passed (the learner should write those).
// Fails open: any internal error results in "allow".
import path from 'node:path';
import { readStdin, printJson } from '../utils/json-utils.mjs';
import { readProgress, activeLessonKey } from '../progress/update-progress.mjs';
import { loadActiveCurriculum, findLesson } from '../curriculum/load-curriculum.mjs';

const DESTRUCTIVE_PATTERNS = [
  /\brm\s+(-[a-z]*r[a-z]*f|-[a-z]*f[a-z]*r)[a-z]*\s+(\/|~|\$HOME|\.)(\s|$)/i,
  /\brm\s+-rf?\s+\*/i,
  /\bgit\s+reset\s+--hard\b/i,
  /\bgit\s+clean\s+-[a-z]*f/i,
  /\bgit\s+push\s+.*--force\b/i,
  /\brmdir\s+\/s\b/i,
  /\bdel\s+\/[sf]\b/i,
  /\bRemove-Item\b.*-Recurse\b.*-Force\b/i,
  /\bformat\s+[a-z]:/i,
  /\bmkfs\b/i,
];

function decide(decision, reason) {
  printJson({
    hookSpecificOutput: {
      hookEventName: 'PreToolUse',
      permissionDecision: decision,
      permissionDecisionReason: reason,
    },
  });
  process.exit(0);
}

async function main() {
  let input = {};
  try {
    input = JSON.parse(await readStdin());
  } catch {
    process.exit(0);
  }

  const cwd = input.cwd || process.cwd();
  const toolName = input.tool_name ?? '';
  const toolInput = input.tool_input ?? {};

  const progress = readProgress(cwd);
  if (!progress || progress.curriculum_completed) process.exit(0);

  // 1. Destructive shell commands are blocked while tutor mode is active.
  if (toolName === 'Bash' && typeof toolInput.command === 'string') {
    const command = toolInput.command;
    if (DESTRUCTIVE_PATTERNS.some((re) => re.test(command))) {
      decide(
        'deny',
        '[tutor-mode-cc] Blocked a destructive-looking command during an active lesson. ' +
          'If this is genuinely needed, the learner should run it manually.'
      );
    }
    if (/\.tutor-mode-cc[\\/](progress|active-curriculum)\.json/.test(command) && /\b(rm|del|Remove-Item|>|echo)\b/i.test(command)) {
      decide(
        'ask',
        '[tutor-mode-cc] This command touches the tutor progress files directly. Use /tutor-reset instead.'
      );
    }
    process.exit(0);
  }

  // 2. Writing the lesson's expected artifacts before the checkpoint passed:
  //    the learner is supposed to author those files. Ask, do not hard-block.
  if (['Write', 'Edit', 'MultiEdit', 'NotebookEdit'].includes(toolName)) {
    const key = activeLessonKey(progress);
    const attempt = key ? progress.lesson_attempts[key] : null;
    if (!key || attempt?.checkpoint_status === 'passed') process.exit(0);

    let expected = [];
    try {
      const loaded = loadActiveCurriculum(cwd);
      const entry = loaded
        ? findLesson(loaded.curriculum, progress.active_module_id, progress.active_lesson_id)
        : null;
      expected = entry?.lesson?.exercise?.expected_artifacts ?? [];
    } catch {
      process.exit(0);
    }
    if (expected.length === 0) process.exit(0);

    const target = String(toolInput.file_path ?? toolInput.notebook_path ?? '');
    const normalizedTarget = path.normalize(target).replaceAll('\\', '/').toLowerCase();
    const hit = expected.find((artifact) =>
      normalizedTarget.endsWith(path.normalize(artifact).replaceAll('\\', '/').toLowerCase())
    );
    if (hit) {
      decide(
        'ask',
        `[tutor-mode-cc] "${hit}" is an exercise artifact for the active lesson (${key}) and the checkpoint has not passed yet. ` +
          'The learner should implement this themselves — prefer a hint (/tutor-hint) over writing it for them. ' +
          'Approve only if the learner explicitly asked Claude to write this file.'
      );
    }
  }

  process.exit(0);
}

main().catch(() => process.exit(0));
