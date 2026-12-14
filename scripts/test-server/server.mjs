// A small static server that behaves like Vercel for the exported site (out/), for the browser checks
// (T7: Playwright's webServer, the NFR-PERF-02 measurement and Lighthouse). Node only, no packages.
//
// It does not re-implement Vercel's rules by hand. It reads the same vercel.json the deployment uses,
// builds the same Build Output API v3 routes the deployment gets (scripts/ci/build-output.mjs, T4), and
// runs them the way Vercel does:
//   1. the routes before the filesystem step, in order: clean-address redirects (308), then the header
//      routes (they continue), so headers come from vercel.json and nowhere else;
//   2. the filesystem: a file at the exact path, or an .html file served at its clean address;
//   3. the error step: an unknown path is answered with 404.html and a real 404 status.
// There is no catch-all rewrite: a path that is not a file is a 404, never index.html.
//
// Like a CDN it compresses text responses (Brotli, else gzip, honouring Accept-Encoding), so transfer sizes
// are close to a deployment's. The exact encoder and level differ on Vercel; the real figure is read
// on staging (M1 Phase D).
//
// Usage: node scripts/test-server/server.mjs [--root out] [--port 4173] [--host 127.0.0.1] [--config vercel.json]

import { createHash } from 'node:crypto';
import { readFileSync, readdirSync, statSync } from 'node:fs';
import { createServer } from 'node:http';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { brotliCompressSync, constants as zlibConstants, gzipSync } from 'node:zlib';
import { makeConfig, readSettings } from '../ci/build-output.mjs';

const CONTENT_TYPES = {
  '.html': 'text/html; charset=utf-8',
  '.txt': 'text/plain; charset=utf-8',
  '.js': 'text/javascript; charset=utf-8',
  '.mjs': 'text/javascript; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.json': 'application/json; charset=utf-8',
  '.xml': 'application/xml; charset=utf-8',
  '.svg': 'image/svg+xml',
  '.map': 'application/json; charset=utf-8',
  '.webmanifest': 'application/manifest+json',
  '.ico': 'image/x-icon',
  '.png': 'image/png',
  '.jpg': 'image/jpeg',
  '.jpeg': 'image/jpeg',
  '.gif': 'image/gif',
  '.webp': 'image/webp',
  '.avif': 'image/avif',
  '.woff': 'font/woff',
  '.woff2': 'font/woff2',
  '.pdf': 'application/pdf',
};
const COMPRESSIBLE = /^(text\/|application\/(json|xml|manifest\+json)|image\/svg\+xml)/;

/** Every file under `dir`, as relative paths with "/" separators. Symbolic links are refused. */
function listFiles(dir, base = dir) {
  const found = [];
  for (const entry of readdirSync(dir, { withFileTypes: true })) {
    const full = path.join(dir, entry.name);
    if (entry.isSymbolicLink()) throw new Error(`${full} is a symbolic link, which is not served.`);
    if (entry.isDirectory()) found.push(...listFiles(full, base));
    else if (entry.isFile()) found.push(path.relative(base, full).split(path.sep).join('/'));
  }
  return found;
}

/** Replaces $1..$9 in a route value with the matching capture groups (an absent group is empty). */
function substitute(value, match) {
  return value.replace(/\$(\d)/g, (_, n) => match[Number(n)] ?? '');
}

/**
 * Builds the request handler's state for `root`: the routes, the filesystem and the compression cache.
 * Everything is read once at start, so the files must not change while the server runs.
 */
