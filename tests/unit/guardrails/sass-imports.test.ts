import { readdirSync, readFileSync } from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { describe, expect, it } from 'vitest';

/**
 * The Sass import guard (D-155, modules.md §10 and §16).
 *
 * A component's stylesheet is its own: it never pulls in another component's styles. So in any
 * `src/**\/*.module.{scss,sass,css}`:
 *   - `@import` is refused in any letter case (it is deprecated, and it would copy another file's rules into
 *     this one; `@IMPORT` is plain CSS to Sass, but css-loader still follows it);
 *   - `@use` and `@forward` must be written in lowercase and may name only the design-system helpers (`src/design-system/helpers`: mixins for
 *     style patterns, never values), either by the load-path name (`helpers`, `helpers/mixins`) or by a
 *     relative path that lands inside that folder;
 *   - an `@use`/`@forward` URL containing a backslash is refused (Sass unescapes it: `'helpers/\2e\2e/other'`
 *     resolves to `helpers/../other`, past the check), and so is any at-rule whose name is written with an
 *     escape (`@\75se '../x'` compiles as `@use`);
 *   - CSS Modules `composes: a from '<file>'` is refused too, in any letter case, and `compose-with` with it: it
 *     pulls in another file's classes the same way (`from global` is fine, it names no file, and so is a bare
 *     `composes: a`). Every `from` in the value is checked, not just the first: the loader reads
 *     `x from global, y from './z'` as an import of `./z`;
 *   - CSS Modules `@value x from '<file>'` and `:import('<file>') { ... }` are refused for the same reason (a
 *     plain `@value x: #fff;` is fine).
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

const blank = (chunk: string) => chunk.replace(/[^\n]/g, ' ');
const fill = (chunk: string) => chunk.replace(/[^\n]/g, '_');

/**
 * Walks the text once, so a comment marker inside a string (`content: "//"`) isn't taken for a comment, and an
 * at-rule inside a string or a comment isn't taken for code. Returns two strings as long as `text`:
 * `masked` (comments and string contents blanked, used to find statements) and `plain` (comments blanked
 * only, used to read a statement's strings).
 */
