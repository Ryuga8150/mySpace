// Turns the static export (out/) into Vercel's Build Output API v3 folder (.vercel/output),
// reading vercel.json as the single source of the clean-address, header and 404 settings.
//
// It needs no Vercel CLI and no token (D-150, C10), so the `build` job can run it with no
// credentials. The routes it writes match what `vercel build` produces for the same
// vercel.json (checked with Vercel CLI 69.1.0 on a static project, 2026-12-13).
//
// Usage: node scripts/ci/build-output.mjs [--require-out]
//   --require-out  a missing out/ is an error (develop). Without it a missing out/ means
//                  "nothing to wrap": exit 0 and write nothing (main while pre-content).
// When GITHUB_OUTPUT is set, writes `built=true|false` to it.

import { appendFileSync } from 'node:fs';
import { copyFile, lstat, mkdir, readdir, readFile, rm, writeFile } from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

// vercel.json keys this script understands. Anything else would be silently dropped from
// the prebuilt output, so it is an error instead. rewrites, redirects and routes are
// refused on purpose: no catch-all, no redirects of our own (D-143, D-136).
const SUPPORTED_KEYS = new Set(['$schema', 'git', 'cleanUrls', 'trailingSlash', 'headers']);
const REFUSED_KEYS = new Set(['rewrites', 'redirects', 'routes']);

const SEGMENT_LITERAL = /^[A-Za-z0-9._~-]+$/;

/**
 * Turns a vercel.json header `source` into the regular expression Vercel writes into
 * config.json. Supports the forms this project needs and fails on anything else.
 *   /(.*)            everything             /about          one literal path
 *   /dir/(.*)        everything under dir   /docs/:slug     one segment
 *   /:path*          everything, as :path*
 */
export function sourceToRegex(source) {
  if (typeof source !== 'string' || !source.startsWith('/')) {
    throw new Error(`Header source must be a string starting with "/": ${JSON.stringify(source)}`);
  }
  if (source === '/') return '^/$';
  const parts = source.slice(1).split('/');
  const pieces = parts.map((part) => {
    if (part === '(.*)') return '(?:/(.*))';
    if (/^:[A-Za-z_][A-Za-z0-9_]*\*$/.test(part)) return '(?:/((?:[^/]+?)(?:/(?:[^/]+?))*))?';
    if (/^:[A-Za-z_][A-Za-z0-9_]*$/.test(part)) return '(?:/([^/]+?))';
    if (SEGMENT_LITERAL.test(part)) return `/${part.replaceAll('.', '\\.')}`;
    throw new Error(`Unsupported header source segment "${part}" in "${source}"`);
  });
  return `^${pieces.join('')}$`;
}

/** Checks vercel.json and returns the settings this script uses. */
export function readSettings(vercelJson) {
  if (vercelJson === null || typeof vercelJson !== 'object' || Array.isArray(vercelJson)) {
    throw new Error('vercel.json must contain a JSON object.');
  }
  for (const key of Object.keys(vercelJson)) {
    if (REFUSED_KEYS.has(key)) {
      throw new Error(`vercel.json must not define "${key}" (no rewrites, redirects or routes).`);
    }
    if (!SUPPORTED_KEYS.has(key)) {
      throw new Error(
        `vercel.json key "${key}" is not supported by build-output.mjs; it would be dropped.`,
      );
    }
  }
  const { cleanUrls = false, trailingSlash, headers = [] } = vercelJson;
  if (typeof cleanUrls !== 'boolean') throw new Error('vercel.json "cleanUrls" must be a boolean.');
  if (trailingSlash !== undefined && trailingSlash !== false) {
    throw new Error(
      'vercel.json "trailingSlash" must be false or absent (Next exports without it).',
    );
  }
  if (!Array.isArray(headers)) throw new Error('vercel.json "headers" must be an array.');

  const headerRoutes = headers.map((entry, index) => {
    if (!entry || typeof entry.source !== 'string' || !Array.isArray(entry.headers)) {
      throw new Error(`vercel.json headers[${index}] needs a "source" and a "headers" array.`);
    }
    if (entry.has !== undefined || entry.missing !== undefined) {
      throw new Error(`vercel.json headers[${index}]: "has" and "missing" are not supported.`);
    }
    if (entry.headers.length === 0) {
      throw new Error(`vercel.json headers[${index}] has no headers.`);
    }
    const map = {};
    const seen = new Set();
    for (const header of entry.headers) {
      if (typeof header?.key !== 'string' || typeof header?.value !== 'string' || !header.key) {
        throw new Error(
          `vercel.json headers[${index}] has a header without a string key and value.`,
        );
      }
      const lower = header.key.toLowerCase();
      if (seen.has(lower)) {
        throw new Error(`vercel.json headers[${index}] repeats the header "${header.key}".`);
      }
      seen.add(lower);
      map[header.key] = header.value;
    }
    return { src: sourceToRegex(entry.source), headers: map, continue: true };
  });

  return { cleanUrls, trailingSlash, headerRoutes };
}