export function loadSite({ root, vercelJsonPath }) {
  const outDir = path.resolve(root);
  if (!statSync(outDir, { throwIfNoEntry: false })?.isDirectory()) {
    throw new Error(
      `${root} is not a folder. Build the site first (npm run publish), then start the test server.`,
    );
  }
  const files = listFiles(outDir);
  if (!files.includes('404.html'))
    throw new Error(`${root}/404.html is missing: a real 404 needs it.`);
  const settings = readSettings(JSON.parse(readFileSync(vercelJsonPath, 'utf8')));
  const config = makeConfig(
    settings,
    files.filter((file) => file.endsWith('.html')),
  );

  // Which file answers which path. An .html file with a clean address answers only there.
  const byPath = new Map();
  const overridden = new Set(Object.keys(config.overrides ?? {}));
  for (const file of files) {
    if (overridden.has(file)) byPath.set(`/${config.overrides[file].path}`, file);
    else byPath.set(`/${file}`, file);
  }
  // "/" is the file served at "index".
  if (byPath.has('/index')) byPath.set('/', byPath.get('/index'));

  const split = config.routes.findIndex((route) => 'handle' in route);
  const before = (split === -1 ? config.routes : config.routes.slice(0, split)).filter(
    (route) => !('handle' in route),
  );
  const errorRoutes = split === -1 ? [] : config.routes.slice(split + 1);
  return { outDir, files, config, byPath, before, errorRoutes, cache: new Map() };
}

function read(site, file) {
  const key = `raw:${file}`;
  let entry = site.cache.get(key);
  if (!entry) {
    const body = readFileSync(path.join(site.outDir, file));
    entry = { body, etag: `"${createHash('sha1').update(body).digest('hex').slice(0, 20)}"` };
    site.cache.set(key, entry);
  }
  return entry;
}

function encoded(site, file, body, encoding) {
  const key = `${encoding}:${file}`;
  let compressed = site.cache.get(key);
  if (!compressed) {
    compressed =
      encoding === 'br'
        ? brotliCompressSync(body, {
            params: {
              [zlibConstants.BROTLI_PARAM_QUALITY]: 9,
              [zlibConstants.BROTLI_PARAM_SIZE_HINT]: body.length,
            },
          })
        : gzipSync(body, { level: 9 });
    site.cache.set(key, compressed);
  }
  return compressed;
}

function chooseEncoding(acceptEncoding) {
  const accepted = String(acceptEncoding ?? '')
    .split(',')
    .map((part) => part.trim().split(';')[0]?.toLowerCase());
  if (accepted.includes('br')) return 'br';
  if (accepted.includes('gzip')) return 'gzip';
  return undefined;
}

/** The decoded path of a request target, or undefined when it is not a path we would ever serve. */
function pathnameOf(target) {
  const [rawPath] = target.split('?', 1);
  if (!rawPath.startsWith('/')) return undefined;
  let decoded;
  try {
    decoded = decodeURIComponent(rawPath);
  } catch {
    return undefined;
  }
  if (decoded.includes('\0') || decoded.includes('\\')) return undefined;
  if (decoded.split('/').some((segment) => segment === '..' || segment === '.')) return undefined;
  return decoded;
}

