import { lstatSync, readdirSync, readFileSync, existsSync } from 'node:fs';
import { join, relative, sep, extname } from 'node:path';
import { gzipSync } from 'node:zlib';
import type { ContentSet } from './content-set.ts';
import { describeMatch, findPhoneLike, normalise, type PhoneMatch } from './phone.ts';
import type { Finding } from './types.ts';

/**
 * Stage 4, Verify (D-064, D-067, D-152; content-model.md §7). Reads the finished `out/` folder, never the
 * content, and fails if the output is wrong:
 *
 * - DRAFT-IN-OUTPUT: a draft entry's ID, a temp value or a preview marker anywhere in the output.
 * - SAFE-PHONE-LIKE: phone-like text in the pages and data that no reviewed exception covers, read twice
 *   (the file as written, and the text a visitor reads once the tags are gone), plus any link with a phone
 *   scheme.
 * - MEDIA-OUTPUT-COPY: an image or video file in the output (photos stay at their own hosts, D-152). The
 *   repository's own static assets are allowed by the explicit list below.
 * - `404.html` exists (a real 404, FR-GLB-09).
 * - Release mode only: no fixture ("sample-") ID, no SAMPLE DATA banner marker and no `sampleData: true`.
 * - Home's first-visit weight: a WARNING over the 1 MB target (D-067, D-082). It never blocks.
 */

/** Files of the repository's own that the output may hold. Everything else with a media extension is a copy. */
export const ALLOWED_STATIC_ASSETS: readonly string[] = ['favicon.ico'];

/** The bundler's own folder for images and fonts imported from source code (never content). */
export const ALLOWED_ASSET_FOLDERS: readonly string[] = ['_next/static/media/'];

export const MEDIA_EXTENSIONS: readonly string[] = [
  '.png',
  '.jpg',
  '.jpeg',
  '.jfif',
  '.gif',
  '.webp',
  '.avif',
  '.apng',
  '.bmp',
  '.tif',
  '.tiff',
  '.heic',
  '.heif',
  '.ico',
  '.svg',
  '.mp4',
  '.m4v',
  '.mov',
  '.webm',
  '.mkv',
  '.avi',
  '.ogv',
  '.mpeg',
  '.mpg',
];

/** Files read as text. Anything else is binary and skipped. */
const TEXT_EXTENSIONS = new Set([
  '.html',
  '.htm',
  '.txt',
  '.json',
  '.xml',
  '.js',
  '.mjs',
  '.css',
  '.map',
  '.webmanifest',
  '.svg',
]);
/** Where phone-like text matters: the pages and the data, not the bundled code. */
const PHONE_SCAN_EXTENSIONS = new Set(['.html', '.htm', '.txt', '.json', '.xml']);
/** Where the release-mode markers are looked for (rendered output and data, not the code that could print them). */
const MARKER_SCAN_EXTENSIONS = PHONE_SCAN_EXTENSIONS;

export const BANNER_MARKER = 'data-banner="sample-data"';
export const PREVIEW_MARKERS = ['data-banner="preview"', '"mode":"preview"', '"mode": "preview"'];
export const WEIGHT_TARGET_BYTES = 1_000_000;

export interface LeakTargets {
  /** IDs of draft entries (including draft build-log entries). */
  readonly draftIds: readonly string[];
  /** Values a draft or a block marked temp. */
  readonly tempValues: readonly string[];
}

export interface VerifyInput {
  readonly outDir: string;
  readonly releaseMode: boolean;
  /** The reviewed number exceptions from the site settings. */
  readonly numberExceptions: readonly string[];
  readonly leaks: LeakTargets;
}

export interface WeightReport {
  readonly bytes: number;
  readonly files: readonly { path: string; bytes: number }[];
}

export interface VerifyResult {
  readonly findings: readonly Finding[];
  readonly weight: WeightReport | undefined;
}

const toPosix = (path: string): string => path.split(sep).join('/');

