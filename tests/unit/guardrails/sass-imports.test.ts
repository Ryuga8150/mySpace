import {
  mkdirSync,
  mkdtempSync,
  readdirSync,
  readFileSync,
  realpathSync,
  rmSync,
  writeFileSync,
} from 'node:fs';
import { tmpdir } from 'node:os';
import path from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';
import * as sass from 'sass';
import { afterAll, beforeAll, describe, expect, it } from 'vitest';

/**
 * The Sass import guard (D-155, modules.md section 10 and 16).
 *
 * A component's stylesheet is its own: it never pulls in another component's styles. In every
 * `src/**\/*.{scss,sass,css}`, module or global, except the helpers themselves (they forward each
 * other), the guard refuses:
 *   - `@import` (any letter case), and `@use` / `@forward` of anything but the design-system
 *     helpers (`src/design-system/helpers`), named by load path or by a relative path into it;
 *   - an at-rule written with an escape, or an `@use` / `@forward` URL with a backslash in it;
 *   - CSS Modules `composes` / `compose-with` with a `from` that is not the bare word `global`
 *     (every `from` in the value counts, not only the first);
 *   - CSS Modules `@value ... from <file>` and `:import(...)`.
 *
 * It works in two layers, because a text scan alone keeps being evaded:
 *   1. The text layer (`findSassViolations`) reads the source. It is quick and names the
 *      offending line, but it sees only what is written, not what Sass works out from variables
 *      or interpolation.
 *   2. The compile layer (`compiledViolations`) compiles each `.scss` / `.sass` file with the
 *      repo's Sass, with `src/design-system` as the load path. Every file Sass loaded
 *      (`loadedUrls`) must be the file itself or sit inside the helpers folder. It then runs the
 *      text layer on the compiled CSS, where variables and interpolation are already resolved.
 *
 * Limits: a plain `.css` module has no Sass pass, so only the text layer reads it. In `.sass`, an
 * unclosed `/*` hides the rest of the file from the text layer (the indented syntax ends it at the
 * dedent); the compile layer covers that case. A stylesheet that does not compile is reported as a
 * failure. The loaders' own rules are mirrored here, not
 * run, so a loader change could open a route that neither layer knows about.
 *
 * Both layers are tested on in-memory examples (compiled against a scratch folder that stands
 * in for the repo), then run on the real tree.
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
 * Walks the text once, so a comment marker inside a string (`content: "//"`) isn't taken for a
 * comment, and an at-rule inside a string or a comment isn't taken for code. Returns two strings
 * as long as `text`: `masked` (comments and string contents blanked, used to find statements) and
 * `plain` (comments blanked only, used to read a statement's strings).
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
      // A string ends at its closing quote (a backslash escapes the next character) or at the
      // line end.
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
    } else if (char === '\\') {
      // A backslash outside a string escapes the next character: `\"` in `.a\"` is part of an
      // identifier, not the start of a string. Both are copied through unread.
      masked += char + (next ?? '');
      plain += char + (next ?? '');
      i += 2;
    } else {
      masked += char;
      plain += char;
      i += 1;
    }
  }
  return { masked, plain };
}

/**
 * True when `url` names the design-system helpers: a load-path name, or a relative path into the
 * folder.
 */
function isHelpersUrl(url: string, file: string): boolean {
  if (url.startsWith('.')) {
    const target = path.posix.normalize(path.posix.join(path.posix.dirname(file), url));
    return target === HELPERS_DIR || target.startsWith(`${HELPERS_DIR}/`);
  }
  // Normalise first, so `helpers/../tokens` is seen for what it is.
  const name = path.posix.normalize(url);
  return name === 'helpers' || name.startsWith('helpers/');
}

/**
 * Where the statement that starts at `from` ends: at `;`, at a `{` or `}` that opens or closes a
 * block, or (in the indented syntax) at a line break. A `(`, `[` or `#{` that is still open
 * carries it past a line break and past a `}`, so `composes: (\n  y from './z'\n)` is read whole.
 */