/** Builds config.json (Build Output API v3) from the settings and the list of .html files. */
export function makeConfig(settings, htmlFiles) {
  const routes = [];
  if (settings.cleanUrls) {
    // Visiting a path with its extension redirects to the clean address (what vercel.json's
    // cleanUrls does). These are the only redirects, and there is no redirect to a page.
    routes.push(
      { src: '^/(?:(.+)/)?index(?:\\.html)?/?$', headers: { Location: '/$1' }, status: 308 },
      { src: '^/(.*)\\.html/?$', headers: { Location: '/$1' }, status: 308 },
    );
  }
  if (settings.trailingSlash === false) {
    routes.push({ src: '^/(.*)/$', headers: { Location: '/$1' }, status: 308 });
  }
  routes.push(...settings.headerRoutes);
  // The filesystem is checked implicitly after the routes above. Unknown paths fall through
  // to the error phase, which serves 404.html with status 404. This is not a rewrite: a
  // path that exists is never routed here.
  routes.push({ handle: 'error' }, { status: 404, src: '^/.*$', dest: '/404' });

  const config = { version: 3, routes };
  if (settings.cleanUrls) {
    // Serve about.html at /about.
    const overrides = {};
    for (const file of [...htmlFiles].sort()) {
      overrides[file] = { path: file.slice(0, -'.html'.length) };
    }
    config.overrides = overrides;
  }
  return config;
}

async function exists(target) {
  try {
    await lstat(target);
    return true;
  } catch (error) {
    if (error?.code === 'ENOENT') return false;
    throw error;
  }
}

/** Lists every file under `dir` (relative, with "/" separators). Symlinks are refused. */
async function listFiles(dir, base = dir) {
  const found = [];
  for (const entry of await readdir(dir, { withFileTypes: true })) {
    const full = path.join(dir, entry.name);
    if (entry.isSymbolicLink()) {
      throw new Error(`out/ contains a symbolic link, which is not allowed: ${full}`);
    }
    if (entry.isDirectory()) {
      found.push(...(await listFiles(full, base)));
    } else if (entry.isFile()) {
      found.push(path.relative(base, full).split(path.sep).join('/'));
    }
  }
  return found;
}

/**
 * Wraps `<root>/out` into `<root>/.vercel/output`. Returns { built: false } when out/ is
 * missing and `requireOut` is false.
 */
export async function buildOutput({ root, requireOut = false }) {
  const outDir = path.join(root, 'out');
  const outputDir = path.join(root, '.vercel', 'output');

  if (!(await exists(outDir))) {
    if (requireOut) throw new Error('out/ is missing, and this run requires it.');
    return { built: false };
  }

  const settings = readSettings(JSON.parse(await readFile(path.join(root, 'vercel.json'), 'utf8')));
  const files = await listFiles(outDir);
  if (!files.includes('404.html')) {
    throw new Error('out/404.html is missing: a real 404 needs the exported 404 page.');
  }

  const config = makeConfig(
    settings,
    files.filter((file) => file.endsWith('.html')),
  );

  await rm(outputDir, { recursive: true, force: true });
  const staticDir = path.join(outputDir, 'static');
  for (const file of files) {
    const target = path.join(staticDir, file);
    await mkdir(path.dirname(target), { recursive: true });
    await copyFile(path.join(outDir, file), target);
  }
  await writeFile(path.join(outputDir, 'config.json'), `${JSON.stringify(config, null, 2)}\n`);
  return { built: true, files: files.length, config };
}

async function main() {
  const args = process.argv.slice(2);
  const requireOut = args.includes('--require-out');
  const unknown = args.filter((arg) => arg !== '--require-out');
  if (unknown.length > 0) {
    console.error(`Unknown argument(s): ${unknown.join(' ')}`);
    process.exit(1);
  }
  try {
    const result = await buildOutput({ root: process.cwd(), requireOut });
    if (process.env.GITHUB_OUTPUT) {
      appendFileSync(process.env.GITHUB_OUTPUT, `built=${result.built}\n`);
    }
    console.log(
      result.built
        ? `Wrote .vercel/output with ${result.files} static files.`
        : 'No out/ folder: nothing to wrap, nothing will be uploaded.',
    );
  } catch (error) {
    console.error(`build-output: ${error instanceof Error ? error.message : String(error)}`);
    process.exit(1);
  }
}

if (process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  await main();
}
