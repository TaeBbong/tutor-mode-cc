import test, { beforeEach, afterEach } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { ensureGitignore } from '../scripts/utils/fs-utils.mjs';
import { initProgress } from '../scripts/progress/update-progress.mjs';

const here = path.dirname(fileURLToPath(import.meta.url));
const FIXTURE = path.join(here, 'fixtures', 'valid-curriculum.yaml');

let dir;

beforeEach(() => {
  dir = fs.mkdtempSync(path.join(os.tmpdir(), 'tutor-gi-'));
});

afterEach(() => {
  fs.rmSync(dir, { recursive: true, force: true });
});

test('ensureGitignore no-ops when the dir is neither a git repo nor has a .gitignore', () => {
  const res = ensureGitignore(dir, ['.tutor-mode-cc/progress.json']);
  assert.equal(res.updated, false);
  assert.equal(fs.existsSync(path.join(dir, '.gitignore')), false);
});

test('ensureGitignore appends missing patterns after existing content', () => {
  fs.writeFileSync(path.join(dir, '.gitignore'), 'node_modules/\n');
  const res = ensureGitignore(dir, ['a.json', 'logs/'], { header: '# tutor' });
  assert.equal(res.updated, true);
  assert.deepEqual(res.added, ['a.json', 'logs/']);
  const body = fs.readFileSync(path.join(dir, '.gitignore'), 'utf8');
  assert.match(body, /node_modules\/\n\n# tutor\na\.json\nlogs\/\n$/);
});

test('ensureGitignore is idempotent and only adds what is missing', () => {
  fs.mkdirSync(path.join(dir, '.git'));
  ensureGitignore(dir, ['a.json', 'b.json']);
  const second = ensureGitignore(dir, ['a.json', 'c.json']);
  assert.deepEqual(second.added, ['c.json']);
  const lines = fs
    .readFileSync(path.join(dir, '.gitignore'), 'utf8')
    .split('\n')
    .filter((l) => l === 'a.json');
  assert.equal(lines.length, 1, 'a.json is not duplicated');
});

test('initProgress ignores the whole tutor workspace', () => {
  fs.mkdirSync(path.join(dir, '.git'));
  const { gitignore } = initProgress(FIXTURE, { cwd: dir });
  assert.deepEqual(gitignore.added, ['.tutor-mode-cc/']);
  const body = fs.readFileSync(path.join(dir, '.gitignore'), 'utf8');
  assert.match(body, /^\.tutor-mode-cc\/$/m);
});

test('initProgress skips .gitignore when the workspace lives outside the project', () => {
  const workspace = fs.mkdtempSync(path.join(os.tmpdir(), 'tutor-ws-'));
  process.env.TUTOR_WORKSPACE_DIR = workspace;
  try {
    fs.mkdirSync(path.join(dir, '.git'));
    const { gitignore } = initProgress(FIXTURE, { cwd: dir });
    assert.equal(gitignore.updated, false);
    assert.equal(fs.existsSync(path.join(dir, '.gitignore')), false);
  } finally {
    delete process.env.TUTOR_WORKSPACE_DIR;
    fs.rmSync(workspace, { recursive: true, force: true });
  }
});
