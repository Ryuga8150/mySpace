import { lstatSync, readdirSync, readFileSync } from 'node:fs';
import { join, relative, sep } from 'node:path';

/** A content file, read but not yet checked. `path` is relative to the repository root, with `/` separators. */
export interface SourceFile {
  readonly path: string;
  readonly text: string;
}

/** Where the two kinds of content live, relative to the repository root. */
export const FIXTURES_DIR = 'fixtures/content/valid';
export const CONTENT_DIR = 'content';

/** Thrown when the content folder can't be read safely (a symbolic link). The CLI prints it and exits 2. */
export class ContentLoadError extends Error {}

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
        throw new ContentLoadError(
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
  let info;
  try {
    info = lstatSync(start);
  } catch {
    return []; // the folder does not exist: no content
  }
  if (info.isSymbolicLink()) {
    throw new ContentLoadError(`${dir}/ is a symbolic link, which is not allowed in content.`);
  }
  if (!info.isDirectory()) return [];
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
 * Release mode refuses any file under `fixtures/` (D-151). Symbolic links are refused when the files are
 * listed, so the path as written is the place the file really is.
 */
export function filesUnderFixtures(files: readonly SourceFile[]): string[] {
  return files
    .map((file) => file.path)
    .filter((path) => {
      const normal = path.replace(/^\.\//, '');
      return normal === 'fixtures' || normal.startsWith('fixtures/');
    });
}
