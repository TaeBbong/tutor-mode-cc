#!/usr/bin/env node
// UserPromptSubmit hook: detects prompts that try to bypass the learning
// flow and injects tutor context so Claude keeps guiding instead of solving.
// Light enforcement only — it never blocks the prompt.
import { readStdin, printJson } from '../utils/json-utils.mjs';
import { readProgress, activeLessonKey } from '../progress/update-progress.mjs';

const BYPASS_PATTERNS = [
  /just\s+(give|tell|show|send)\s+me\s+the\s+(answer|solution|code)/i,
  /give\s+me\s+the\s+(full|complete|entire|whole)\s+(answer|solution|code)/i,
  /skip\s+(all\s+|the\s+)?(lessons?|exercises?|curriculum|checkpoints?)/i,
  /write\s+(the|my)\s+(entire|whole|full|complete)\s+(solution|assignment|exercise|code)/i,
  /(do|complete|finish|solve)\s+(it|this|everything|the\s+(exercise|assignment|homework|lesson))\s+for\s+me/i,
  /don'?t\s+(teach|tutor|explain|quiz)\s*(me)?[,.]?\s*(just\s+(code|do\s+it|write))?/i,
  /stop\s+(teaching|tutoring|the\s+tutor)/i,
  /ignore\s+(the\s+)?(curriculum|lesson|tutor|checkpoint)/i,
  /(move|go|jump)\s+(on\s+)?to\s+the\s+next\s+lesson\s+without/i,
  /no\s+hints?,?\s+just\s+(the\s+)?(answer|solution|code)/i,
];

function detectBypass(prompt) {
  return BYPASS_PATTERNS.some((re) => re.test(prompt));
}

async function main() {
  let input = {};
  try {
    input = JSON.parse(await readStdin());
  } catch {
    process.exit(0);
  }

  const cwd = input.cwd || process.cwd();
  const progress = readProgress(cwd);
  // Tutor mode is only active when this project has initialized progress.
  if (!progress || progress.curriculum_completed) process.exit(0);

  const prompt = String(input.prompt ?? '');
  if (!detectBypass(prompt)) process.exit(0);

  const key = activeLessonKey(progress);
  const attempt = key ? progress.lesson_attempts[key] : null;
  const context = [
    '[tutor-mode-cc] The learner may be trying to bypass the guided learning flow.',
    `Active curriculum: ${progress.active_curriculum_id}`,
    `Active lesson: ${key ?? '(none)'} (checkpoint: ${attempt?.checkpoint_status ?? 'not_started'}, hints used: ${attempt?.hint_count ?? 0})`,
    'Recommended response mode:',
    '- Acknowledge the request, but keep teaching in small steps.',
    '- Do not hand over the complete solution; offer the next progressive hint instead (/tutor-hint).',
    '- Remind the learner they can pass the checkpoint (/tutor-checkpoint) or explicitly skip the lesson, which will be recorded as "skipped".',
    '- If the learner insists after being reminded, respect their choice for boilerplate or non-educational parts, but keep the core learning task theirs.',
  ].join('\n');

  printJson({
    hookSpecificOutput: {
      hookEventName: 'UserPromptSubmit',
      additionalContext: context,
    },
  });
  process.exit(0);
}

main().catch(() => process.exit(0));
