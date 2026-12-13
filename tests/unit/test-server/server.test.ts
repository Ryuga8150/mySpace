import { mkdirSync, mkdtempSync, rmSync, symlinkSync, writeFileSync } from 'node:fs';
import { request } from 'node:http';
import { tmpdir } from 'node:os';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { brotliDecompressSync, gunzipSync } from 'node:zlib';
import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import { startServer } from '../../../scripts/test-server/server.mjs';

/**
 * The static test server must behave like Vercel for the exported site (T7, criterion 3): clean addresses,
 * no trailing slash, the headers from vercel.json, and a real 404 with no catch-all rewrite.
 */

const repoRoot = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../../..');
const vercelJsonPath = path.join(repoRoot, 'vercel.json');
const BIG = `<p>${'a long line of text that compresses well '.repeat(60)}</p>`;

const OUT: Record<string, string> = {
  'index.html': `<h1>home</h1>${BIG}`,
  'about.html': `<h1>about</h1>${BIG}`,
  'projects/alpha.html': '<h1>alpha</h1>',
  'about/__next.about.txt': 'segment payload',
  '404.html': `<h1>not found</h1>${BIG}`,
  'about.txt': `rsc ${BIG}`,
  'sitemap.xml': `<urlset>${BIG}</urlset>`,
  '_next/static/chunks/app.js': `console.log(1);${' '.repeat(400)}`,
  '_next/static/media/pixel.png': 'not really a png',
};

let root: string;
let url: string;
let close: () => Promise<void>;

beforeAll(async () => {
  root = mkdtempSync(path.join(tmpdir(), 'myspace-test-server-'));
  for (const [name, text] of Object.entries(OUT)) {
    const target = path.join(root, 'out', name);
    mkdirSync(path.dirname(target), { recursive: true });
    writeFileSync(target, text);
  }
  ({ url, close } = await startServer({
    root: path.join(root, 'out'),
    port: 0,
    vercelJsonPath,
  }));
});

afterAll(async () => {
  await close();
  rmSync(root, { recursive: true, force: true });
});

const get = (target: string, headers: Record<string, string> = {}, method = 'GET') =>
  fetch(`${url}${target}`, {
    redirect: 'manual',
    method,
    headers: { 'accept-encoding': 'identity', ...headers },
  });

/** A raw request, so the path is sent exactly as written (fetch would tidy "/../"). */
function raw(target: string): Promise<{ status: number; body: string }> {
  return new Promise((resolve, reject) => {
    const req = request(`${url}`, { path: target, method: 'GET' }, (res) => {
      const chunks: Buffer[] = [];
      res.on('data', (chunk: Buffer) => chunks.push(chunk));
      res.on('end', () =>
        resolve({ status: res.statusCode ?? 0, body: Buffer.concat(chunks).toString('utf8') }),
      );
    });
    req.on('error', reject);
    req.end();
  });
}

/** A request that keeps the body as the server sent it (fetch would decompress it). */
function wire(
  target: string,
  headers: Record<string, string>,
): Promise<{
  status: number;
  headers: Record<string, string | string[] | undefined>;
  body: Buffer;
}> {
  return new Promise((resolve, reject) => {
    const req = request(`${url}`, { path: target, method: 'GET', headers }, (res) => {
      const chunks: Buffer[] = [];
      res.on('data', (chunk: Buffer) => chunks.push(chunk));
      res.on('end', () =>
        resolve({ status: res.statusCode ?? 0, headers: res.headers, body: Buffer.concat(chunks) }),
      );
    });
    req.on('error', reject);
    req.end();
  });
}

describe('clean addresses', () => {
  it.each([
    ['/', '<h1>home</h1>'],
    ['/about', '<h1>about</h1>'],
    ['/projects/alpha', '<h1>alpha</h1>'],
  ])('serves %s with 200 and the page', async (target, expected) => {
    const response = await get(target);
    expect(response.status).toBe(200);
    expect(response.headers.get('content-type')).toBe('text/html; charset=utf-8');
    expect(await response.text()).toContain(expected);
  });

  it('serves non-page files at their exact path', async () => {
    expect((await get('/about.txt')).status).toBe(200);
    expect((await get('/about/__next.about.txt')).status).toBe(200);
    expect((await get('/sitemap.xml')).headers.get('content-type')).toContain('application/xml');
  });

  it.each([
    ['/about.html', '/about'],
    ['/index.html', '/'],
    ['/projects/alpha.html', '/projects/alpha'],
    ['/about/', '/about'],
    ['/projects/alpha/', '/projects/alpha'],
  ])('redirects %s to %s with a 308', async (from, to) => {
    const response = await get(from);
    expect(response.status).toBe(308);
    expect(response.headers.get('location')).toBe(to);
  });

  it('keeps the query string when it redirects', async () => {
    const response = await get('/about.html?x=1');
    expect(response.headers.get('location')).toBe('/about?x=1');
  });

  it('ignores the query string when it serves', async () => {
    expect((await get('/about?x=1')).status).toBe(200);
  });
});

