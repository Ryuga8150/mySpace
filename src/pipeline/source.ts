import type { Phase } from './config.ts';

/**
 * resolveSource(): the one function that chooses where content comes from (D-151, workflow.md §16.2).
 *
 * It reads the CI run context from GitHub's environment, which a pull request or a script cannot override,
 * the committed content phase, and (locally only) the command-line flags. It does no file access, so every
 * row of the table is a unit test.
 *
 * | Context | pre-content                              | content                                   |
 * | local   | fixtures; the owner's content with --content (same in both phases)               |
 * | checks  | fixtures; real content checked, not blocking | fixtures; real content checked, blocking |
 * | develop | fixtures, SAMPLE DATA banner             | real content                              |
 * | main    | no content build (exit 0, no out/)       | real content, release mode                |
 * | release | not permitted                            | real content, release mode                |
 */

export type RunContext = 'local' | 'checks' | 'develop' | 'main' | 'release';
export type Command = 'check' | 'publish' | 'verify';

/** Where the content that gets built comes from. `none` means nothing is built. */
export type ContentSource = 'fixtures' | 'content' | 'none';

export interface SourceFlags {
  /** Local only: build from the owner's real content in `content/`. */
  readonly content: boolean;
  /** Local only: include drafts and temp values in a separate preview build. */
  readonly preview: boolean;
  /** Local only: also try the published external links (needs the network). */
  readonly checkLinks: boolean;
}

export const NO_FLAGS: SourceFlags = { content: false, preview: false, checkLinks: false };

/** What `resolveSource` needs. `env` is passed in, so tests give a fake one and never touch `process.env`. */
export interface SourceInput {
  readonly env: Readonly<Record<string, string | undefined>>;
  readonly phase: Phase;
  readonly flags: SourceFlags;
}

export interface SourceDecision {
  readonly context: RunContext;
  readonly phase: Phase;
  /** What the build is made from. */
  readonly source: ContentSource;
  /** Also check the owner's real content in `content/`, and whether its errors block. */
  readonly realCheck: 'none' | 'non-blocking' | 'blocking';
  /** The SAMPLE DATA banner is shown (the data is fixtures). */
  readonly sampleData: boolean;
  /** Release mode: set by the context, never by a flag (D-151). */
  readonly releaseMode: boolean;
  /** A preview build (drafts and temp values), local only. */
  readonly preview: boolean;
  /** Try external links for WARN-LINK-UNREACHABLE (local only). */
  readonly checkLinks: boolean;
  /** One line saying why, for the log. */
  readonly reason: string;
}

/** Thrown when the context or the flags are not allowed. The CLI prints the message and exits 2. */
export class SourceError extends Error {}

/** Environment variables a run may never carry in CI: anything that could choose or redirect the data. */
export function overrideVariables(env: Readonly<Record<string, string | undefined>>): string[] {
  return Object.keys(env)
    .filter((name) => name.toUpperCase().startsWith('MYSPACE_') && env[name] !== undefined)
    .sort();
}

/** The workflow file and job GitHub reports for this run. */
function workflowOf(env: SourceInput['env']): { file: string; job: string } {
  const ref = env['GITHUB_WORKFLOW_REF'] ?? '';
  // owner/repo/.github/workflows/<file>@refs/heads/<branch>
  const marker = '/.github/workflows/';
  const start = ref.indexOf(marker);
  const at = ref.indexOf('@', start + marker.length);
  if (start === -1 || at === -1) {
    throw new SourceError(
      `This looks like a CI run, but GITHUB_WORKFLOW_REF ("${ref}") does not name a workflow file. Refusing to guess the source.`,
    );
  }
  return { file: ref.slice(start + marker.length, at), job: env['GITHUB_JOB'] ?? '' };
}