/** The draft IDs and temp values a content set holds, which must not appear in public output. */
export function leakTargetsOf(set: ContentSet): LeakTargets {
  const draftIds = set.entries
    .filter((item) => item.entry.state !== 'published')
    .map((item) => item.entry.id);
  const tempValues: string[] = [];
  const read = (record: object, paths: readonly string[]) => {
    for (const path of paths) {
      let value: unknown = record;
      for (const part of path.split('.')) {
        value =
          value !== null && typeof value === 'object'
            ? (value as Record<string, unknown>)[part]
            : undefined;
      }
      if (typeof value === 'string' && value.length >= 8) tempValues.push(value);
    }
  };
  for (const item of set.entries) read(item.entry, item.entry.temp);
  for (const item of set.blocks) read(item.block, item.block.temp);
  return { draftIds, tempValues };
}

function walk(root: string): { files: string[]; problems: string[] } {
  const files: string[] = [];
  const problems: string[] = [];
  const visit = (folder: string): void => {
    for (const name of readdirSync(folder).sort()) {
      const full = join(folder, name);
      const info = lstatSync(full);
      if (info.isSymbolicLink()) problems.push(toPosix(relative(root, full)));
      else if (info.isDirectory()) visit(full);
      else files.push(toPosix(relative(root, full)));
    }
  };
  visit(root);
  return { files, problems };
}

function isAllowedAsset(path: string): boolean {
  return (
    ALLOWED_STATIC_ASSETS.includes(path) ||
    ALLOWED_ASSET_FOLDERS.some((folder) => path.startsWith(folder))
  );
}

/**
 * Next's data (the flight) is rows: `<hex id>:<body>`. A row ends at a newline, so a row's number and the next
 * row's ID would read as one run of digits (`13:300\n14:true` is `300`, a newline and `14`). This puts a hard
 * break (`|`, which is not a separator) at a row boundary, and only there, so that a number inside a row's
 * text is never split. Newlines are not always boundaries: a text row (`<id>:T<hex length>,<text>`) holds raw
 * newlines, and the text of any other row is JSON, where a newline is the two characters `\n`. So a boundary
 * is taken only where the data really is rows:
 *
 * - the text starts with a row (`<0 to 8 hex digits>:` and a non-space character), as every flight does;
 * - a row that is not a text row ends at its first real newline (an escaped `\n` is text), and is complete: a
 *   JSON value, or a type letter and a JSON value (`I[...]`, `HL[...]`, `C`), with no space around it;
 * - a text row is skipped over by its declared length in bytes (the next row follows its last byte);
 * - the next row starts like a row and is itself complete (a text row has its whole declared length, any
 *   other row is a complete JSON row): a break is added only after that is known.
 *
 * The first thing that does not fit stops the breaking, and everything from there on is read as written, so
 * data this does not recognise is never read less strictly than it was before this rule: at worst the plain
 * reading applies. A plain text file (`humans.txt`) does not start with a row, so it gets no break, and neither
 * does a page's chunk that begins in the middle of a row (Next may split a row across two chunks).
 */
const ROW_START = /([0-9a-f]{0,8}):(?=\S)/y;
const TEXT_ROW = /T([0-9a-f]+),/y;

/** The index where `length` bytes of UTF-8 text starting at `from` end, or `undefined` if the text is shorter. */
function endOfBytes(text: string, from: number, length: number): number | undefined {
  let bytes = 0;
  let index = from;
  while (bytes < length) {
    const code = text.codePointAt(index);
    if (code === undefined) return undefined;
    const char = String.fromCodePoint(code);
    bytes += Buffer.byteLength(char);
    index += char.length;
  }
  return bytes === length ? index : undefined;
}

function isJson(text: string): boolean {
  try {
    JSON.parse(text);
    return true;
  } catch {
    return false;
  }
}

