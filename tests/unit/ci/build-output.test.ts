import { spawnSync } from 'node:child_process';
import { existsSync, readFileSync } from 'node:fs';
import { mkdir, mkdtemp, readFile, rm, symlink, writeFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import {
  buildOutput,
  makeConfig,
  readSettings,
  sourceToRegex,
  type Config,
  type Route,
} from '../../../scripts/ci/build-output.mjs';

const repoRoot = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../../..');
const scriptPath = path.join(repoRoot, 'scripts/ci/build-output.mjs');
const realVercelJson = readFileSync(path.join(repoRoot, 'vercel.json'), 'utf8');

// A small synthetic static export: the shapes Next writes with trailingSlash off.
const OUT_FILES: Record<string, string> = {
  'index.html': '<h1>home</h1>',
  'about.html': '<h1>about</h1>',
  'projects/alpha.html': '<h1>alpha</h1>',
  '404.html': '<h1>not found</h1>',
  'about.txt': 'rsc payload',
  'robots.txt': 'User-agent: *',
  '_next/static/chunks/app.js': 'console.log(1)',
};

let root: string;

async function makeRoot(files: Record<string, string> = OUT_FILES, vercelJson = realVercelJson) {
  await writeFile(path.join(root, 'vercel.json'), vercelJson);
  for (const [name, content] of Object.entries(files)) {
    const target = path.join(root, 'out', name);
    await mkdir(path.dirname(target), { recursive: true });
    await writeFile(target, content);
  }
}

async function readConfig(): Promise<Config> {
  return JSON.parse(
    await readFile(path.join(root, '.vercel/output/config.json'), 'utf8'),
  ) as Config;
}

beforeEach(async () => {
  root = await mkdtemp(path.join(tmpdir(), 'build-output-'));
});
afterEach(async () => {
  await rm(root, { recursive: true, force: true });
});

// A tiny model of how Vercel applies a v3 config: routes in order (redirects, then headers
// that continue), then the files (exact, an override path, or a folder index), and finally
// the error phase for anything that is still unmatched.
function request(config: Config, staticFiles: readonly string[], requestPath: string) {
  const headers: Record<string, string> = {};
  const errorAt = config.routes.findIndex((route) => 'handle' in route && route.handle === 'error');
  const before = config.routes.slice(0, errorAt);
  const after = config.routes.slice(errorAt + 1);

  const find = (target: string): string | undefined => {
    const key = target === '/' ? '' : target.slice(1);
    if (key !== '' && staticFiles.includes(key)) return key;
    const overridden = Object.entries(config.overrides ?? {}).find(([, o]) => o.path === key);
    if (overridden) return overridden[0];
    return staticFiles.find((file) => file === `${key ? `${key}/` : ''}index.html`);
  };

  for (const route of before) {
    if (!('src' in route)) continue;
    const match = new RegExp(route.src).exec(requestPath);
    if (!match) continue;
    if ('status' in route && route.status && 'headers' in route) {
      const location = route.headers.Location?.replace(
        /\$(\d)/g,
        (_, n: string) => match[Number(n)] ?? '',
      );
      return { status: route.status, location, headers };
    }
    if ('dest' in route) throw new Error('a route before the error phase rewrites a path');
    if ('headers' in route) Object.assign(headers, route.headers);
  }
  const file = find(requestPath);
  if (file) return { status: 200, file, headers };
  for (const route of after) {
    if ('src' in route && 'dest' in route && new RegExp(route.src).test(requestPath)) {
      return { status: route.status, file: find(route.dest), headers };
    }
  }
  return { status: 404, file: undefined, headers };
}

describe('sourceToRegex', () => {
  it.each([
    ['/(.*)', '^(?:/(.*))$'],
    ['/_next/static/(.*)', '^/_next/static(?:/(.*))$'],
    ['/about', '^/about$'],
    ['/', '^/$'],
    ['/docs/:slug', '^/docs(?:/([^/]+?))$'],
    ['/:path*', '^(?:/((?:[^/]+?)(?:/(?:[^/]+?))*))?$'],
  ])('translates %s the way Vercel does', (source, expected) => {
    expect(sourceToRegex(source)).toBe(expected);
  });

  it.each(['about', '/a b', '/(a|b)', '/:x+', '/a/(.*)/b?'])('refuses %s', (source) => {
    expect(() => sourceToRegex(source)).toThrow();
  });
});

describe('readSettings', () => {
  it('reads the real vercel.json', () => {
    const settings = readSettings(JSON.parse(realVercelJson));
    expect(settings.cleanUrls).toBe(true);
    expect(settings.trailingSlash).toBe(false);
    expect(settings.headerRoutes.length).toBeGreaterThan(0);
  });

  it.each([
    ['rewrites', { rewrites: [] }],
    ['redirects', { redirects: [{ source: '/a', destination: '/b' }] }],
    ['routes', { routes: [] }],
    ['an unsupported key', { functions: {} }],
    ['trailingSlash true', { trailingSlash: true }],
    [
      'a header with has',
      { headers: [{ source: '/a', has: [], headers: [{ key: 'A', value: 'b' }] }] },
    ],
    ['an empty header list', { headers: [{ source: '/a', headers: [] }] }],
    [
      'a repeated header',
      {
        headers: [
          {
            source: '/a',
            headers: [
              { key: 'A', value: '1' },
              { key: 'a', value: '2' },
            ],
          },
        ],
      },
    ],
  ])('refuses %s', (_name, value) => {
    expect(() => readSettings(value)).toThrow();
  });
});

describe('buildOutput', () => {
  it('writes a valid Build Output API v3 config', async () => {
    await makeConfigFixture();
    const config = await readConfig();
    expect(config.version).toBe(3);
    expect(Array.isArray(config.routes)).toBe(true);
    for (const route of config.routes) {
      expect('handle' in route || 'src' in route).toBe(true);
    }
    expect(Object.keys(config).sort()).toEqual(['overrides', 'routes', 'version']);
  });

  it('copies out/ into static/ unchanged', async () => {
    await makeConfigFixture();
    for (const [name, content] of Object.entries(OUT_FILES)) {
      expect(await readFile(path.join(root, '.vercel/output/static', name), 'utf8')).toBe(content);
    }
  });

  it('has every header from vercel.json', async () => {
    await makeConfigFixture();
    const config = await readConfig();
    const headerRoutes = config.routes.filter(
      (route): route is Extract<Route, { continue?: boolean }> =>
        'continue' in route && route.continue === true,
    );
    const all = Object.assign(
      {},
      ...headerRoutes.map((route) => 'headers' in route && route.headers),
    );
    expect(all).toMatchObject({
      'X-Content-Type-Options': 'nosniff',
      'Referrer-Policy': 'strict-origin-when-cross-origin',
      'X-Frame-Options': 'DENY',
      'Cache-Control': 'public, max-age=31536000, immutable',
    });
  });

  it('has no rewrites, no catch-all and no route that sends a live path anywhere', async () => {
    await makeConfigFixture();
    const config = await readConfig();
    const errorAt = config.routes.findIndex(
      (route) => 'handle' in route && route.handle === 'error',
    );
    expect(errorAt).toBeGreaterThan(-1);
    expect(config.routes.some((route) => 'handle' in route && route.handle !== 'error')).toBe(
      false,
    );
    for (const route of config.routes.slice(0, errorAt)) {
      expect('dest' in route).toBe(false);
    }
    expect(config).not.toHaveProperty('rewrites');
    expect(config).not.toHaveProperty('redirects');
  });

  it('answers unknown paths with status 404 and the 404 page', async () => {
    await makeConfigFixture();
    const config = await readConfig();
    const files = Object.keys(OUT_FILES);
    for (const unknown of [
      '/nope',
      '/projects/missing',
      '/projects/alpha/extra',
      '/api/x',
      '/abou',
    ]) {
      expect(request(config, files, unknown), unknown).toMatchObject({
        status: 404,
        file: '404.html',
      });
    }
    const errorRoutes = config.routes.slice(
      config.routes.findIndex((route) => 'handle' in route && route.handle === 'error') + 1,
    );
    expect(errorRoutes).toEqual([{ status: 404, src: '^/.*$', dest: '/404' }]);
  });

  it('serves clean addresses and redirects the .html forms', async () => {
    await makeConfigFixture();
    const config = await readConfig();
    const files = Object.keys(OUT_FILES);
    expect(request(config, files, '/')).toMatchObject({ status: 200, file: 'index.html' });
    expect(request(config, files, '/about')).toMatchObject({ status: 200, file: 'about.html' });
    expect(request(config, files, '/projects/alpha')).toMatchObject({
      status: 200,
      file: 'projects/alpha.html',
    });
    expect(request(config, files, '/about.txt')).toMatchObject({ status: 200, file: 'about.txt' });
    expect(request(config, files, '/about.html')).toMatchObject({
      status: 308,
      location: '/about',
    });
    expect(request(config, files, '/index.html')).toMatchObject({ status: 308, location: '/' });
    expect(request(config, files, '/about/')).toMatchObject({ status: 308, location: '/about' });
    expect(config.overrides).toMatchObject({
      'about.html': { path: 'about' },
      'projects/alpha.html': { path: 'projects/alpha' },
      '404.html': { path: '404' },
    });
  });

  it('applies the static-asset cache header only under /_next/static', async () => {
    await makeConfigFixture();
    const config = await readConfig();
    const files = Object.keys(OUT_FILES);
    const asset = request(config, files, '/_next/static/chunks/app.js');
    expect(asset.headers['Cache-Control']).toBe('public, max-age=31536000, immutable');
    expect(asset.headers['X-Content-Type-Options']).toBe('nosniff');
    const page = request(config, files, '/about');
    expect(page.headers['Cache-Control']).toBeUndefined();
    expect(page.headers['X-Frame-Options']).toBe('DENY');
  });

  it('leaves out overrides when cleanUrls is off', () => {
    const config = makeConfig(readSettings({ cleanUrls: false }), ['a.html']);
    expect(config.overrides).toBeUndefined();
    expect(config.routes).toEqual([
      { handle: 'error' },
      { status: 404, src: '^/.*$', dest: '/404' },
    ]);
  });

  it('removes a stale .vercel/output before writing', async () => {
    await makeRoot();
    await mkdir(path.join(root, '.vercel/output/static'), { recursive: true });
    await writeFile(path.join(root, '.vercel/output/static/stale.html'), 'old');
    await buildOutput({ root });
    expect(existsSync(path.join(root, '.vercel/output/static/stale.html'))).toBe(false);
  });

  it('does nothing when out/ is missing and not required', async () => {
    await writeFile(path.join(root, 'vercel.json'), realVercelJson);
    expect(await buildOutput({ root })).toEqual({ built: false });
    expect(existsSync(path.join(root, '.vercel'))).toBe(false);
  });

  it('fails when out/ is missing and required', async () => {
    await writeFile(path.join(root, 'vercel.json'), realVercelJson);
    await expect(buildOutput({ root, requireOut: true })).rejects.toThrow(/out\/ is missing/);
  });

  it('fails when 404.html is missing', async () => {
    const rest = Object.fromEntries(
      Object.entries(OUT_FILES).filter(([name]) => name !== '404.html'),
    );
    await makeRoot(rest);
    await expect(buildOutput({ root })).rejects.toThrow(/404\.html/);
  });

  it('fails when vercel.json defines rewrites', async () => {
    await makeRoot(
      OUT_FILES,
      JSON.stringify({ cleanUrls: true, rewrites: [{ source: '/(.*)', destination: '/' }] }),
    );
    await expect(buildOutput({ root })).rejects.toThrow(/rewrites/);
  });

  it('refuses symbolic links in out/', async () => {
    await makeRoot();
    await symlink('/etc/hosts', path.join(root, 'out', 'link.html'));
    await expect(buildOutput({ root })).rejects.toThrow(/symbolic link/);
  });

  async function makeConfigFixture() {
    await makeRoot();
    const result = await buildOutput({ root });
    expect(result.built).toBe(true);
  }
});

describe('the command line', () => {
  function run(args: string[], githubOutput?: string) {
    return spawnSync(process.execPath, [scriptPath, ...args], {
      cwd: root,
      encoding: 'utf8',
      env: { ...process.env, GITHUB_OUTPUT: githubOutput ?? '' },
    });
  }

  it('reports built=true and exits 0 when out/ exists', async () => {
    await makeRoot();
    const outputFile = path.join(root, 'github-output.txt');
    const result = run([], outputFile);
    expect(result.status, result.stderr).toBe(0);
    expect(await readFile(outputFile, 'utf8')).toBe('built=true\n');
    expect(existsSync(path.join(root, '.vercel/output/config.json'))).toBe(true);
  });

  it('reports built=false and exits 0 when out/ is missing', async () => {
    await writeFile(path.join(root, 'vercel.json'), realVercelJson);
    const outputFile = path.join(root, 'github-output.txt');
    const result = run([], outputFile);
    expect(result.status, result.stderr).toBe(0);
    expect(await readFile(outputFile, 'utf8')).toBe('built=false\n');
    expect(existsSync(path.join(root, '.vercel'))).toBe(false);
  });

  it('exits 1 with --require-out when out/ is missing', async () => {
    await writeFile(path.join(root, 'vercel.json'), realVercelJson);
    const result = run(['--require-out']);
    expect(result.status).toBe(1);
    expect(result.stderr).toMatch(/out\/ is missing/);
  });

  it('exits 1 on an unknown argument', async () => {
    await makeRoot();
    expect(run(['--prod']).status).toBe(1);
  });
});
