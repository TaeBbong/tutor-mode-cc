import fs from 'node:fs';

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
