import { lstatSync, readdirSync, readFileSync, realpathSync } from 'node:fs';
import { join, relative, sep } from 'node:path';

/** A content file, read but not yet checked. `path` is relative to the repository root, with `/` separators. */
export interface SourceFile {
  readonly path: string;
  readonly text: string;
}

/** Where the two kinds of content live, relative to the repository root. */
export const FIXTURES_DIR = 'fixtures/content/valid';
export const CONTENT_DIR = 'content';

const toPosix = (path: string): string => path.split(sep).join('/');

/**
 * Every `.md` file under a folder, sorted by path. Dotfiles and README files are not content. Symbolic links
 * are refused: a link could lead outside the folder the run is allowed to read (for example into `fixtures/`
 * from `content/`).
 */
export function listContentFiles(root: string, dir: string): string[] {
  const found: string[] = [];
  const walk = (folder: string): void => {
    for (const name of readdirSync(folder).sort()) {
      if (name.startsWith('.')) continue;
      const full = join(folder, name);
      const info = lstatSync(full);
      if (info.isSymbolicLink()) {
        throw new Error(
          `${toPosix(relative(root, full))} is a symbolic link, which is not allowed in content.`,
        );
      }
      if (info.isDirectory()) walk(full);
      else if (name.endsWith('.md') && name.toLowerCase() !== 'readme.md') {
        found.push(toPosix(relative(root, full)));
      }
    }
  };
  const start = join(root, dir);
  try {
    if (!lstatSync(start).isDirectory()) return [];
  } catch {
    return [];
  }
  if (lstatSync(start).isSymbolicLink())
    throw new Error(`${dir} is a symbolic link, which is not allowed.`);
  walk(start);
  return found;
}

/** Reads every content file under `dir`. */
export function readContentFiles(root: string, dir: string): SourceFile[] {
  return listContentFiles(root, dir).map((path) => ({
    path,
    text: readFileSync(join(root, path), 'utf8'),
  }));
}

/**
 * Release mode refuses any file under `fixtures/` (D-151). Checks the path as written and where it really
 * lives, so a link or a renamed folder can't smuggle a fixture in.
 */
export function filesUnderFixtures(root: string, files: readonly SourceFile[]): string[] {
  const fixturesRoot = (() => {
    try {
      return realpathSync(join(root, 'fixtures'));
    } catch {
      return undefined;
    }
  })();
  return files
    .filter((file) => {
      const normal = file.path.replace(/^\.\//, '');
      if (normal === 'fixtures' || normal.startsWith('fixtures/')) return true;
      if (fixturesRoot === undefined) return false;
      try {
        const real = realpathSync(join(root, file.path));
        return real === fixturesRoot || real.startsWith(fixturesRoot + sep);
      } catch {
        return false;
      }
    })
    .map((file) => file.path);
}
