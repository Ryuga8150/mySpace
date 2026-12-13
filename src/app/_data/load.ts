import { readFileSync } from 'node:fs';
import { relative, resolve } from 'node:path';
import {
  PUBLIC_DATA_FILE,
  previewSiteSchema,
  publishedSiteSchema,
  siteDocumentSchema,
  type SiteDocument,
} from '@/contract/published/index.ts';

/**
 * Loading the published data file (T5/T6 file interface, PCR-m1_foundations "Shared hot spots").
 *
 * The app reads ONE file at build time: the one named by `MYSPACE_DATA_FILE`, or `.generated/public/site.json`
 * when the variable is not set. There is no other fallback: a missing or invalid file stops the build with a
 * message that says what to do. No content parsing happens here (the pipeline did it) and no image is
 * fetched (D-152).
 */

export const DATA_FILE_ENV = 'MYSPACE_DATA_FILE';

/** The most validation problems a failure message lists. */
const MAX_LISTED_ISSUES = 10;

/** A problem with the data file, with a message meant to be read in a build log. */
export class DataFileError extends Error {
  override name = 'DataFileError';
}

type Env = Readonly<Record<string, string | undefined>>;
type ReadFile = (absolutePath: string) => string;

/** Where the data file is, as an absolute path, and how to name it in a message. */
export function resolveDataFile(
  env: Env = process.env,
  cwd: string = process.cwd(),
): { absolute: string; label: string } {
  const named = env[DATA_FILE_ENV];
  if (named !== undefined && named.trim() === '') {
    throw new DataFileError(
      `${DATA_FILE_ENV} is set but empty. Unset it to read ${PUBLIC_DATA_FILE}, or point it at a published data file.`,
    );
  }
  const absolute = resolve(cwd, named ?? PUBLIC_DATA_FILE);
  const rel = relative(cwd, absolute);
  return { absolute, label: rel === '' || rel.startsWith('..') ? absolute : rel };
}

/**
 * Read, parse and validate the published data (PUBLIC or PREVIEW). Throws a `DataFileError` when the file is
 * missing, is not JSON, or does not have the published shape.
 */
export function loadSiteDocument(
  env: Env = process.env,
  cwd: string = process.cwd(),
  read: ReadFile = (path) => readFileSync(path, 'utf8'),
): SiteDocument {
  const { absolute, label } = resolveDataFile(env, cwd);

  let text: string;
  try {
    text = read(absolute);
  } catch (error) {
    const code = (error as { code?: string }).code;
    const reason =
      code === 'ENOENT' ? 'does not exist' : `could not be read (${String(code ?? error)})`;
    throw new DataFileError(
      `The published data file ${label} ${reason}. ` +
        `The build reads ${DATA_FILE_ENV}, or ${PUBLIC_DATA_FILE} when it is not set. ` +
        `Run \`npm run publish\` to create it, or point ${DATA_FILE_ENV} at a published data file.`,
      { cause: error },
    );
  }

  let json: unknown;
  try {
    json = JSON.parse(text);
  } catch (error) {
    throw new DataFileError(
      `The published data file ${label} is not valid JSON: ${(error as Error).message}`,
      { cause: error },
    );
  }

  const result = siteDocumentSchema.safeParse(json);
  if (result.success) return result.data;

  // The union reports every problem of both documents; report the ones of the document it claims to be.
  const mode = (json as { build?: { mode?: unknown } } | null)?.build?.mode;
  const specific = (mode === 'preview' ? previewSiteSchema : publishedSiteSchema).safeParse(json);
  const issues = (specific.success ? result.error.issues : specific.error.issues).slice(
    0,
    MAX_LISTED_ISSUES,
  );
  const total = specific.success ? result.error.issues.length : specific.error.issues.length;
  const lines = issues.map(
    (issue) => `  - ${issue.path.join('.') || '(document)'}: ${issue.message}`,
  );
  throw new DataFileError(
    `The published data file ${label} does not match the published data shape ` +
      `(${total} problem${total === 1 ? '' : 's'}${total > issues.length ? `, first ${issues.length} shown` : ''}):\n` +
      lines.join('\n'),
  );
}
