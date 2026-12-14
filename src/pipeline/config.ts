import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { published } from '../contract/index.ts';

/** The two content phases (D-151). `PHASES` is the contract's own list. */
export type Phase = (typeof published.PHASES)[number];

export const PHASE_FILE = 'config/content-phase.json';
export const SITE_FILE = 'config/site.json';

export class ConfigError extends Error {}

function readJsonObject(root: string, file: string): Record<string, unknown> {
  let text: string;
  try {
    text = readFileSync(join(root, file), 'utf8');
  } catch {
    throw new ConfigError(`${file} is missing.`);
  }
  let value: unknown;
  try {
    value = JSON.parse(text);
  } catch {
    throw new ConfigError(`${file} is not valid JSON.`);
  }
  if (value === null || typeof value !== 'object' || Array.isArray(value)) {
    throw new ConfigError(`${file} must contain a JSON object.`);
  }
  return value as Record<string, unknown>;
}

function onlyKeys(object: Record<string, unknown>, allowed: readonly string[], file: string): void {
  for (const key of Object.keys(object)) {
    if (!allowed.includes(key)) throw new ConfigError(`${file} has an unknown key "${key}".`);
  }
}

/** Reads the committed, reviewed content phase: `{ "phase": "pre-content" }` or `{ "phase": "content" }`. */
export function readPhase(root: string): Phase {
  const object = readJsonObject(root, PHASE_FILE);
  onlyKeys(object, ['phase'], PHASE_FILE);
  const phase = object['phase'];
  if (phase !== 'pre-content' && phase !== 'content') {
    throw new ConfigError(`${PHASE_FILE} needs "phase" to be "pre-content" or "content".`);
  }
  return phase;
}

/** Reads the site's origin: `{ "origin": "https://example.com" }`. */
export function readOrigin(root: string): string {
  const object = readJsonObject(root, SITE_FILE);
  onlyKeys(object, ['origin'], SITE_FILE);
  const origin = object['origin'];
  if (typeof origin !== 'string' || !published.isHttpsOrigin(origin)) {
    throw new ConfigError(
      `${SITE_FILE} needs "origin" to be an https address with no path, such as https://example.com.`,
    );
  }
  return origin;
}

/**
 * True for an origin that is only a placeholder: example.com, example.net, example.org and their
 * subdomains, and the reserved test names of RFC 2606 (.test, .example, .invalid, .localhost) and
 * localhost itself. Release mode refuses these (the owner has not chosen the domain yet).
 */
export function isPlaceholderOrigin(origin: string): boolean {
  let host: string;
  try {
    host = new URL(origin).hostname.toLowerCase().replace(/\.$/, '');
  } catch {
    return true;
  }
  if (host === 'localhost') return true;
  const reservedNames = ['example.com', 'example.net', 'example.org'];
  if (reservedNames.some((name) => host === name || host.endsWith(`.${name}`))) return true;
  const reservedTlds = ['test', 'example', 'invalid', 'localhost'];
  const tld = host.slice(host.lastIndexOf('.') + 1);
  return reservedTlds.includes(tld);
}
