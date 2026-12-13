import {
  mkdirSync,
  mkdtempSync,
  readdirSync,
  readFileSync,
  statSync,
  writeFileSync,
} from 'node:fs';
import { tmpdir } from 'node:os';
import { join, relative, resolve, sep } from 'node:path';
import type { SourceFile } from './load.ts';

/** Test support only: reads fixture folders and builds throwaway repository roots. */

export const REPO_ROOT = resolve(import.meta.dirname, '../..');
export const RULE_FIXTURES = join(REPO_ROOT, 'fixtures/content/rules');
export const VALID_FIXTURES = join(REPO_ROOT, 'fixtures/content/valid');

const posix = (path: string): string => path.split(sep).join('/');

/** Every `.md` file under a folder, as content files with repo-relative paths. */
export function readFolder(folder: string): SourceFile[] {
  const found: SourceFile[] = [];
  const visit = (current: string): void => {
    for (const name of readdirSync(current).sort()) {
      const full = join(current, name);
      if (statSync(full).isDirectory()) visit(full);
      else if (name.endsWith('.md')) {
        found.push({ path: posix(relative(REPO_ROOT, full)), text: readFileSync(full, 'utf8') });
      }
    }
  };
  visit(folder);
  return found;
}

export function subfolders(folder: string): string[] {
  return readdirSync(folder)
    .sort()
    .filter((name) => statSync(join(folder, name)).isDirectory());
}

/**
 * The content sets of a rule folder: one per sub-folder when it has any, otherwise the folder itself is one
 * set (the fixture convention of T2).
 */
export function ruleSets(
  rule: string,
  options: { withBaseline?: boolean } = {},
): { name: string; files: SourceFile[] }[] {
  const base = join(RULE_FIXTURES, rule);
  const folders = subfolders(base);
  const extra = options.withBaseline ? [baselineProject()] : [];
  if (folders.length === 0) return [{ name: rule, files: [...readFolder(base), ...extra] }];
  return folders.map((name) => ({
    name: `${rule}/${name}`,
    files: [...readFolder(join(base, name)), ...extra],
  }));
}

/**
 * The one featured published project that the schema-warning rule folders cannot hold themselves (the
 * contract tests need every file in those folders to trigger the rule). Added to those sets by the tests.
 */
export function baselineProject(): SourceFile {
  const path = join(RULE_FIXTURES, 'baseline-featured-project.md');
  return { path: posix(relative(REPO_ROOT, path)), text: readFileSync(path, 'utf8') };
}

export function validFiles(): SourceFile[] {
  return readFolder(VALID_FIXTURES);
}

/** The valid fixture set with some files changed or added. Paths are matched by their end. */
export function validFilesWith(changes: {
  replace?: Record<string, (text: string) => string>;
  add?: SourceFile[];
  remove?: string[];
}): SourceFile[] {
  const files = validFiles()
    .filter((file) => !(changes.remove ?? []).some((end) => file.path.endsWith(end)))
    .map((file) => {
      const edit = Object.entries(changes.replace ?? {}).find(([end]) => file.path.endsWith(end));
      return edit ? { ...file, text: edit[1](file.text) } : file;
    });
  return [...files, ...(changes.add ?? [])];
}

/**
 * A throwaway repository root with the pipeline's config and the given content, so a test can run the
 * pipeline without touching the real `out/` or `.generated/`.
 */
export function tempRoot(options: {
  phase?: 'pre-content' | 'content';
  origin?: string;
  fixtures?: SourceFile[];
  content?: SourceFile[];
}): string {
  const root = mkdtempSync(join(tmpdir(), 'myspace-pipeline-'));
  mkdirSync(join(root, 'config'), { recursive: true });
  writeFileSync(
    join(root, 'config/content-phase.json'),
    JSON.stringify({ phase: options.phase ?? 'pre-content' }),
  );
  writeFileSync(
    join(root, 'config/site.json'),
    JSON.stringify({ origin: options.origin ?? 'https://example.com' }),
  );
  const write = (files: SourceFile[], dir: string) => {
    for (const file of files) {
      const name = file.path.split('/').pop() ?? file.path;
      const target = join(root, dir, name);
      mkdirSync(join(root, dir), { recursive: true });
      writeFileSync(target, file.text);
    }
  };
  write(options.fixtures ?? validFiles(), 'fixtures/content/valid');
  if (options.content) write(options.content, 'content');
  return root;
}
