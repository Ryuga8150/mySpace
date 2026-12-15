import { readdirSync, readFileSync } from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { describe, expect, it } from 'vitest';

/**
 * The Sass import guard (D-155, modules.md §10 and §16).
 *
 * A component's stylesheet is its own: it never pulls in another component's styles. So in any
 * `src/**\/*.module.scss`:
 *   - `@import` is refused (it is deprecated, and it would copy another file's rules into this one);
 *   - `@use` and `@forward` may name only the design-system helpers (`src/design-system/helpers`: mixins for
 *     style patterns, never values), either by the load-path name (`helpers`, `helpers/mixins`) or by a
 *     relative path that lands inside that folder.
 *
 * The scanner is tested here on in-memory examples, then run on the real tree.
 */

const repoRoot = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../../..');
const HELPERS_DIR = 'src/design-system/helpers';

interface SassViolation {
  readonly file: string;
  readonly line: number;
  readonly statement: string;
  readonly reason: string;
}

/** Blanks out comments (keeping line breaks) so a commented-out `@import` isn't reported. */
function stripComments(text: string): string {
  return text
    .replace(/\/\*[\s\S]*?\*\//g, (comment) => comment.replace(/[^\n]/g, ' '))
    .replace(/(^|[\s;{}])\/\/[^\n]*/g, (_match, before: string) => before);
}

/** True when `url` names the design-system helpers: a load-path name, or a relative path into the folder. */
function isHelpersUrl(url: string, file: string): boolean {
  if (/^helpers(\/|$)/.test(url)) return true;
  if (!url.startsWith('.')) return false;
  const target = path.posix.normalize(path.posix.join(path.posix.dirname(file), url));
  return target === HELPERS_DIR || target.startsWith(`${HELPERS_DIR}/`);
}

/** Every rule a stylesheet breaks. `file` is the repo-relative path with forward slashes; `text` its contents. */
function findSassViolations(file: string, text: string): SassViolation[] {
  const clean = stripComments(text);
  const found: SassViolation[] = [];
  for (const match of clean.matchAll(/@(import|use|forward)\b([^;{}]*)/g)) {
    const kind = match[1] ?? '';
    const rest = match[2] ?? '';
    const line = clean.slice(0, match.index).split('\n').length;
    const statement = `@${kind}${rest}`.replace(/\s+/g, ' ').trim();
    if (kind === 'import') {
      found.push({ file, line, statement, reason: '@import is refused (use @use of the helpers)' });
      continue;
    }
    const urls = [...rest.matchAll(/(['"])(.*?)\1/g)].map((url) => url[2] ?? '');
    const first = urls[0];
    if (first === undefined || !isHelpersUrl(first, file))
      found.push({
        file,
        line,
        statement,
        reason: `@${kind} may name only the design-system helpers (${HELPERS_DIR})`,
      });
  }
  return found;
}

/** Every `*.module.scss` under `dir`, as repo-relative paths with forward slashes. */
function moduleStylesheets(dir: string): string[] {
  const found: string[] = [];
  const walk = (current: string) => {
    for (const entry of readdirSync(path.join(repoRoot, current), { withFileTypes: true })) {
      const next = `${current}/${entry.name}`;
      if (entry.isDirectory()) walk(next);
      else if (entry.name.endsWith('.module.scss')) found.push(next);
    }
  };
  walk(dir);
  return found.sort();
}

describe('Sass import guard: the scanner, on examples', () => {
  const at = 'src/app/_frame/box/box.module.scss';

  it('accepts a stylesheet with no imports', () => {
    expect(findSassViolations(at, '.box {\n  margin: 0;\n}\n')).toEqual([]);
  });

  it.each([
    ["@use 'helpers';", at],
    ['@use "helpers" as *;', at],
    ["@use 'helpers/mixins' as m;", at],
    ["@use '../../../design-system/helpers' as *;", at],
    ["@use '../helpers/mixins';", 'src/design-system/box/box.module.scss'],
    ["@forward '../helpers/mixins';", 'src/design-system/box/box.module.scss'],
  ])('accepts %s', (text, file) => {
    expect(findSassViolations(file, `${text}\n.a { b: c; }\n`)).toEqual([]);
  });

  it.each([
    ["@import 'helpers';", '@import'],
    ['@import "../other/other.module";', '@import'],
    ["@import url('https://example.com/a.css');", '@import'],
    ["@import 'a', 'b';", '@import'],
    ["@use '../other/other.module' as other;", '@use'],
    ["@use 'sass:math';", '@use'],
    ["@use 'tokens';", '@use'],
    ["@use 'helpers-extra';", '@use'],
    ["@use '../../design-system/photo/photo.module';", '@use'],
    ["@forward '../other/other.module';", '@forward'],
    ["@use '../../../design-system/helperz';", '@use'],
    ['@use sass-thing;', '@use'],
  ])('refuses %s', (text, kind) => {
    const violations = findSassViolations(at, `.a { b: c; }\n${text}\n`);
    expect(violations).toHaveLength(1);
    expect(violations[0]?.statement.startsWith(kind)).toBe(true);
    expect(violations[0]?.line).toBe(2);
  });

  it('ignores an import inside a comment', () => {
    const text = "// @import 'other';\n/* @use 'other';\n   @import 'x'; */\n.a { b: c; }\n";
    expect(findSassViolations(at, text)).toEqual([]);
  });

  it('reports every offending statement in a file', () => {
    const text = "@use 'helpers';\n@import 'a';\n@use '../x/x.module';\n";
    expect(findSassViolations(at, text).map((v) => v.line)).toEqual([2, 3]);
  });
});

describe('Sass import guard: the real tree', () => {
  const stylesheets = moduleStylesheets('src');

  it('finds the stylesheets (Photo has one)', () => {
    expect(stylesheets).toContain('src/design-system/photo/photo.module.scss');
  });

  it('finds no @import, and no @use or @forward outside the helpers, in any *.module.scss', () => {
    const violations = stylesheets.flatMap((file) =>
      findSassViolations(file, readFileSync(path.join(repoRoot, file), 'utf8')),
    );
    expect(violations).toEqual([]);
  });
});