function statementEnd(masked: string, from: number, indented: boolean): number {
  let depth = 0;
  for (let i = from; i < masked.length; i += 1) {
    const char = masked[i];
    if (char === '#' && masked[i + 1] === '{') {
      depth += 1;
      i += 1;
    } else if (char === '(' || char === '[') depth += 1;
    else if (char === ')' || char === ']') depth = Math.max(0, depth - 1);
    else if (char === ';') return i;
    else if (char === '}') {
      if (depth === 0) return i;
      depth -= 1;
    } else if (char === '{' && depth === 0) return i;
    else if (char === '\n' && indented && depth === 0) return i;
  }
  return masked.length;
}

/**
 * The text layer: every rule a stylesheet breaks, found by reading its source. `file` is the
 * repo-relative path with forward slashes; `text` its contents. It cannot see what Sass computes
 * (see `compiledViolations`).
 */
function findSassViolations(file: string, text: string): SassViolation[] {
  const { masked, plain } = scan(text, file);
  const indented = file.endsWith('.sass');
  const found: SassViolation[] = [];
  const lineOf = (index: number) => masked.slice(0, index).split('\n').length;
  const tidy = (statement: string) => statement.replace(/\s+/g, ' ').trim();
  /**
   * Every statement that starts where `start` matches: its match, its line, its text, and its
   * masked text.
   */
  const statements = (start: RegExp) =>
    [...masked.matchAll(start)].map((match) => {
      const end = statementEnd(masked, match.index, indented);
      return {
        match,
        line: lineOf(match.index),
        statement: tidy(plain.slice(match.index, end)),
        inMasked: masked.slice(match.index, end),
      };
    });

  // An at-rule named with an escape (`@\75se`) is read by Sass as the plain name, but no pattern
  // below would see it, so any escape in an at-rule name is refused outright.
  for (const { line, statement } of statements(/@[\w-]*\\/g)) {
    found.push({ file, line, statement, reason: 'an at-rule written with an escape is refused' });
  }

  for (const { match, line, statement } of statements(/@(import|use|forward)(?![\w\\])/gi)) {
    const spelled = match[1] ?? '';
    const kind = spelled.toLowerCase();
    if (kind === 'import') {
      found.push({ file, line, statement, reason: '@import is refused (use @use of the helpers)' });
      continue;
    }
    // Sass reads `@USE` as a plain CSS at-rule, but a loader may not: only the exact lowercase
    // spelling passes.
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

  for (const { line, statement } of statements(/\b(?:composes|compose-with)\s*:/gi)) {
    // Every `from` counts: the loader splits `a from global, b from './x'` at the last one, so a
    // first `from global` proves nothing. A target other than the bare word `global` names a file.
    // A quote may follow `from` directly (`from"./z"`): Sass prints it back with a space.
    const fromFile = [...statement.matchAll(/\bfrom(?![\w-])\s*(\S*)/gi)].some(
      (from) => !/^global(?:[,)\]]|$)/.test(from[1] ?? ''),
    );
    if (fromFile)
      found.push({
        file,
        line,
        statement,
        reason: 'composes ... from a file is refused (only `from global` is allowed)',
      });
  }

  // `@value a, b from 'file'` (or from a bare name, which the loader also reads as a file). The
  // test runs on the masked text, so a `from` inside a string value is not taken for the keyword.
  for (const { line, statement, inMasked } of statements(/@value\b/gi)) {
    if (/(?:^|[\s,)\]])from(?![\w-])\s*['"\w-]/i.test(inMasked.slice('@value'.length)))
      found.push({ file, line, statement, reason: '@value ... from a file is refused' });
  }

  // ICSS `:import('file') { ... }`, the form `composes ... from` and `@value ... from` are turned
  // into.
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

/**
 * The compile layer: what Sass loads and produces for a `.scss` / `.sass` file (see the header).
 */