/** Answers one request. Returns { status, headers, body } where body is a Buffer (empty for a redirect). */
export function respond(site, request) {
  const method = request.method ?? 'GET';
  const target = request.url ?? '/';
  if (method !== 'GET' && method !== 'HEAD') {
    return { status: 405, headers: { Allow: 'GET, HEAD' }, body: Buffer.alloc(0), method };
  }
  const query = target.includes('?') ? target.slice(target.indexOf('?')) : '';
  const pathname = pathnameOf(target);
  const headers = {};
  let file;
  let status = 200;

  if (pathname === undefined) {
    file = '404.html';
    status = 404;
  } else {
    // Step 1: the routes before the filesystem.
    for (const route of site.before) {
      const match = new RegExp(route.src).exec(pathname);
      if (!match) continue;
      for (const [key, value] of Object.entries(route.headers ?? {})) {
        headers[key] = substitute(value, match);
      }
      if (route.continue) continue;
      if (route.status !== undefined && headers.Location !== undefined) {
        // A redirect ends here. The route's own headers are the redirect's.
        return {
          status: route.status,
          headers: { Location: `${headers.Location}${query}`, 'Content-Length': '0' },
          body: Buffer.alloc(0),
          method,
        };
      }
    }
    // Step 2: the filesystem.
    file = site.byPath.get(pathname);
    // Step 3: the error step.
    if (file === undefined) {
      for (const route of site.errorRoutes) {
        if (route.status === 404 && new RegExp(route.src).test(pathname)) {
          file = site.byPath.get(route.dest);
          status = 404;
          break;
        }
      }
    }
    if (file === undefined) {
      return {
        status: 404,
        headers: { 'Content-Type': 'text/plain' },
        body: Buffer.from('Not found'),
        method,
      };
    }
  }

  const { body: raw, etag } = read(site, file);
  const contentType = CONTENT_TYPES[path.extname(file).toLowerCase()] ?? 'application/octet-stream';
  const out = {
    // What a static host sends by default; vercel.json's headers replace it where they set the same header.
    'Cache-Control': 'public, max-age=0, must-revalidate',
    ETag: etag,
    'Content-Type': contentType,
    ...headers,
  };
  if (status === 200 && request.headers['if-none-match'] === etag) {
    return {
      status: 304,
      headers: { ETag: etag, 'Cache-Control': out['Cache-Control'] },
      body: Buffer.alloc(0),
      method,
    };
  }
  let body = raw;
  if (COMPRESSIBLE.test(contentType) && raw.length >= 256) {
    out.Vary = 'Accept-Encoding';
    const encoding = chooseEncoding(request.headers['accept-encoding']);
    if (encoding) {
      body = encoded(site, file, raw, encoding);
      out['Content-Encoding'] = encoding;
    }
  }
  out['Content-Length'] = String(body.length);
  return { status, headers: out, body, method };
}

/** Starts the server. `port: 0` picks a free port. Resolves with { url, port, close }. */
export async function startServer({
  root = 'out',
  port = 4173,
  host = '127.0.0.1',
  vercelJsonPath = 'vercel.json',
} = {}) {
  const site = loadSite({ root, vercelJsonPath });
  const server = createServer((request, response) => {
    let result;
    try {
      result = respond(site, request);
    } catch (error) {
      result = {
        status: 500,
        headers: { 'Content-Type': 'text/plain' },
        body: Buffer.from(error instanceof Error ? error.message : 'error'),
        method: request.method,
      };
    }
    response.writeHead(result.status, result.headers);
    response.end(result.method === 'HEAD' ? undefined : result.body);
  });
  await new Promise((resolve, reject) => {
    server.once('error', reject);
    server.listen(port, host, resolve);
  });
  const address = server.address();
  const actualPort = typeof address === 'object' && address !== null ? address.port : port;
  return {
    url: `http://${host}:${actualPort}`,
    port: actualPort,
    close: () =>
      new Promise((resolve) => {
        server.closeAllConnections();
        server.close(() => resolve());
      }),
  };
}

function parseArgs(argv) {
  const options = {};
  for (let i = 0; i < argv.length; i += 2) {
    const name = argv[i];
    const value = argv[i + 1];
    if (!['--root', '--port', '--host', '--config'].includes(name) || value === undefined) {
      throw new Error(
        `Unknown or incomplete option "${name}". Options: --root --port --host --config.`,
      );
    }
    if (name === '--root') options.root = value;
    if (name === '--port') options.port = Number(value);
    if (name === '--host') options.host = value;
    if (name === '--config') options.vercelJsonPath = value;
  }
  if (options.port !== undefined && !(Number.isInteger(options.port) && options.port >= 0)) {
    throw new Error('--port must be a whole number.');
  }
  return options;
}

if (process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  try {
    const { url } = await startServer(parseArgs(process.argv.slice(2)));
    console.log(`test server: ${url} (serving the exported site the way Vercel does)`);
    const stop = () => process.exit(0);
    process.on('SIGINT', stop);
    process.on('SIGTERM', stop);
  } catch (error) {
    console.error(`test server: ${error instanceof Error ? error.message : String(error)}`);
    process.exit(1);
  }
}
