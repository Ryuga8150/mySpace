import { resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { redactPhoneLike } from './phone.ts';
import { runPipeline } from './run.ts';
import { NO_FLAGS, type Command, type SourceFlags } from './source.ts';

/**
 * The pipeline's command line. Run by Node directly (type stripping), with no runner package:
 *
 *   node src/pipeline/cli.ts <check|publish|verify> [--preview] [--content] [--check-links]
 *
 *   check     the content checks only (D-055)
 *   publish   check, resolve, build and verify, for the source the run context chooses (D-151)
 *   verify    verify an existing out/
 *
 *   --content      local only: use the owner's content in content/ instead of the fixtures
 *   --preview      local only: build a preview with drafts and temp values, kept apart in .generated/preview/
 *   --check-links  local only: try the external links (the only part that uses the network)
 *
 * In CI none of the flags is allowed, and nor is any MYSPACE_* variable: the run context decides.
 * Exit codes: 0 done, 1 errors in the content or the output, 2 the run is not allowed or not set up.
 */

const COMMANDS: readonly Command[] = ['check', 'publish', 'verify'];

export interface ParsedArgs {
  readonly command: Command | undefined;
  readonly flags: SourceFlags;
  readonly problem?: string;
}

export function parseArgs(argv: readonly string[]): ParsedArgs {
  let flags = NO_FLAGS;
  let command: Command | undefined;
  for (const arg of argv) {
    if (arg === '--content') flags = { ...flags, content: true };
    else if (arg === '--preview') flags = { ...flags, preview: true };
    else if (arg === '--check-links') flags = { ...flags, checkLinks: true };
    else if (arg.startsWith('-')) return { command, flags, problem: `Unknown option "${arg}".` };
    else if ((COMMANDS as readonly string[]).includes(arg)) {
      if (command !== undefined) return { command, flags, problem: 'Give one command only.' };
      command = arg as Command;
    } else return { command, flags, problem: `Unknown command "${arg}".` };
  }
  if (command === undefined)
    return { command, flags, problem: 'Give a command: check, publish or verify.' };
  return { command, flags };
}

const USAGE =
  'Usage: node src/pipeline/cli.ts <check|publish|verify> [--preview] [--content] [--check-links]';

export async function main(argv: readonly string[]): Promise<number> {
  const parsed = parseArgs(argv);
  if (parsed.problem !== undefined || parsed.command === undefined) {
    console.error(redactPhoneLike(`${parsed.problem ?? 'Give a command.'}\n${USAGE}`));
    return 2;
  }
  const root = resolve(fileURLToPath(new URL('../..', import.meta.url)));
  const result = await runPipeline(parsed.command, {
    root,
    env: process.env,
    flags: parsed.flags,
    log: (line) => console.log(line),
  });
  return result.exitCode;
}

// Run only when started as a script, never when imported by a test.
if (process.argv[1] !== undefined && resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  process.exitCode = await main(process.argv.slice(2));
}
