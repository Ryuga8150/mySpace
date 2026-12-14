import { readdirSync, readFileSync, statSync } from 'node:fs';
import { join, relative, resolve } from 'node:path';
import { validateContentFile, type ContentFileResult } from '@/contract/validate';

/** Test support only: reads fixture and template folders. Not part of the contract's public face. */

export const REPO_ROOT = resolve(import.meta.dirname, '../../..');
export const VALID_FIXTURES = join(REPO_ROOT, 'fixtures/content/valid');
export const RULE_FIXTURES = join(REPO_ROOT, 'fixtures/content/rules');
export const FORMAT_FIXTURES = join(REPO_ROOT, 'fixtures/content/format');
export const TEMPLATES = join(REPO_ROOT, 'templates');

/** Every .md file under a folder, sorted, as absolute paths. */
export function markdownFiles(folder: string): string[] {
  const found: string[] = [];
  for (const name of readdirSync(folder).sort()) {
    const path = join(folder, name);
    if (statSync(path).isDirectory()) found.push(...markdownFiles(path));
    else if (name.endsWith('.md')) found.push(path);
  }
  return found;
}

export function validateFile(path: string): ContentFileResult {
  return validateContentFile(readFileSync(path, 'utf8'), relative(REPO_ROOT, path));
}

export function subfolders(folder: string): string[] {
  return readdirSync(folder)
    .sort()
    .filter((name) => statSync(join(folder, name)).isDirectory());
}

export function validateSource(source: string) {
  return validateContentFile(source, 'inline.md');
}

export function codes(result: ContentFileResult): string[] {
  return result.diagnostics.map((d) => d.code);
}
