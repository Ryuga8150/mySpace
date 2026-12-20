import { readdirSync } from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { describe, expect, it } from 'vitest';

/**
 * The component-folder layout check (D-155, modules.md §16). The dependency rules say who may import what;
 * this says where components may sit. It scans the app areas (`src/app/_*`) and the design system:
 *   - a component's `.tsx` sits directly in its own folder: `<area>/<folder>/<Name>.tsx`, never in the area's
 *     root and never deeper;
 *   - one folder holds one component, and the folder is the kebab case of the component's file name;
 *   - the folder has an `index.ts`, its public face;
 *   - a stylesheet is `<folder>.module.scss` (or .sass, .css) in a folder that has a component.
 * Test files may sit beside the component. Route files (`src/app/page.tsx`, `src/app/projects/[id]/...`) are
 * outside the `_*` areas and are not checked.
 *
 * The checker is tested on in-memory file lists, then run on the real tree.
 */

const repoRoot = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../../..');

const TEST_FILE = /\.test\.[cm]?[jt]sx?$/;
const STYLESHEET = /\.module\.(scss|sass|css)$/;

/** `HomePrefetch` -> `home-prefetch`, `UIKit` -> `ui-kit`. */
const kebab = (name: string) =>
  name
    .replace(/([a-z0-9])([A-Z])/g, '$1-$2')
    .replace(/([A-Z]+)([A-Z][a-z])/g, '$1-$2')
    .toLowerCase();

/** Splits a repo-relative path into [area, ...inside the area], or null when it is outside every checked area. */
function inArea(file: string): [string, string[]] | null {
  const app = /^(src\/app\/_[^/]+)\/(.+)$/.exec(file);
  if (app) return [app[1] ?? '', (app[2] ?? '').split('/')];
  const designSystem = /^(src\/design-system)\/(.+)$/.exec(file);
  if (designSystem) return [designSystem[1] ?? '', (designSystem[2] ?? '').split('/')];
  return null;
}

/** What is wrong with the layout of these repo-relative file paths (empty when all is well). */
function checkComponentFolders(files: readonly string[]): string[] {
  const problems: string[] = [];
  const all = new Set(files);
  const components = new Map<string, string[]>(); // "<area>/<folder>" -> its .tsx files
  const stylesheets = new Map<string, string[]>();

  for (const file of [...files].sort()) {
    const located = inArea(file);
    if (!located) continue;
    const [area, inside] = located;
    const name = inside[inside.length - 1] ?? '';
    const isComponentFile = name.endsWith('.tsx') && !TEST_FILE.test(name);
    const isStylesheet = STYLESHEET.test(name);
    if (!isComponentFile && !isStylesheet) continue;
    const kind = isComponentFile ? 'component' : 'stylesheet';
    if (inside.length === 1) {
      problems.push(`${file}: a ${kind} must sit in its own folder, not in the root of ${area}`);
      continue;
    }
    if (inside.length > 2) {
      problems.push(
        `${file}: a ${kind} sits directly in its folder (${area}/<folder>/), not deeper`,
      );
      continue;
    }
    const folder = `${area}/${inside[0]}`;
    const into = isComponentFile ? components : stylesheets;
    into.set(folder, [...(into.get(folder) ?? []), file]);
  }

  for (const [folder, tsx] of components) {
    if (tsx.length > 1)
      problems.push(
        `${folder}: holds ${tsx.length} components (${tsx.map((f) => path.posix.basename(f)).join(', ')}); one folder holds one component`,
      );
    for (const file of tsx) {
      const base = path.posix.basename(file, '.tsx');
      if (kebab(base) !== path.posix.basename(folder))
        problems.push(`${file}: the folder should be named "${kebab(base)}"`);
    }
    if (!all.has(`${folder}/index.ts`))
      problems.push(`${folder}: has no index.ts (its public face)`);
  }

  for (const [folder, sheets] of stylesheets) {
    for (const file of sheets) {
      const base = path.posix.basename(file).replace(STYLESHEET, '');
      if (base !== path.posix.basename(folder))
        problems.push(
          `${file}: the stylesheet should be named "${path.posix.basename(folder)}.module.<ext>"`,
        );
    }
    if (!components.has(folder))
      problems.push(
        `${folder}: has a stylesheet but no component (no empty or orphan stylesheets)`,
      );
  }
  return problems;
}

/** Every file under `dir`, as repo-relative paths with forward slashes. */
function listFiles(dir: string): string[] {
  const found: string[] = [];
  const walk = (current: string) => {
    for (const entry of readdirSync(path.join(repoRoot, current), { withFileTypes: true })) {
      const next = `${current}/${entry.name}`;
      if (entry.isDirectory()) walk(next);
      else found.push(next);
    }
  };
  walk(dir);
  return found;
}

