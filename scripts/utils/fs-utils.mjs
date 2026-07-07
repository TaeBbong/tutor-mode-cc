import fs from 'node:fs';
import path from 'node:path';

export function exists(p) {
  return fs.existsSync(p);
}

export function ensureDir(p) {
  fs.mkdirSync(p, { recursive: true });
}

export function listSubdirs(dir) {
  if (!fs.existsSync(dir)) return [];
  return fs
    .readdirSync(dir, { withFileTypes: true })
    .filter((entry) => entry.isDirectory())
    .map((entry) => entry.name);
}

export function readText(p) {
  return fs.readFileSync(p, 'utf8');
}

export function removeFile(p) {
  if (fs.existsSync(p)) fs.rmSync(p);
}

/**
 * Ensure the given patterns are present in the project's .gitignore.
 *
 * Only touches .gitignore when the project is actually a git repo (a `.git`
 * exists) or a .gitignore already exists — it never creates a stray .gitignore
 * in a non-git directory. Idempotent: patterns already listed are left alone,
 * and only missing ones are appended under a labeled block.
 *
 * Returns { updated, added } — added is the list of patterns newly written.
 */
export function ensureGitignore(cwd, patterns, { header = '' } = {}) {
  const gitignorePath = path.join(cwd, '.gitignore');
  const hasGitignore = fs.existsSync(gitignorePath);
  const isGitRepo = fs.existsSync(path.join(cwd, '.git'));
  if (!hasGitignore && !isGitRepo) return { updated: false, added: [] };

  const current = hasGitignore ? fs.readFileSync(gitignorePath, 'utf8') : '';
  const existingLines = new Set(current.split(/\r?\n/).map((l) => l.trim()));
  const missing = patterns.filter((p) => !existingLines.has(p.trim()));
  if (missing.length === 0) return { updated: false, added: [] };

  let block = '';
  if (current.length > 0 && !current.endsWith('\n')) block += '\n';
  if (current.length > 0) block += '\n';
  if (header) block += `${header}\n`;
  block += missing.join('\n') + '\n';

  fs.writeFileSync(gitignorePath, current + block);
  return { updated: true, added: missing };
}
