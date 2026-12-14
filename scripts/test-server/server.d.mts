// Types for server.mjs, so TypeScript tests can import it (tsconfig has allowJs off).
import type { IncomingMessage } from 'node:http';

export type Site = unknown;

export interface Reply {
  status: number;
  headers: Record<string, string>;
  body: Buffer;
  method: string | undefined;
}

export function loadSite(options: { root: string; vercelJsonPath: string }): Site;
export function respond(
  site: Site,
  request: Pick<IncomingMessage, 'method' | 'url' | 'headers'>,
): Reply;
export function startServer(options?: {
  root?: string;
  port?: number;
  host?: string;
  vercelJsonPath?: string;
}): Promise<{ url: string; port: number; close: () => Promise<void> }>;
