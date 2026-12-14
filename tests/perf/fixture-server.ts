import { createServer, type IncomingMessage, type Server, type ServerResponse } from 'node:http';
import type { AddressInfo } from 'node:net';

/**
 * A tiny server of known responses, for proving the NFR-PERF-02 counting (evaluation.md §14 item 9): redirects,
 * a failing request, a cached response, a late request and images in and out of the first screen.
 *
 * For every response it records how many bytes it really wrote (`socket.bytesWritten`, headers and body), so a
 * test can compare what the measurement counted with the bytes that left the server: the "known size".
 */

/** 1x1 transparent PNG. */
export const PNG = Buffer.from(
  'iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mP8z8BQDwAEhQGAhKmMIQAAAABJRU5ErkJggg==',
  'base64',
);

export interface Sent {
  /** Everything written for the response, headers and body. */
  total: number;
  /** The body part of it. */
  body: number;
}

export interface FixtureServer {
  url: string;
  /** What each path really sent, in order of requests (a path asked for twice has two entries). */
  sent: Map<string, Sent[]>;
  close(): Promise<void>;
}

const REDIRECT_BODY = 'moved'; // a body on the 302: Chrome does not count redirect bodies (§6, step 7)

function page(body: string): Buffer {
  return Buffer.from(
    `<!doctype html><html><head><meta charset="utf-8"><title>fixture</title></head><body>${body}</body></html>`,
  );
}

function prefetchPage(routes: string[]): string {
  return `<script>for (const r of ${JSON.stringify(routes)}) { for (const f of ["__next._tree.txt", \`__next.\${r}.__PAGE__.txt\`]) fetch(\`/\${r}/\${f}\`, { headers: { "next-router-prefetch": "1" } }); fetch(\`/\${r}\`, { method: "HEAD" }); }</script>`;
}

/** The pages the fixture serves, by path. */
const PAGES: Record<string, string> = {
  // Two redirect hops (302, then 301) to a script; the second hop has no body.
  '/redirects': '<script src="/redirect-a"></script><p>redirects</p>',
  // A 500 with a body, a 404 script, and a script cut off half way after a redirect.
  '/failures':
    '<script src="/missing.js"></script><script src="/redirect-then-abort"></script><img src="/error-image" alt=""><script>fetch("/missing.json");</script>',
  // The same file asked for twice: the second answer comes from the cache.
  '/cached': '<script>fetch("/cacheable.json").then(() => fetch("/cacheable.json"));</script>',
  // A request 1.5 s after load (inside the quiet period: counted) and one 4 s after load (after the window).
  '/late':
    '<script>addEventListener("load", () => { setTimeout(() => fetch("/late-inside.json"), 1500); setTimeout(() => fetch("/late-after.json"), 4500); });</script>',
  // One image in the first screen and one far below it (but loaded eagerly).
  '/images':
    '<img src="/above.png" alt="" width="50" height="50"><div style="height:6000px"></div><img src="/below.png" alt="" width="50" height="50" loading="eager">',
  // Four prefetch-like groups (the route's HEAD, its tree file and its page file), as Home's trigger asks.
  '/prefetching': prefetchPage(['a', 'b', 'c', 'd']),
  // The same, but the page file of route "h" is never answered.
  '/prefetching-stuck': prefetchPage(['a', 'b', 'c', 'h']),
  '/plain': '<p>plain</p>',
};

export async function startFixtureServer(): Promise<FixtureServer> {
  const sent = new Map<string, Sent[]>();

  const respond = (
    req: IncomingMessage,
    res: ServerResponse,
    status: number,
    headers: Record<string, string | number>,
    body: Buffer,
  ) => {
    const socket = req.socket;
    const before = socket.bytesWritten;
    const path = new URL(req.url ?? '/', 'http://x').pathname;
    res.on('finish', () => {
      const list = sent.get(`${req.method} ${path}`) ?? [];
      list.push({ total: socket.bytesWritten - before, body: body.length });
      sent.set(`${req.method} ${path}`, list);
    });
    res.writeHead(status, { 'content-length': body.length, ...headers });
    res.end(req.method === 'HEAD' ? undefined : body);
  };

  const server: Server = createServer((req, res) => {
    const path = new URL(req.url ?? '/', 'http://x').pathname;

    if (path in PAGES) {
      return respond(
        req,
        res,
        200,
        { 'content-type': 'text/html; charset=utf-8' },
        page(PAGES[path] ?? ''),
      );
    }
    switch (path) {
      case '/redirect-a':
        return respond(req, res, 302, { location: '/redirect-b' }, Buffer.from(REDIRECT_BODY));
      case '/redirect-b':
        return respond(req, res, 301, { location: '/file.js' }, Buffer.alloc(0));
      case '/file.js':
        return respond(
          req,
          res,
          200,
          { 'content-type': 'text/javascript' },
          Buffer.alloc(3000, '/'),
        );
      case '/missing.json':
        return respond(
          req,
          res,
          404,
          { 'content-type': 'application/json' },
          Buffer.alloc(300, 'j'),
        );
      case '/missing.js':
        return respond(req, res, 404, { 'content-type': 'text/plain' }, Buffer.alloc(700, 'n'));
      case '/error-image':
        return respond(req, res, 500, { 'content-type': 'text/plain' }, Buffer.alloc(1200, 'e'));
      case '/redirect-then-abort':
        return respond(req, res, 302, { location: '/aborted.js' }, Buffer.from(REDIRECT_BODY));
      case '/aborted.js': {
        // Promises 10000 bytes, sends 2000, then drops the connection.
        res.writeHead(200, { 'content-type': 'text/javascript', 'content-length': 10_000 });
        res.write(Buffer.alloc(2000, 'y'));
        setTimeout(() => res.destroy(), 100);
        return;
      }
      case '/cacheable.json':
        return respond(
          req,
          res,
          200,
          { 'content-type': 'application/json', 'cache-control': 'max-age=3600' },
          Buffer.from('{"cached":true}'),
        );
      case '/late-inside.json':
      case '/late-after.json':
        return respond(
          req,
          res,
          200,
          { 'content-type': 'application/json' },
          Buffer.from('{"late":true}'),
        );
      case '/above.png':
      case '/below.png':
        return respond(req, res, 200, { 'content-type': 'image/png' }, PNG);
      default:
        break;
    }
    // The prefetch-like routes. Route "h" never answers its page file.
    const prefetch = /^\/([abcdh])(\/__next\.(?:_tree|[abcdh]\.__PAGE__)\.txt)?$/.exec(path);
    if (prefetch) {
      const route = prefetch[1];
      if (route === 'h' && prefetch[2]?.includes('__PAGE__')) return; // never answered
      return respond(
        req,
        res,
        200,
        { 'content-type': 'text/plain' },
        Buffer.from(`data for ${route}`),
      );
    }
    return respond(req, res, 404, { 'content-type': 'text/plain' }, Buffer.from('not found'));
  });

  await new Promise<void>((resolve) => server.listen(0, '127.0.0.1', resolve));
  const { port } = server.address() as AddressInfo;
  return {
    url: `http://127.0.0.1:${port}`,
    sent,
    close: () =>
      new Promise<void>((resolve) => {
        server.closeAllConnections();
        server.close(() => resolve());
      }),
  };
}