/** A complete row body that is not a text row: JSON, or capital letters and JSON, with nothing around it. */
function isPlainRowBody(body: string): boolean {
  if (body === '' || body !== body.trim()) return false;
  if (isJson(body)) return true;
  const type = /^[A-Z]+/.exec(body)?.[0] ?? '';
  const rest = body.slice(type.length);
  return type !== '' && (rest === '' || isJson(rest));
}

function startsRow(text: string, at: number): number | undefined {
  ROW_START.lastIndex = at;
  const found = ROW_START.exec(text);
  return found === null ? undefined : at + found[0].length;
}

/** The row whose body starts at `at` is whole: a text row with its full declared length, or a complete plain body. */
function rowIsComplete(text: string, at: number): boolean {
  TEXT_ROW.lastIndex = at;
  const textRow = TEXT_ROW.exec(text);
  if (textRow !== null) {
    return (
      endOfBytes(text, at + textRow[0].length, Number.parseInt(textRow[1] ?? '', 16)) !== undefined
    );
  }
  const newline = text.indexOf('\n', at);
  return isPlainRowBody(text.slice(at, newline === -1 ? text.length : newline));
}

/** The flight text with a `|` at every row boundary. Text that is not rows is returned as it is. */
export function breakFlightRows(text: string): string {
  let out = '';
  let rowStart = 0;
  let body = startsRow(text, 0);
  while (body !== undefined) {
    // `end` is where the row's content stops; `next` is where the following row starts.
    let end: number | undefined;
    let next: number | undefined;
    TEXT_ROW.lastIndex = body;
    const textRow = TEXT_ROW.exec(text);
    if (textRow !== null) {
      // A text row has no newline of its own at the end: the next row follows its last byte.
      end = endOfBytes(text, body + textRow[0].length, Number.parseInt(textRow[1] ?? '', 16));
      next = end;
    } else {
      const newline = text.indexOf('\n', body);
      end = newline === -1 ? text.length : newline;
      if (!isPlainRowBody(text.slice(body, end))) break;
      next = end + 1;
    }
    // The last row has no row after it: nothing to break.
    if (end === undefined || next === undefined || next >= text.length) break;
    const after = startsRow(text, next);
    // A break is added only once the row after it is known to be whole too.
    if (after === undefined || !rowIsComplete(text, after)) break;
    out += `${text.slice(rowStart, next)}|`;
    rowStart = next;
    body = after;
  }
  return out + text.slice(rowStart);
}