function compiledViolations(root: string, file: string, text: string): SassViolation[] {
  if (file.endsWith('.css')) return [];
  let result: sass.CompileResult;
  try {
    result = sass.compileString(text, {
      syntax: file.endsWith('.sass') ? 'indented' : 'scss',
      url: pathToFileURL(path.join(root, file)),
      loadPaths: [path.join(root, 'src/design-system')],
      logger: sass.Logger.silent,
    });
  } catch (error) {
    const message = error instanceof Error ? error.message : String(error);
    return [{ file, line: 1, statement: '', reason: `does not compile: ${message}` }];
  }
  const found: SassViolation[] = [];
  for (const url of result.loadedUrls) {
    const loaded =
      url.protocol === 'file:'
        ? path.relative(root, fileURLToPath(url)).split(path.sep).join('/')
        : url.href;
    if (loaded !== file && !loaded.startsWith(`${HELPERS_DIR}/`))
      found.push({
        file,
        line: 1,
        statement: loaded,
        reason: `Sass loaded a file outside the design-system helpers (${HELPERS_DIR})`,
      });
  }
  for (const violation of findSassViolations(file.replace(/\.(scss|sass)$/, '.css'), result.css))
    found.push({
      ...violation,
      file,
      reason: `in the compiled CSS: ${violation.reason}`,
    });
  return found;
}

/** Both layers. `root` is the (real) path of the repo, or of a scratch folder laid out like it. */
function findAllViolations(root: string, file: string, text: string): SassViolation[] {
  return [...findSassViolations(file, text), ...compiledViolations(root, file, text)];
}

/**
 * True for a stylesheet the guard covers: any `.scss`, `.sass` or `.css` file except the helpers.
 */
function isGuardedStylesheet(file: string): boolean {
  return /\.(scss|sass|css)$/.test(file) && !file.startsWith(`${HELPERS_DIR}/`);
}

/**
 * Every guarded stylesheet (module or global) under `dir`, as repo-relative paths with forward
 * slashes.
 */
