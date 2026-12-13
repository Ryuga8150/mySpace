// Types for build-output.mjs, so TypeScript tests can import it (tsconfig has allowJs off).

export type HeaderRoute = { src: string; headers: Record<string, string>; continue: true };

export type Settings = {
  cleanUrls: boolean;
  trailingSlash: false | undefined;
  headerRoutes: HeaderRoute[];
};

export type Route =
  | { src: string; headers: Record<string, string>; status?: number; continue?: boolean }
  | { handle: string }
  | { status: number; src: string; dest: string };

export type Config = {
  version: 3;
  routes: Route[];
  overrides?: Record<string, { path: string }>;
};

export function sourceToRegex(source: string): string;
export function readSettings(vercelJson: unknown): Settings;
export function makeConfig(settings: Settings, htmlFiles: readonly string[]): Config;
export function buildOutput(options: {
  root: string;
  requireOut?: boolean;
}): Promise<{ built: false } | { built: true; files: number; config: Config }>;