/** `self.__next_f.push([1,"..."])`: a page's inline flight chunk, a JSON string. */
const FLIGHT_PUSH = /(self\.__next_f\.push\(\[1,)("(?:[^"\\]|\\.)*")(\]\))/g;

/** A JSON string safe to sit in a script: `<`, `>`, `&` and the line separators as `\uXXXX`. */
function escapeForScript(json: string): string {
  return json.replace(
    /[<>&\u2028\u2029]/g,
    (char) => `\\u${char.charCodeAt(0).toString(16).padStart(4, '0')}`,
  );
}

/**
 * The file with its flight rows broken at their boundaries: in a `.txt` data file, the whole file; in a page,
 * only the inline chunks, each read as the text the browser reads (the string decoded). Nothing else in a
 * page (other scripts, JSON-LD, attributes, text) gets a break. Every file is still scanned in full.
 */
function withFlightBreaks(text: string, extension: string): string {
  if (extension === '.txt') return breakFlightRows(text);
  if (extension !== '.html' && extension !== '.htm') return text;
  return text.replace(FLIGHT_PUSH, (whole, head: string, literal: string, tail: string) => {
    let chunk: unknown;
    try {
      chunk = JSON.parse(literal);
    } catch {
      return whole;
    }
    if (typeof chunk !== 'string') return whole;
    const broken = breakFlightRows(chunk);
    // Written back the way Next writes a chunk: no raw `<`, `>`, `&` or line separators, so nothing in it
    // can look like a tag or a comment to the readings that follow.
    return broken === chunk ? whole : `${head}${escapeForScript(JSON.stringify(broken))}${tail}`;
  });
}

/** Text with the parts that are not for visitors to read removed: styles and comments. */
function forPhoneScan(text: string, extension: string): string {
  return extension === '.html' || extension === '.htm'
    ? text.replace(/<style[\s\S]*?<\/style>/gi, ' ').replace(/<!--[\s\S]*?-->/g, ' ')
    : text;
}

/** Tags that sit inside a line of text: digits on both sides of one are still one number. */
const INLINE_TAGS =
  'a|abbr|b|bdi|bdo|cite|code|data|del|dfn|em|font|i|ins|kbd|mark|q|s|samp|small|span|strong|sub|sup|time|u|var|wbr';

/**
 * What a visitor reads on a page: scripts, styles and comments gone, inline tags removed without a gap
 * (`<b>98765</b>43210` reads `9876543210`), every other tag a hard break (`|`, which is not a separator), so
 * the text of two blocks is never one run of digits: `<h5>2024-05-20</h5><p>2024-05-20</p>` is two dates,
 * not one number. Entities are decoded by the phone check.
 *
 * Cost of the hard breaks: a number split across two cells or items (`<li>98765</li><li>43210</li>`) is
 * not read as one number. A number in one cell, or split by inline markup, is.
 */
export function visibleText(html: string): string {
  return html
    .replace(/<(script|style|template|noscript)\b[\s\S]*?<\/\1\s*>/gi, ' | ')
    .replace(/<!--[\s\S]*?-->/g, '')
    .replace(new RegExp(`</?(?:${INLINE_TAGS})\\b[^>]*>`, 'gi'), '')
    .replace(/<[^>]*>/g, ' | ');
}

/** File types of the site's own static assets. */
const STATIC_EXTENSIONS =
  'js|mjs|css|map|ico|png|jpe?g|gif|svg|webp|avif|woff2?|ttf|otf|json|webmanifest|xml|txt';

/**
 * The output with the addresses of the site's own static files taken out (D-010 is about text and external
 * links, not about the names a bundler gives its chunks: `jkg5077259utx.js` is not a phone number).
 * Removed: everything under `/_next/`, `static/chunks|media|css/...` paths in the page data, the build ID,
 * and the value of a src, href or srcset attribute that points at a local file of a static type. Not
 * removed: text, and any address with a scheme or on another host (`tel:` stays visible to the scan).
 */
export function withoutAssetUrls(text: string): string {
  const local = new RegExp(
    `^(?:\\./|/(?!/))[^:\\s]*\\.(?:${STATIC_EXTENSIONS})(?:[?#][^\\s]*)?$`,
    'i',
  );
  return text
    .replace(/\/_next\/[^\s"'<>()\\,]*/g, ' | ')
    .replace(/(?<![\w/-])static\/[\w.-]+\/[^\s"'<>()\\,]*/g, ' | ')
    .replace(/\\?"(?:b|buildId)\\?"\s*:\s*\\?"[\w-]+\\?"/g, ' | ')
    .replace(
      /(\b(?:src|href|srcset|imagesrcset)\s*=\s*)("([^"]*)"|'([^']*)')/gi,
      (whole, head: string, quoted: string, double?: string, single?: string) => {
        const value = (double ?? single ?? '').trim();
        const parts = value.split(',').map((part) => part.trim().split(/\s+/)[0] ?? '');
        return parts.length > 0 && parts.every((part) => local.test(part)) ? `${head}""` : whole;
      },
    );
}

/** A link in the output whose address starts a call or a text message (the scheme follows a quote or `=`). */
const PHONE_LINK_IN_OUTPUT = /["'=(]\s*(?:tel|sms|callto|facetime|facetime-audio|whatsapp):/i;

const idPattern = (id: string): RegExp =>
  new RegExp(`(?<![a-z0-9-])${id.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}(?![a-z0-9-])`);

/** Home's first-visit weight, estimated from the files: gzip size of the page and the local files it references. */
export function homeWeight(outDir: string): WeightReport | undefined {
  const indexPath = join(outDir, 'index.html');
  if (!existsSync(indexPath)) return undefined;
  const html = readFileSync(indexPath, 'utf8');
  const wanted = new Set<string>(['index.html']);
  for (const match of html.matchAll(
    /<(?:script|link|img|source)\b[^>]*?\b(?:src|href)=["']([^"'#?]+)[^"']*["'][^>]*>/gi,
  )) {
    const tag = match[0];
    const url = match[1] ?? '';
    if (/<link\b/i.test(tag) && !/\brel=["'](?:stylesheet|preload|modulepreload)["']/i.test(tag))
      continue;
    if (/^[a-z][a-z0-9+.-]*:|^\/\//i.test(url)) continue; // another host
    const local = url.startsWith('/') ? url.slice(1) : url;
    if (existsSync(join(outDir, local)) && lstatSync(join(outDir, local)).isFile())
      wanted.add(local);
  }
  const files = [...wanted].sort().map((path) => ({
    path,
    bytes: gzipSync(readFileSync(join(outDir, path)), { level: 6 }).length,
  }));
  return { bytes: files.reduce((total, file) => total + file.bytes, 0), files };
}

function phoneFinding(match: PhoneMatch, file: string): Finding {
  return {
    code: 'SAFE-PHONE-LIKE',
    severity: 'error',
    message: `The output has text that ${describeMatch(match)} looks like a phone number, and it is not a reviewed exception.`,
    file,
  };
}

export function verifyOutput(input: VerifyInput): VerifyResult {
  const findings: Finding[] = [];
  const add = (finding: Finding) => findings.push(finding);

  if (!existsSync(input.outDir) || !lstatSync(input.outDir).isDirectory()) {
    add({
      code: 'PIPELINE-OUTPUT-MISSING',
      severity: 'error',
      message: 'There is no out/ folder to verify. Run publish first.',
    });
    return { findings, weight: undefined };
  }
  const { files, problems } = walk(input.outDir);
  for (const link of problems) {
    add({
      code: 'PIPELINE-OUTPUT-MISSING',
      severity: 'error',
      message: `out/${link} is a symbolic link, which is not allowed in the output.`,
      file: `out/${link}`,
    });
  }
  if (!files.includes('404.html')) {
    add({
      code: 'PIPELINE-OUTPUT-MISSING',
      severity: 'error',
      message: 'out/404.html is missing. Unknown addresses need a real 404 page (FR-GLB-09).',
      file: 'out/404.html',
    });
  }

  // MEDIA-OUTPUT-COPY
  for (const path of files) {
    if (MEDIA_EXTENSIONS.includes(extname(path).toLowerCase()) && !isAllowedAsset(path)) {
      add({
        code: 'MEDIA-OUTPUT-COPY',
        severity: 'error',
        message: `out/${path} is an image or video file. Photos stay at their own host and are never copied into the output (D-152). If this is one of the repository's own assets, add it to ALLOWED_STATIC_ASSETS.`,
        file: `out/${path}`,
      });
    }
  }

  const draftPatterns = input.leaks.draftIds.map((id) => ({ id, pattern: idPattern(id) }));
  for (const path of files) {
    const extension = extname(path).toLowerCase();
    if (!TEXT_EXTENSIONS.has(extension)) continue;
    const text = readFileSync(join(input.outDir, path), 'utf8');
    const file = `out/${path}`;

    // DRAFT-IN-OUTPUT
    for (const { id, pattern } of draftPatterns) {
      if (pattern.test(text)) {
        add({
          code: 'DRAFT-IN-OUTPUT',
          severity: 'error',
          message: `The ID of the draft entry "${id}" appears in the output.`,
          file,
        });
      }
    }
    for (const value of input.leaks.tempValues) {
      if (text.includes(value)) {
        add({
          code: 'DRAFT-IN-OUTPUT',
          severity: 'error',
          message: 'A value marked temp appears in the output.',
          file,
        });
      }
    }
    // Data inside a page is escaped (\"mode\":\"preview\"), so markers are looked for with the escapes removed.
    const plain = text.replaceAll('\\"', '"');
    if (MARKER_SCAN_EXTENSIONS.has(extension)) {
      for (const marker of PREVIEW_MARKERS) {
        if (plain.includes(marker)) {
          add({
            code: 'DRAFT-IN-OUTPUT',
            severity: 'error',
            message: `A preview marker (${marker}) appears in the public output. Preview output is never deployed.`,
            file,
          });
        }
      }
      if (/"state"\s*:\s*"draft"/.test(plain)) {
        add({
          code: 'DRAFT-IN-OUTPUT',
          severity: 'error',
          message: 'A draft entry ("state":"draft") appears in the output.',
          file,
        });
      }
    }

    // SAFE-PHONE-LIKE
    if (PHONE_SCAN_EXTENSIONS.has(extension)) {
      // The file as written: styles and comments taken out first (a `<!--` in a chunk's text must not be
      // read as the start of one), then Next's row boundaries broken, then the site's own asset addresses
      // taken out (which would change a text row's length if done earlier). The text a visitor reads is
      // never broken.
      const readings = [
        withoutAssetUrls(withFlightBreaks(forPhoneScan(text, extension), extension)),
      ];
      if (extension === '.html' || extension === '.htm') {
        readings.push(visibleText(withoutAssetUrls(text)));
      }
      const reported = new Set<string>();
      for (const reading of readings) {
        for (const match of findPhoneLike(reading, input.numberExceptions)) {
          const digits = match.text.replace(/\D/g, '');
          if (reported.has(digits)) continue;
          reported.add(digits);
          add(phoneFinding(match, file));
        }
      }
      if (PHONE_LINK_IN_OUTPUT.test(normalise(text))) {
        add({
          code: 'SAFE-PHONE-LIKE',
          severity: 'error',
          message:
            'The output has a link that starts a phone call or a text message. Phone links are never published, and no exception applies.',
          file,
        });
      }
    }

    // Release mode: no fixtures in the output.
    if (input.releaseMode && MARKER_SCAN_EXTENSIONS.has(extension)) {
      if (plain.includes(BANNER_MARKER)) {
        add({
          code: 'PIPELINE-RELEASE-MODE',
          severity: 'error',
          message: `Release mode: the SAMPLE DATA banner marker (${BANNER_MARKER}) is in the output.`,
          file,
        });
      }
      if (/"sampleData"\s*:\s*true/.test(plain)) {
        add({
          code: 'PIPELINE-RELEASE-MODE',
          severity: 'error',
          message: 'Release mode: the output says its data is sample data ("sampleData":true).',
          file,
        });
      }
      const ids = new Set(plain.match(/(?<![a-z0-9-])sample-[a-z0-9]+(?:-[a-z0-9]+)*/g) ?? []);
      for (const id of ids) {
        add({
          code: 'PIPELINE-RELEASE-MODE',
          severity: 'error',
          message: `Release mode: the fixture ID "${id}" is in the output.`,
          file,
        });
      }
    }
  }

  // Weight (a warning, never blocks).
  const weight = homeWeight(input.outDir);
  if (weight !== undefined && weight.bytes > WEIGHT_TARGET_BYTES) {
    add({
      code: 'PIPELINE-WEIGHT',
      severity: 'warning',
      message: `Home's first visit is about ${(weight.bytes / 1_000_000).toFixed(2)} MB compressed (the page and the files it loads), over the 1 MB target. This is advisory (D-067, D-082).`,
    });
  }
  return { findings, weight };
}