function guardedStylesheets(dir: string): string[] {
  const found: string[] = [];
  const walk = (current: string) => {
    for (const entry of readdirSync(path.join(repoRoot, current), { withFileTypes: true })) {
      const next = `${current}/${entry.name}`;
      if (entry.isDirectory()) walk(next);
      else if (isGuardedStylesheet(next)) found.push(next);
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
    // Only the exact lowercase at-rule names pass; `@IMPORT` is plain CSS to Sass, but css-loader
    // follows it.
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

  it.each([
    '.a\\" { composes: y from "./z.css"; }',
    ".a\\' { composes: y from './z.css'; }",
    ".a { x: a\\\"b; composes: y from './z.css'; }",
    "@foo a\\\" ; @value q from './z.css';",
    "\\\":;:import('./z.css') { imported: a; }",
  ])('sees through an escaped quote outside a string in a .css module: %s', (text) => {
    const file = 'src/design-system/box/box.module.css';
    expect(findSassViolations(file, text)).toHaveLength(1);
    expect(findAllViolations('/unused', file, text)).toHaveLength(1);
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

describe('Sass import guard: the compile layer, on examples', () => {
  const at = 'src/app/_frame/box/box.module.scss';
  const atSass = 'src/app/_frame/box/box.module.sass';
  const inDesignSystem = 'src/design-system/box/box.module.scss';
  let root = '';

  // A scratch folder laid out like the repo, with a small stand-in for the helpers (they are not
  // built yet).
  beforeAll(() => {
    root = realpathSync(mkdtempSync(path.join(tmpdir(), 'sass-guard-')));
    const files: Record<string, string> = {
      'src/design-system/helpers/_index.scss': "@forward 'mixins';\n@forward 'link';\n",
      'src/design-system/helpers/_mixins.scss': '@mixin noop {\n  margin: 0;\n}\n',
      'src/design-system/helpers/_link.scss': '@mixin plain-link {\n  text-decoration: none;\n}\n',
      'src/design-system/_other.scss': '.from-other {\n  color: red;\n}\n',
      'src/app/_frame/_x.scss': '.from-x {\n  color: blue;\n}\n',
      'src/design-system/photo/photo.module.scss': '.photo {\n  margin: 0;\n}\n',
    };
    for (const [name, contents] of Object.entries(files)) {
      mkdirSync(path.dirname(path.join(root, name)), { recursive: true });
      writeFileSync(path.join(root, name), contents);
    }
  });
  afterAll(() => rmSync(root, { recursive: true, force: true }));

  const text = (file: string, source: string) => findSassViolations(file, source);
  const compiled = (file: string, source: string) => compiledViolations(root, file, source);

  // [what it is, file, source, caught by the text layer, caught by the compile layer]
  const probes: [string, string, string, boolean, boolean][] = [
    // No space after `from`: Sass prints it back with one, which is what the loader reads.
    [
      'no space: from global,y from"./z"',
      at,
      '.a { composes: x from global,y from"./z"; }',
      true,
      true,
    ],
    ["no space: from'./z'", at, ".a { composes: y from'./z'; }", true, true],
    [
      'no space, .sass: from global,y from"./z"',
      atSass,
      '.a\n  composes: x from global,y from"./z"\n',
      true,
      true,
    ],
    ["no space, .sass: from'./z'", atSass, ".a\n  composes: y from'./z'\n", true, true],
    // .sass values that run on across line breaks inside brackets.
    [
      '.sass parens over lines (1)',
      atSass,
      ".a\n  composes: (x from global,\n  y from './z')\n",
      true,
      true,
    ],
    [
      '.sass parens over lines (2)',
      atSass,
      ".a\n  composes: (\n    y from './z'\n  )\n",
      true,
      true,
    ],
    // Values Sass works out: the source never says `composes: ... from './z'`.
    ['computed property name', at, "$p: composes;\n.a { #{$p}: y from './z'; }", false, true],
    ['interpolated string', at, '.a { composes: x from global, #{\'y from "./z"\'}; }', true, true],
    ['variable value', at, "$v: y from './z';\n.a { composes: $v; }", false, true],
    ['interpolated from', at, "$f: from;\n.a { composes: y #{$f} './z'; }", false, true],
    // Imports of another file.
    ["@use '../x' as x", at, "@use '../x' as x;\n.a { b: c; }", true, true],
    ["@import '../x'", at, "@import '../x';\n.a { b: c; }", true, true],
    ['escaped @use URL', at, "@use 'helpers/\\2e\\2e/other';\n.a { b: c; }", true, true],
    [
      'escaped @forward URL',
      inDesignSystem,
      "@forward 'helpers/\\2e\\2e/other';\n.a { b: c; }",
      true,
      true,
    ],
    ['escaped at-rule name', at, "@\\75se '../x';\n.a { b: c; }", true, true],
    [
      '@import of a CSS url',
      at,
      "@import url('https://example.com/a.css');\n.a { b: c; }",
      true,
      true,
    ],
    ['@import of a .css file', at, "@import 'other.css';\n.a { b: c; }", true, true],
    [
      '@value from a file',
      at,
      "@value primary from './other.module.css';\n.a { b: c; }",
      true,
      true,
    ],
    [':import', at, ":import('./other.module.css') { imported: b; }\n.a { b: c; }", true, true],
  ];

  it.each(probes)('refuses %s', (_name, file, source, byText, byCompile) => {
    expect(text(file, source).length > 0, 'text layer').toBe(byText);
    expect(compiled(file, source).length > 0, 'compile layer').toBe(byCompile);
    expect(findAllViolations(root, file, source).length).toBeGreaterThan(0);
  });

  it('settles a loaded file conclusively, whatever the URL looks like', () => {
    const violations = compiled(at, "@use 'helpers/\\2e\\2e/other';\n.a { b: c; }");
    expect(violations.map((v) => v.statement)).toEqual(['src/design-system/_other.scss']);
  });

  it('compiles a file that uses the helpers, and passes it', () => {
    const source = "@use 'helpers' as h;\n@use 'helpers/link';\n.a { @include h.noop; }\n";
    expect(compiled(at, source)).toEqual([]);
    expect(findAllViolations(root, at, source)).toEqual([]);
    const result = sass.compileString(source, {
      url: pathToFileURL(path.join(root, at)),
      loadPaths: [path.join(root, 'src/design-system')],
    });
    expect(result.loadedUrls.map((url) => path.relative(root, fileURLToPath(url)))).toContain(
      path.join('src/design-system/helpers/_mixins.scss'),
    );
  });

  it.each([
    ["@forward 'helpers/link';\n.a { b: c; }", inDesignSystem],
    ["@use '../helpers/mixins';\n.a { b: c; }", inDesignSystem],
    ["@use 'helpers' as h;\n.a { composes: a; }", at],
    ['.a { composes: a from global; }\n.b { composes: x from global,y from global; }', at],
    ['.a { composes: a b; }', at],
    ['.a::before { content: "\\201C"; }', at],
    ['.a::after { content: "\\2014 \\"quoted\\""; }', at],
    ['@value primary: #fff;\n.a { color: primary; }', at],
    ['$gap: 4px;\n.a { margin: $gap; composes: b from global; }', at],
    ['.a\n  composes: b from global\n  color: red\n', atSass],
    ["@use 'helpers' as h\n.a\n  @include h.noop\n", atSass],
  ])('still accepts %s', (source, file) => {
    expect(findAllViolations(root, file, source)).toEqual([]);
  });

  describe('a global (non-module) stylesheet', () => {
    const globalFile = 'src/design-system/base/base.scss';

    it('is refused for @use of a module stylesheet, by both layers', () => {
      const source = "@use '../photo/photo.module.scss';\n.a { b: c; }\n";
      expect(text(globalFile, source)).toHaveLength(1);
      expect(compiled(globalFile, source).map((v) => v.statement)).toContain(
        'src/design-system/photo/photo.module.scss',
      );
      expect(findAllViolations(root, globalFile, source).length).toBeGreaterThan(0);
    });

    it('is refused for @import and for composes from a file', () => {
      expect(findAllViolations(root, globalFile, "@import '../photo/photo.module';\n")).not.toEqual(
        [],
      );
      const css = 'src/design-system/base/base.css';
      expect(findAllViolations(root, css, ".a { composes: b from './x.css'; }\n")).not.toEqual([]);
    });

    it("is accepted for @use 'helpers'", () => {
      const source = "@use 'helpers' as h;\n:root { --gap: 4px; }\n.a { @include h.noop; }\n";
      expect(findAllViolations(root, globalFile, source)).toEqual([]);
    });
  });

  it('guards every stylesheet under src except the helpers', () => {
    for (const file of [
      'src/design-system/tokens/tokens.scss',
      'src/design-system/base/base.scss',
      'src/design-system/base/base.css',
      'src/design-system/photo/photo.module.scss',
      'src/app/_frame/box/box.module.sass',
      'src/design-system/helpers-extra/leak.scss',
    ])
      expect(isGuardedStylesheet(file), file).toBe(true);
    for (const file of [
      'src/design-system/helpers/_index.scss',
      'src/design-system/helpers/mixins/_link.scss',
      'src/design-system/photo/Photo.tsx',
    ])
      expect(isGuardedStylesheet(file), file).toBe(false);
  });

  it('reports a stylesheet that does not compile, with the Sass message', () => {
    const violations = compiled(at, "@use 'nowhere';\n");
    expect(violations).toHaveLength(1);
    expect(violations[0]?.reason).toContain('does not compile');
    expect(violations[0]?.reason).toContain("Can't find stylesheet");
  });

  it('leaves a plain .css module to the text layer', () => {
    const file = 'src/design-system/box/box.module.css';
    expect(compiled(file, "@import 'x';")).toEqual([]);
    expect(findAllViolations(root, file, "@import 'x';")).toHaveLength(1);
  });
});

describe('Sass import guard: the real tree', () => {
  const stylesheets = guardedStylesheets('src');
  const realRoot = realpathSync(repoRoot);

  it('finds the stylesheets (Photo has one)', () => {
    expect(stylesheets).toContain('src/design-system/photo/photo.module.scss');
  });

  it('finds no @import, no @use or @forward outside the helpers, and no composes from a file', () => {
    const violations = stylesheets.flatMap((file) =>
      findAllViolations(realRoot, file, readFileSync(path.join(realRoot, file), 'utf8')),
    );
    expect(violations).toEqual([]);
  });
});