function contextOf(env: SourceInput['env']): RunContext {
  const { file, job } = workflowOf(env);
  const event = env['GITHUB_EVENT_NAME'] ?? '';
  const ref = env['GITHUB_REF'] ?? '';
  const expectJob = (expected: string) => {
    if (job !== expected) {
      throw new SourceError(
        `Job "${job}" of ${file} may not run the pipeline (only the "${expected}" job does).`,
      );
    }
  };

  if (file === 'checks.yml') {
    expectJob('checks');
    return 'checks';
  }
  if (file === 'content-build.yml') {
    expectJob('build');
    if (event === 'push' && ref === 'refs/heads/develop') return 'develop';
    if (event === 'push' && ref === 'refs/heads/main') return 'main';
    if (event === 'workflow_dispatch') {
      // A manual run on main is a main run. A manual run on any other branch is treated like develop in
      // pre-content (fixtures, banner, out/ built). The workflow's own condition keeps it from deploying.
      return ref === 'refs/heads/main' ? 'main' : 'develop';
    }
    throw new SourceError(
      `content-build.yml ran for "${event}" on "${ref}", which is not a push to develop or main or a manual run.`,
    );
  }
  if (file === 'release.yml') {
    expectJob('release');
    return 'release';
  }
  throw new SourceError(
    `Workflow "${file}" is not one the pipeline knows (checks.yml, content-build.yml, release.yml). Refusing to guess the source.`,
  );
}

/**
 * Decides the source for this run. Throws `SourceError` for anything not allowed: a source flag or an
 * override variable in CI, an unknown workflow, a release in pre-content.
 */
export function resolveSource(input: SourceInput): SourceDecision {
  const { env, phase, flags } = input;
  // Fail closed: anything that looks like GitHub's environment is CI, so a stray or odd value can never
  // switch the CI rules off.
  const inCi =
    (env['GITHUB_ACTIONS'] ?? '') !== '' ||
    env['GITHUB_WORKFLOW_REF'] !== undefined ||
    env['GITHUB_EVENT_NAME'] !== undefined;

  if (!inCi) {
    return {
      context: 'local',
      phase,
      source: flags.content ? 'content' : 'fixtures',
      realCheck: 'none',
      sampleData: !flags.content,
      releaseMode: false,
      preview: flags.preview,
      checkLinks: flags.checkLinks,
      reason: flags.content
        ? "local run with --content: the owner's content in content/"
        : 'local run: fixtures by default (use --content for the content in content/)',
    };
  }

  // In CI the context chooses the source. Nothing a run can pass changes it (D-151).
  const usedFlags = [
    flags.content ? '--content' : undefined,
    flags.preview ? '--preview' : undefined,
    flags.checkLinks ? '--check-links' : undefined,
  ].filter((flag): flag is string => flag !== undefined);
  if (usedFlags.length > 0) {
    throw new SourceError(
      `${usedFlags.join(', ')} ${usedFlags.length === 1 ? 'is' : 'are'} for local runs only. In CI the run context chooses the source.`,
    );
  }
  const overrides = overrideVariables(env);
  if (overrides.length > 0) {
    throw new SourceError(
      `${overrides.join(', ')} ${overrides.length === 1 ? 'is' : 'are'} set, and CI refuses override variables. In CI the run context chooses the source.`,
    );
  }

  const context = contextOf(env);
  const base = { context, phase, preview: false, checkLinks: false } as const;

  switch (context) {
    case 'checks':
      return {
        ...base,
        source: 'fixtures',
        realCheck: phase === 'content' ? 'blocking' : 'non-blocking',
        sampleData: true,
        releaseMode: false,
        reason:
          phase === 'content'
            ? 'checks: fixtures built; the real content is checked in full and blocks'
            : 'checks: fixtures built; the real content is checked and reported, not blocking (pre-content)',
      };
    case 'develop':
      return phase === 'content'
        ? {
            ...base,
            source: 'content',
            realCheck: 'none',
            sampleData: false,
            releaseMode: false,
            reason:
              'develop (content phase): the published real content, for the protected staging site',
          }
        : {
            ...base,
            source: 'fixtures',
            realCheck: 'none',
            sampleData: true,
            releaseMode: false,
            reason: 'develop (pre-content): fixtures with the SAMPLE DATA banner',
          };
    case 'main':
      return phase === 'content'
        ? {
            ...base,
            source: 'content',
            realCheck: 'none',
            sampleData: false,
            releaseMode: true,
            reason: 'main (content phase): the real content, in release mode',
          }
        : {
            ...base,
            source: 'none',
            realCheck: 'none',
            sampleData: false,
            releaseMode: false,
            reason: 'main (pre-content): no content build, nothing is built',
          };
    case 'release':
      if (phase !== 'content') {
        throw new SourceError(
          'A release is not permitted while config/content-phase.json is "pre-content" (D-151).',
        );
      }
      return {
        ...base,
        source: 'content',
        realCheck: 'none',
        sampleData: false,
        releaseMode: true,
        reason: 'release (content phase): the real content, in release mode',
      };
    case 'local':
      throw new SourceError('Unreachable: a local run is handled above.');
  }
}