const OK = [
  'src/app/_shared/site-link/SiteLink.tsx',
  'src/app/_shared/site-link/index.ts',
  'src/app/_shared/site-link/site-link.module.scss',
  'src/app/_shared/site-link/SiteLink.test.tsx',
  'src/app/_shared/format.ts',
  'src/app/_data/home-prefetch/HomePrefetch.tsx',
  'src/app/_data/home-prefetch/index.ts',
  'src/app/_data/load.ts',
  'src/app/_sections/whats-next-view/WhatsNextView.tsx',
  'src/app/_sections/whats-next-view/index.ts',
  'src/design-system/photo/Photo.tsx',
  'src/design-system/photo/index.ts',
  'src/design-system/photo/photo.module.scss',
  'src/design-system/ui-kit/UIKit.tsx',
  'src/design-system/ui-kit/index.ts',
  // Not components, and not checked: helpers, tokens, route files.
  'src/design-system/helpers/_mixins.scss',
  'src/design-system/tokens/colors.ts',
  'src/app/page.tsx',
  'src/app/projects/[id]/page.tsx',
];

describe('component-folder layout: the checker, on examples', () => {
  it('accepts a correct layout, with tests beside components and route files outside the areas', () => {
    expect(checkComponentFolders(OK)).toEqual([]);
  });

  it.each([
    [
      'a .tsx in the area root',
      ['src/app/_shared/Flat.tsx'],
      'src/app/_shared/Flat.tsx: a component must sit in its own folder',
    ],
    [
      'a .tsx in the design-system root',
      ['src/design-system/Flat.tsx'],
      'src/design-system/Flat.tsx: a component must sit in its own folder',
    ],
    [
      'a .tsx nested deeper',
      ['src/app/_frame/tabs/parts/Part.tsx', 'src/app/_frame/tabs/index.ts'],
      'src/app/_frame/tabs/parts/Part.tsx: a component sits directly in its folder',
    ],
    [
      'two components in one folder',
      [
        'src/app/_shared/links/SiteLink.tsx',
        'src/app/_shared/links/ExternalLink.tsx',
        'src/app/_shared/links/index.ts',
      ],
      'src/app/_shared/links: holds 2 components',
    ],
    [
      'a folder not named for its component',
      ['src/app/_shared/links/SiteLink.tsx', 'src/app/_shared/links/index.ts'],
      'src/app/_shared/links/SiteLink.tsx: the folder should be named "site-link"',
    ],
    [
      'a folder without index.ts',
      ['src/app/_shared/site-link/SiteLink.tsx'],
      'src/app/_shared/site-link: has no index.ts',
    ],
    [
      'a stylesheet not named for its folder',
      [
        'src/app/_shared/site-link/SiteLink.tsx',
        'src/app/_shared/site-link/index.ts',
        'src/app/_shared/site-link/styles.module.scss',
      ],
      'src/app/_shared/site-link/styles.module.scss: the stylesheet should be named "site-link.module.<ext>"',
    ],
    [
      'a stylesheet in a folder with no component',
      ['src/app/_shared/site-link/site-link.module.scss', 'src/app/_shared/site-link/index.ts'],
      'src/app/_shared/site-link: has a stylesheet but no component',
    ],
    [
      'a stylesheet in the area root',
      ['src/app/_shared/shared.module.scss'],
      'src/app/_shared/shared.module.scss: a stylesheet must sit in its own folder',
    ],
    [
      'a stylesheet nested deeper',
      ['src/design-system/photo/styles/photo.module.css'],
      'src/design-system/photo/styles/photo.module.css: a stylesheet sits directly in its folder',
    ],
  ])('refuses %s', (_label, files, expected) => {
    const problems = checkComponentFolders(files);
    expect(
      problems.some((problem) => problem.startsWith(expected)),
      problems.join('\n'),
    ).toBe(true);
  });

  it('turns a PascalCase name into the kebab-case folder name', () => {
    expect(
      ['HomePrefetch', 'NotFoundView', 'WhatsNextView', 'VisuallyHidden', 'Photo', 'UIKit'].map(
        kebab,
      ),
    ).toEqual([
      'home-prefetch',
      'not-found-view',
      'whats-next-view',
      'visually-hidden',
      'photo',
      'ui-kit',
    ]);
  });
});

describe('component-folder layout: the real tree', () => {
  const files = [...listFiles('src/app'), ...listFiles('src/design-system')];

  it('finds the components', () => {
    expect(files).toContain('src/design-system/photo/Photo.tsx');
    expect(files).toContain('src/app/_shared/site-link/SiteLink.tsx');
  });

  it('has every component in its own correctly named folder, with an index.ts', () => {
    expect(checkComponentFolders(files)).toEqual([]);
  });
});