describe('a real 404, and no catch-all rewrite', () => {
  it.each([
    '/nope',
    '/about/nope',
    '/projects/unlisted',
    '/projects',
    '/deep/unknown/path',
    '/_next/static/nope.js',
  ])('%s returns HTTP 404 with the 404 page', async (target) => {
    const response = await get(target);
    expect(response.status).toBe(404);
    expect(response.headers.get('content-type')).toBe('text/html; charset=utf-8');
    const text = await response.text();
    expect(text).toContain('<h1>not found</h1>');
    expect(text).not.toContain('<h1>home</h1>');
  });

  it('never reaches outside the folder', async () => {
    for (const target of [
      '/../vercel.json',
      '/%2e%2e/vercel.json',
      '/..%2fvercel.json',
      '/a/%00',
    ]) {
      const reply = await raw(target);
      expect(reply.status).toBe(404);
      expect(reply.body).not.toContain('"cleanUrls"');
    }
  });

  it('answers methods other than GET and HEAD with 405', async () => {
    expect((await get('/about', {}, 'POST')).status).toBe(405);
  });

  it('answers HEAD like GET, without the body', async () => {
    const response = await get('/about', {}, 'HEAD');
    expect(response.status).toBe(200);
    expect(await response.text()).toBe('');
    expect((await get('/nope', {}, 'HEAD')).status).toBe(404);
  });
});

describe('headers', () => {
  it('sends the vercel.json header set on pages, assets and the 404', async () => {
    for (const target of ['/', '/about', '/nope', '/sitemap.xml', '/_next/static/chunks/app.js']) {
      const { headers } = await get(target);
      expect(headers.get('x-content-type-options')).toBe('nosniff');
      expect(headers.get('referrer-policy')).toBe('strict-origin-when-cross-origin');
      expect(headers.get('x-frame-options')).toBe('DENY');
    }
  });

  it('caches hashed assets for a year and revalidates everything else', async () => {
    expect((await get('/_next/static/chunks/app.js')).headers.get('cache-control')).toBe(
      'public, max-age=31536000, immutable',
    );
    expect((await get('/about')).headers.get('cache-control')).toBe(
      'public, max-age=0, must-revalidate',
    );
  });

  it('does not put the security headers on a redirect', async () => {
    expect((await get('/about.html')).headers.get('x-frame-options')).toBeNull();
  });

  it('answers a matching ETag with 304', async () => {
    const first = await get('/about');
    const etag = first.headers.get('etag');
    expect(etag).toBeTruthy();
    const second = await get('/about', { 'if-none-match': etag ?? '' });
    expect(second.status).toBe(304);
  });
});

describe('compression', () => {
  it('sends Brotli when accepted', async () => {
    const reply = await wire('/about', { 'accept-encoding': 'gzip, deflate, br' });
    expect(reply.headers['content-encoding']).toBe('br');
    expect(reply.headers['vary']).toBe('Accept-Encoding');
    expect(brotliDecompressSync(reply.body).toString()).toContain('<h1>about</h1>');
    expect(Number(reply.headers['content-length'])).toBe(reply.body.length);
    expect(reply.body.length).toBeLessThan(`<h1>about</h1>${BIG}`.length / 3);
  });

  it('sends gzip when Brotli is not accepted, and plain text when neither is', async () => {
    const gz = await wire('/about', { 'accept-encoding': 'gzip' });
    expect(gz.headers['content-encoding']).toBe('gzip');
    expect(gunzipSync(gz.body).toString()).toContain('<h1>about</h1>');
    const plain = await wire('/about', { 'accept-encoding': 'identity' });
    expect(plain.headers['content-encoding']).toBeUndefined();
    expect(plain.body.toString()).toContain('<h1>about</h1>');
  });

  it('does not compress images', async () => {
    const reply = await wire('/_next/static/media/pixel.png', { 'accept-encoding': 'br, gzip' });
    expect(reply.headers['content-encoding']).toBeUndefined();
  });
});

describe('start-up checks', () => {
  it('refuses a folder that does not exist', async () => {
    await expect(
      startServer({ root: path.join(root, 'missing'), port: 0, vercelJsonPath }),
    ).rejects.toThrow(/not a folder/);
  });

  it('refuses a site with no 404.html', async () => {
    const dir = path.join(root, 'no-404');
    mkdirSync(dir, { recursive: true });
    writeFileSync(path.join(dir, 'index.html'), '<h1>x</h1>');
    await expect(startServer({ root: dir, port: 0, vercelJsonPath })).rejects.toThrow(/404\.html/);
  });

  it('refuses a symbolic link in the site', async () => {
    const dir = path.join(root, 'with-link');
    mkdirSync(dir, { recursive: true });
    writeFileSync(path.join(dir, '404.html'), '<h1>x</h1>');
    symlinkSync(path.join(repoRoot, 'vercel.json'), path.join(dir, 'leak.json'));
    await expect(startServer({ root: dir, port: 0, vercelJsonPath })).rejects.toThrow(
      /symbolic link/,
    );
  });

  it('refuses a vercel.json with a rewrite', async () => {
    const bad = path.join(root, 'rewrite.json');
    writeFileSync(
      bad,
      JSON.stringify({ cleanUrls: true, rewrites: [{ source: '/(.*)', destination: '/' }] }),
    );
    await expect(
      startServer({ root: path.join(root, 'out'), port: 0, vercelJsonPath: bad }),
    ).rejects.toThrow(/rewrites/);
  });
});