function scan(text: string, file: string): { masked: string; plain: string } {
  // `//` starts a comment in Sass, not in plain CSS.
  const lineComments = !file.endsWith('.css');
  let masked = '';
  let plain = '';
  let i = 0;
  while (i < text.length) {
    const char = text[i] ?? '';
    const next = text[i + 1];
    if (char === '/' && next === '*') {
      const end = text.indexOf('*/', i + 2);
      const stop = end === -1 ? text.length : end + 2;
      masked += blank(text.slice(i, stop));
      plain += blank(text.slice(i, stop));
      i = stop;
    } else if (lineComments && char === '/' && next === '/') {
      const end = text.indexOf('\n', i);
      const stop = end === -1 ? text.length : end;
      masked += blank(text.slice(i, stop));
      plain += blank(text.slice(i, stop));
      i = stop;
    } else if (char === '"' || char === "'") {
      // A string ends at its closing quote (a backslash escapes the next character) or at the line end.
      let j = i + 1;
      while (j < text.length && text[j] !== char && text[j] !== '\n') j += text[j] === '\\' ? 2 : 1;
      const closed = text[j] === char;
      const stop = closed ? j + 1 : j;
      masked += char + fill(text.slice(i + 1, closed ? j : stop)) + (closed ? char : '');
      plain += text.slice(i, stop);
      i = stop;
    } else if (/^url\(\s*[^\s'")]/i.test(text.slice(i, i + 12))) {
      // An unquoted url( ... ) may hold `//`: that is not a comment.
      const end = text.indexOf(')', i);
      const stop = end === -1 ? text.length : end + 1;
      masked += fill(text.slice(i, stop));
      plain += text.slice(i, stop);
      i = stop;
    } else {
      masked += char;
      plain += char;
      i += 1;
    }
  }
  return { masked, plain };
}

/** True when `url` names the design-system helpers: a load-path name, or a relative path into the folder. */
function isHelpersUrl(url: string, file: string): boolean {
  if (url.startsWith('.')) {
    const target = path.posix.normalize(path.posix.join(path.posix.dirname(file), url));
    return target === HELPERS_DIR || target.startsWith(`${HELPERS_DIR}/`);
  }
  // Normalise first, so `helpers/../tokens` is seen for what it is.
  const name = path.posix.normalize(url);
  return name === 'helpers' || name.startsWith('helpers/');
}

/** Every rule a stylesheet breaks. `file` is the repo-relative path with forward slashes; `text` its contents. */
function findSassViolations(file: string, text: string): SassViolation[] {
  const { masked, plain } = scan(text, file);
  // In the indented .sass syntax a statement ends at the line break.
  const rest = file.endsWith('.sass') ? '[^;{}\\n]*' : '[^;{}]*';
  const found: SassViolation[] = [];
  const lineOf = (index: number) => masked.slice(0, index).split('\n').length;
  const tidy = (statement: string) => statement.replace(/\s+/g, ' ').trim();

  // An at-rule named with an escape (`@\75se`) is read by Sass as the plain name, but no pattern below would
  // see it, so any escape in an at-rule name is refused outright.
  for (const match of masked.matchAll(new RegExp(`@[\\w-]*\\\\${rest}`, 'g'))) {
    found.push({
      file,
      line: lineOf(match.index),
      statement: tidy(plain.slice(match.index, match.index + match[0].length)),
      reason: 'an at-rule written with an escape is refused',
    });
  }

  for (const match of masked.matchAll(
    new RegExp(`@(import|use|forward)(?![\\w\\\\])${rest}`, 'gi'),
  )) {
    const spelled = match[1] ?? '';
    const kind = spelled.toLowerCase();
    const statement = tidy(plain.slice(match.index, match.index + match[0].length));
    const line = lineOf(match.index);
    if (kind === 'import') {
      found.push({ file, line, statement, reason: '@import is refused (use @use of the helpers)' });
      continue;
    }
    // Sass reads `@USE` as a plain CSS at-rule, but a loader may not: only the exact lowercase spelling passes.
    if (spelled !== kind) {
      found.push({
        file,
        line,
        statement,
        reason: `@${kind} must be written in lowercase (@${spelled} is refused)`,
      });
      continue;
    }
    // The URL is the quoted string right after the keyword; an escaped quote stays inside it.
    const url = /^@\w+\s*(['"])((?:\\.|(?!\1)[^\\])*)\1/.exec(statement)?.[2];
    if (url?.includes('\\'))
      found.push({
        file,
        line,
        statement,
        reason: `@${kind} URLs with an escape (a backslash) are refused`,
      });
    else if (url === undefined || !isHelpersUrl(url, file))
      found.push({
        file,
        line,
        statement,
        reason: `@${kind} may name only the design-system helpers (${HELPERS_DIR})`,
      });
  }

  for (const match of masked.matchAll(
    new RegExp(`\\b(?:composes|compose-with)\\s*:${rest}`, 'gi'),
  )) {
    const statement = tidy(plain.slice(match.index, match.index + match[0].length));
    // Every `from` counts: the loader splits `a from global, b from './x'` at the last one, so a first
    // `from global` proves nothing. A target other than the bare word `global` names a file.
    const fromFile = [...statement.matchAll(/\bfrom\s+(\S*)/gi)].some(
      (from) => !/^global(?:,|$)/.test(from[1] ?? ''),
    );
    if (fromFile)
      found.push({
        file,
        line: lineOf(match.index),
        statement,
        reason: 'composes ... from a file is refused (only `from global` is allowed)',
      });
  }

  // `@value a, b from 'file'` (or from a bare name, which the loader also reads as a file). The test runs on
  // the masked text, so a `from` inside a string value is not mistaken for the keyword.
  for (const match of masked.matchAll(new RegExp(`@value\\b${rest}`, 'gi'))) {
    if (/\sfrom\s+['"\w-]/i.test(match[0]))
      found.push({
        file,
        line: lineOf(match.index),
        statement: tidy(plain.slice(match.index, match.index + match[0].length)),
        reason: '@value ... from a file is refused',
      });
  }

  // ICSS `:import('file') { ... }`, the form `composes ... from` and `@value ... from` are turned into.
  for (const match of masked.matchAll(/:import\s*\([^)]*\)?/gi)) {
    found.push({
      file,
      line: lineOf(match.index),
      statement: tidy(plain.slice(match.index, match.index + match[0].length)),
      reason: ':import(...) is refused (it loads another file)',
    });
  }
  return found.sort((a, b) => a.line - b.line);
}

/** Every `*.module.{scss,sass,css}` under `dir`, as repo-relative paths with forward slashes. */
function moduleStylesheets(dir: string): string[] {
  const found: string[] = [];
  const walk = (current: string) => {
    for (const entry of readdirSync(path.join(repoRoot, current), { withFileTypes: true })) {
      const next = `${current}/${entry.name}`;
      if (entry.isDirectory()) walk(next);
      else if (/\.module\.(scss|sass|css)$/.test(entry.name)) found.push(next);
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
    ["@use 'helpers/./mixins';", at],
    ["@use '../../../design-system/helpers' as *;", at],
    ["@use '../helpers/mixins';", 'src/design-system/box/box.module.scss'],
    ["@forward '../helpers/mixins';", 'src/design-system/box/box.module.scss'],
    ["@use 'helpers' as h;", at],
    ["@forward 'helpers/link';", 'src/design-system/box/box.module.scss'],
    ["@use 'helpers' with ($gap: 4px);", at],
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
    // A load-path name that climbs out of the helpers folder.
    ["@use 'helpers/../tokens';", '@use'],
    ["@use 'helpers/../../app/_frame/tabs/tabs.module';", '@use'],
    ["@use 'helpers/..';", '@use'],
    ["@use './helpers/../../app/_frame/tabs/tabs.module';", '@use'],
    ["@use '../../../design-system/helpers/../tokens';", '@use'],
    // Sass unescapes the URL: these resolve outside the helpers (checked against sass 1.109).
    ["@use 'helpers/\\2e\\2e/other';", '@use'],
    ["@use 'helpers/..\\2fother';", '@use'],
    ['@use "helpers/\\2e\\2e/other" as o;', '@use'],
    ["@forward 'helpers/\\2e\\2e/other';", '@forward'],
    ["@use 'helpers\\2f../other';", '@use'],
    ["@use '\\68elpers';", '@use'],
    ["@use 'helpers\\/mixins';", '@use'],
    // An at-rule written with an escape is read by Sass as the plain name.
    ["@\\75se '../x';", '@\\75se'],
    ["@u\\73e '../x';", '@u\\73e'],
    ["@\\75se 'helpers';", '@\\75se'],
    ["@\\66orward '../x';", '@\\66orward'],
    ["@\\69mport '../x';", '@\\69mport'],
    ["@use\\20 '../x';", '@use'],
    // The URL must be the quoted string right after the keyword.
    ["@use url('helpers');", '@use'],
    // Only the exact lowercase at-rule names pass; `@IMPORT` is plain CSS to Sass, but css-loader follows it.
    ["@IMPORT './x.module.css';", '@IMPORT'],
    ["@Import '../other/other.module';", '@Import'],
    ['@IMPORT url(https://example.com/a.css);', '@IMPORT'],
    ["@USE '../x/x.module';", '@USE'],
    ["@USE 'helpers';", '@USE'],
    ["@Use 'helpers' as h;", '@Use'],
    ["@FORWARD '../x/x.module';", '@FORWARD'],
    ["@Forward 'helpers/mixins';", '@Forward'],
  ])('refuses %s', (text, kind) => {
    const violations = findSassViolations(at, `.a { b: c; }\n${text}\n`);
    expect(violations).toHaveLength(1);
    expect(violations[0]?.statement.startsWith(kind)).toBe(true);
    expect(violations[0]?.line).toBe(2);
  });

  it('counts an escaped at-rule once, with the escape named as the reason', () => {
    const violations = findSassViolations(at, "@\\75se '../x';\n@use\\20 'helpers';\n");
    expect(violations.map((v) => v.line)).toEqual([1, 2]);
    expect(violations.every((v) => v.reason.includes('escape'))).toBe(true);
  });

  it('allows a backslash that is not in an @use URL or an at-rule name', () => {
    const text = [
      "@use 'helpers' as h;",
      '.a::before { content: "\\201C"; }',
      '.b::after { content: "\\2014 \\"quoted\\""; }',
      '.c\\:hover { color: red; }',
      '.d { font-family: "A\\ B"; }',
      '',
    ].join('\n');
    expect(findSassViolations(at, text)).toEqual([]);
  });

  it('keeps an escaped quote inside its string, so the rest of the string is still just text', () => {
    const text = ".a::after { content: \"\\\"; @import 'x'; @use 'y'; \\\"\"; }\n@import 'z';\n";
    const violations = findSassViolations(at, text);
    expect(violations.map((v) => v.line)).toEqual([2]);
    expect(violations[0]?.statement).toBe("@import 'z'");
  });

  it('ignores an import inside a comment', () => {
    const text = "// @import 'other';\n/* @use 'other';\n   @import 'x'; */\n.a { b: c; }\n";
    expect(findSassViolations(at, text)).toEqual([]);
  });

  it('ignores import-looking text inside a string', () => {
    const text = ".a::after { content: \"@import 'x'; @use 'y'\"; }\n";
    expect(findSassViolations(at, text)).toEqual([]);
  });

  it('is not fooled by comment markers inside strings or urls', () => {
    const text = [
      '.a::before { content: "//"; }',
      '.b::before { content: "/*"; }',
      '.c { background: url(https://example.com/a.png); }',
      "@import 'x';",
      '.d::after { content: "*/"; }',
      "@use '../other/other.module';",
      '',
    ].join('\n');
    expect(findSassViolations(at, text).map((v) => v.line)).toEqual([4, 6]);
  });

  it('reports every offending statement in a file', () => {
    const text = "@use 'helpers';\n@import 'a';\n@use '../x/x.module';\n";
    expect(findSassViolations(at, text).map((v) => v.line)).toEqual([2, 3]);
  });

  it('checks every `from` in a composes value, not only the first', () => {
    for (const text of [
      ".a { composes: x from global, y from './z'; }",
      ".a { composes: x from global y from './z'; }",
      '.a { composes: x from global, y from "../z/z.module.css"; }',
      ".a { composes: x from './z', y from global; }",
      ".a { composes: x from global,\n    y\n    from './z'; }",
      ".a { COMPOSES: x FROM global, y FROM './z'; }",
      ".a { compose-with: x from global y from './z'; }",
      '.a { composes: x from global, y from other; }',
      '.a { composes: x from GLOBAL; }',
    ]) {
      const violations = findSassViolations('src/design-system/box/box.module.css', text);
      expect(violations, text).toHaveLength(1);
      expect(violations[0]?.statement.toLowerCase()).toMatch(/^compose/);
    }
  });

  it('accepts composes names and several globals', () => {
    for (const text of [
      '.a { composes: x from global; }',
      '.a { composes: a b; }',
      '.a { composes: a b c from global; }',
      '.a { composes: x from global, y from global; }',
      '.a { composes: x from global y from global; }',
    ])
      expect(findSassViolations(at, text), text).toEqual([]);
  });

  it('refuses composes from another file, in every spelling', () => {
    for (const text of [
      ".a { composes: b from './other.module.scss'; }",
      '.a { composes: b c from "../other/other.module.css"; }',
      '.a {\n  composes: b\n    from "x";\n}',
    ]) {
      const violations = findSassViolations('src/design-system/box/box.module.css', text);
      expect(violations, text).toHaveLength(1);
      expect(violations[0]?.statement.startsWith('composes')).toBe(true);
    }
  });

  it('refuses composes and compose-with in any letter case', () => {
    for (const text of [
      ".a { COMPOSES: b from './other.module.css'; }",
      '.a { Composes : b from "../x.css"; }',
      ".a { compose-with: b from './other.module.css'; }",
      ".a { COMPOSE-WITH: b c from '../x/x.module.css'; }",
      '.a { composes: b FROM "x"; }',
      '.a {\n  Compose-With: b\n    from "x";\n}',
    ]) {
      const violations = findSassViolations('src/design-system/box/box.module.css', text);
      expect(violations, text).toHaveLength(1);
      expect(violations[0]?.statement.toLowerCase()).toMatch(/^compose/);
    }
  });

  it('allows composes within the file and from global', () => {
    const text = '.a { composes: b; }\n.c { composes: d e from global; }\n';
    expect(findSassViolations(at, text)).toEqual([]);
    const spelled =
      '.a { composes: a; }\n.b { COMPOSES: c from global; }\n.d { compose-with: e; }\n';
    expect(findSassViolations(at, spelled)).toEqual([]);
  });

  it('ignores composes text inside a string or a comment', () => {
    const text = ".a::after { content: \"composes: b from 'x'\"; }\n/* composes: b from 'x'; */\n";
    expect(findSassViolations(at, text)).toEqual([]);
  });

  it('refuses @value from another file, in every spelling', () => {
    for (const text of [
      "@value primary from './other.module.css';",
      '@value primary, secondary from "../x/x.module.css";',
      "@value primary as p, secondary from './other.module.css';",
      '@value primary,\n  secondary\n  from "x";',
      "@VALUE primary from './other.module.css';",
      '@value primary from colors;',
    ]) {
      const violations = findSassViolations(
        'src/design-system/box/box.module.css',
        `.a { b: c; }\n${text}\n`,
      );
      expect(violations, text).toHaveLength(1);
      expect(violations[0]?.statement.toLowerCase().startsWith('@value')).toBe(true);
      expect(violations[0]?.line).toBe(2);
    }
  });

  it('allows @value definitions that do not import', () => {
    const text = [
      '@value primary: #fff;',
      '@value gap: 4px;',
      '@value from-edge: 2px;',
      '@value label: "set from the theme";',
      '@value dir: from-left;',
      '.a { color: primary; }',
      '',
    ].join('\n');
    expect(findSassViolations('src/design-system/box/box.module.css', text)).toEqual([]);
  });

  it('refuses :import( in any spelling', () => {
    for (const text of [
      ":import('./other.module.css') { imported: b; }",
      ':import("../x/x.module.css") {\n  imported: b;\n}',
      ":import ('./other.module.css') { imported: b; }",
      ":IMPORT('./other.module.css') { imported: b; }",
      ".a :import('./other.module.css') { imported: b; }",
    ]) {
      const violations = findSassViolations(
        'src/design-system/box/box.module.css',
        `.a { b: c; }\n${text}\n`,
      );
      expect(violations, text).toHaveLength(1);
      expect(violations[0]?.statement.toLowerCase()).toContain(':import');
      expect(violations[0]?.line).toBe(2);
    }
  });

  it('allows :export and text that only looks like :import', () => {
    const text = [
      ':export { gap: 4px; }',
      '.a::after { content: ":import(\'x\')"; }',
      '/* :import("x") */',
      '.import-box:hover { color: red; }',
      '',
    ].join('\n');
    expect(findSassViolations('src/design-system/box/box.module.css', text)).toEqual([]);
  });

  it('reads the indented .sass syntax, one statement per line', () => {
    const file = 'src/app/_frame/box/box.module.sass';
    expect(findSassViolations(file, "@use 'helpers'\n.a\n  b: c\n")).toEqual([]);
    const violations = findSassViolations(file, ".a\n  b: c\n@import 'x'\n@use '../x/x.module'\n");
    expect(violations.map((v) => v.line)).toEqual([3, 4]);
  });

  it('refuses compose-with and an escaped @use URL in the indented .sass syntax', () => {
    const file = 'src/app/_frame/box/box.module.sass';
    const sass = [
      "@use 'helpers' as h",
      '.a',
      '  composes: b from global',
      '  color: red',
      '.c',
      '  compose-with: d from "./other.module.sass"',
      '  color: blue',
      '.e',
      '  composes: f from global, g from "./x"',
      "@use 'helpers/\\2e\\2e/other'",
      "@\\75se '../x'",
      "@IMPORT 'y'",
      '',
    ].join('\n');
    const violations = findSassViolations(file, sass);
    expect(violations.map((v) => v.line)).toEqual([6, 9, 10, 11, 12]);
    expect(violations.map((v) => v.statement.split(' ')[0])).toEqual([
      'compose-with:',
      'composes:',
      '@use',
      '@\\75se',
      '@IMPORT',
    ]);
  });

  it('treats // as plain text, not a comment, in a .css file', () => {
    const file = 'src/design-system/box/box.module.css';
    expect(findSassViolations(file, "// not a comment\n@import 'x';\n")).toHaveLength(1);
    expect(findSassViolations(at, "// is a comment\n@use 'helpers';\n")).toEqual([]);
  });
});

describe('Sass import guard: the real tree', () => {
  const stylesheets = moduleStylesheets('src');

  it('finds the stylesheets (Photo has one)', () => {
    expect(stylesheets).toContain('src/design-system/photo/photo.module.scss');
  });

  it('finds no @import, no @use or @forward outside the helpers, and no composes from a file', () => {
    const violations = stylesheets.flatMap((file) =>
      findSassViolations(file, readFileSync(path.join(repoRoot, file), 'utf8')),
    );
    expect(violations).toEqual([]);
  });
});
