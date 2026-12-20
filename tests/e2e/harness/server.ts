import { mkdtempSync, rmSync } from 'node:fs';
import type { AddressInfo } from 'node:net';
import { tmpdir } from 'node:os';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { createViteServer } from 'vitest/node';
import { PRE_PAINT_SCRIPT } from '../../../src/app/_state/index.ts';

/**
 * A tiny server for the settling tests: the real behaviours, the real App state and the real stylesheets,
 * served to a real browser on fixture markup (./Page.tsx), because no page of the app has scraps yet.
 *
 * It behaves like the app in the two ways that matter:
 *  - it sends the server-rendered markup (`data-settle="pending"`) with the real pre-paint script inline in
 *    `<head>` and the real stylesheets inline in the page, so the very first paint is what the app's would be;
 *  - the browser then loads the page's scripts and hydrates, in React's strict mode.
 *
 * It is Vite's own dev server (the one vitest already ships), so nothing is added to the project. It listens on
 * a free port on 127.0.0.1 and nothing else.
 */
const repoRoot = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../../..');

/** The stylesheets the page needs, as paths under the repository root. */
const STYLESHEETS = [
  '/src/design-system/tokens/tokens.scss',
  '/src/design-system/settling/settling.module.scss',
];

export interface Harness {
  readonly origin: string;
  close(): Promise<void>;
}

export async function startHarness(): Promise<Harness> {
  const cacheDir = mkdtempSync(path.join(tmpdir(), 'myspace-harness-'));
  const server = await createViteServer({
    root: repoRoot,
    configFile: false,
    appType: 'custom',
    logLevel: 'silent',
    cacheDir,
    resolve: { tsconfigPaths: true },
    css: {
      preprocessorOptions: { scss: { loadPaths: [path.join(repoRoot, 'src/design-system')] } },
    },
    optimizeDeps: { include: ['react', 'react/jsx-runtime', 'react-dom/client'] },
    // Vite's browser client needs its websocket to the same server, so HMR stays on; nothing is watched.
    server: { host: '127.0.0.1', port: 0, watch: null },
  });

  server.middlewares.use(async (request, response, next) => {
    if (request.url?.split('?')[0] !== '/page') return next();
    try {
      const render = await server.ssrLoadModule('/tests/e2e/harness/render.tsx');
      const css = (
        await Promise.all(
          STYLESHEETS.map(
            async (file) => (await server.transformRequest(`${file}?direct`))?.code ?? '',
          ),
        )
      ).join('\n');
      const html = `<!DOCTYPE html>
<html lang="en" suppressHydrationWarning>
<head>
<meta charset="utf-8"><title>Settling harness</title>
<script>${PRE_PAINT_SCRIPT}</script>
<style>${css}\n${render['HARNESS_CSS'] as string}</style>
</head>
<body>
<div id="root">${(render['renderHarnessBody'] as (variant: string) => string)(
        new URL(request.url ?? '', 'http://x').searchParams.has('tiny') ? 'tiny' : 'normal',
      )}</div>
<script type="module" src="/tests/e2e/harness/client.tsx"></script>
</body>
</html>`;
      response.setHeader('content-type', 'text/html; charset=utf-8');
      response.end(html);
    } catch (error) {
      server.ssrFixStacktrace(error as Error);
      response.statusCode = 500;
      response.end(String(error));
    }
  });

  // The Navigation harness: the real Navigation modules on a plain page (entries-page.tsx), no stylesheets needed.
  server.middlewares.use(async (request, response, next) => {
    if (request.url?.split('?')[0] !== '/entries') return next();
    try {
      const render = await server.ssrLoadModule('/tests/e2e/harness/render.tsx');
      const html = `<!DOCTYPE html>
<html lang="en" suppressHydrationWarning>
<head>
<meta charset="utf-8"><title>Navigation harness</title>
${new URL(request.url ?? '', 'http://x').searchParams.has('nocanonical') ? '' : '<link rel="canonical" href="https://harness.test/entries">'}
<style>${render['ENTRIES_CSS'] as string}</style>
</head>
<body>
<div id="root">${(render['renderEntriesBody'] as () => string)()}</div>
<script type="module" src="/tests/e2e/harness/entries-client.tsx"></script>
</body>
</html>`;
      response.setHeader('content-type', 'text/html; charset=utf-8');
      response.end(html);
    } catch (error) {
      server.ssrFixStacktrace(error as Error);
      response.statusCode = 500;
      response.end(String(error));
    }
  });

  await server.listen();
  const address = server.httpServer?.address() as AddressInfo | null;
  if (address === null || address === undefined)
    throw new Error('the harness server has no address');
  return {
    origin: `http://127.0.0.1:${address.port}`,
    async close() {
      await server.close();
      rmSync(cacheDir, { recursive: true, force: true });
    },
  };
}
