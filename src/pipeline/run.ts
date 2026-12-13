import { join } from 'node:path';
import { buildSite, cleanPublicOutputs, runNextBuild, type NextBuild } from './build.ts';
import { checkFiles, type CheckOutcome } from './check.ts';
import { blocksNamed } from './content-set.ts';
import { ConfigError, isPlaceholderOrigin, readOrigin, readPhase } from './config.ts';
import { externalLinks, unreachableLinkWarnings, type LinkFetch } from './links.ts';
import {
  CONTENT_DIR,
  ContentLoadError,
  FIXTURES_DIR,
  filesUnderFixtures,
  readContentFiles,
  type SourceFile,
} from './load.ts';
import { dedupe, printFindings, redactFinding, summary } from './report.ts';
import { redactPhoneLike } from './phone.ts';
import { resolveContent } from './resolve.ts';
import {
  resolveSource,
  SourceError,
  type Command,
  type SourceDecision,
  type SourceFlags,
} from './source.ts';
import { errorsOf, type Finding } from './types.ts';
import { leakTargetsOf, verifyOutput } from './verify.ts';

/**
 * The pipeline's commands (check, publish, verify): the CLI calls `runPipeline`, tests call it with fake
 * dependencies. Exit codes: 0 done, 1 the content or the output has errors, 2 the run itself is not allowed
 * or not set up (a flag in CI, a missing config file).
 */

export interface PipelineDeps {
  readonly root: string;
  readonly env: Readonly<Record<string, string | undefined>>;
  readonly flags: SourceFlags;
  readonly log: (line: string) => void;
  /** Replaced in tests; the default runs `next build`. */
  readonly next?: NextBuild;
  /** Replaced in tests; the default is the global `fetch`. Used only with --check-links. */
  readonly fetchLink?: LinkFetch;
  /** Replaced in tests; the default reads from disk. */
  readonly readFiles?: (root: string, dir: string) => SourceFile[];
}

export interface PipelineResult {
  readonly exitCode: 0 | 1 | 2;
  readonly decision?: SourceDecision;
  readonly findings: readonly Finding[];
  /** Findings from the owner's real content that are reported but do not block (pre-content checks). */
  readonly nonBlocking: readonly Finding[];
  /** The stages that ran, in order. */
  readonly stages: readonly string[];
}

const SOURCE_DIR = { fixtures: FIXTURES_DIR, content: CONTENT_DIR } as const;

export async function runPipeline(command: Command, deps: PipelineDeps): Promise<PipelineResult> {
  const { root } = deps;
  // Every line the pipeline prints, and every finding it returns, passes through the one redaction (D-010).
  const log = (line: string): void => deps.log(redactPhoneLike(line));
  const read = deps.readFiles ?? readContentFiles;
  const stages: string[] = [];
  const all: Finding[] = [];
  const nonBlocking: Finding[] = [];

  const done = (exitCode: 0 | 1 | 2, decision?: SourceDecision): PipelineResult => ({
    exitCode,
    findings: all.map(redactFinding),
    nonBlocking: nonBlocking.map(redactFinding),
    stages,
    ...(decision ? { decision } : {}),
  });
  const refuse = (message: string): PipelineResult => {
    log(`${command}: ${message}`);
    return done(2);
  };

  let decision: SourceDecision;
  let origin: string;
  try {
    const phase = readPhase(root);
    decision = resolveSource({ env: deps.env, phase, flags: deps.flags });
    origin = readOrigin(root);
  } catch (error) {
    if (error instanceof SourceError || error instanceof ConfigError) return refuse(error.message);
    throw error;
  }

  if (command === 'verify' && decision.preview) {
    return refuse(
      'verify checks the public output in out/. A preview holds drafts by design and is never verified.',
    );
  }
  log(`${command} · ${decision.context} · phase ${decision.phase} · ${decision.reason}`);

  if (decision.source === 'none') {
    // Nothing is built here, and nothing stale is left behind either (a dirty checkout may hold an old out/).
    cleanPublicOutputs(root);
    log(`${command}: nothing to do. No content is built here, and no out/ is written.`);
    return done(0, decision);
  }

  const report = (heading: string, findings: readonly Finding[], indent = '') => {
    log(`${heading}: ${summary(findings)}`);
    printFindings(log, findings, indent);
  };

  // A symbolic link in the content folder stops the run (exit 2) with a plain message, never a stack trace.
  const readSafely = (dir: string): SourceFile[] | undefined => {
    try {
      return read(root, dir);
    } catch (error) {
      if (error instanceof ContentLoadError) {
        log(`${command}: ${error.message}`);
        return undefined;
      }
      throw error;
    }
  };

  // --- release mode refusals (D-151) -----------------------------------------------------------
  const refusals: Finding[] = [];
  if (decision.releaseMode) {
    if (isPlaceholderOrigin(origin)) {
      refusals.push({
        code: 'PIPELINE-RELEASE-MODE',
        severity: 'error',
        message: `Release mode refuses the placeholder origin ${origin}. Set the real domain in config/site.json.`,
        file: 'config/site.json',
        path: ['origin'],
      });
    }
  }

  const files = readSafely(SOURCE_DIR[decision.source]);
  if (files === undefined) return done(2, decision);
  if (decision.releaseMode) {
    for (const path of filesUnderFixtures(files)) {
      refusals.push({
        code: 'PIPELINE-RELEASE-MODE',
        severity: 'error',
        message: 'Release mode refuses any file under fixtures/.',
        file: path,
      });
    }
  }
  if (refusals.length > 0) {
    all.push(...refusals);
    report(`${command}: release mode`, refusals);
    return done(1, decision);
  }

  const nonBlockingNote = (): string =>
    nonBlocking.length === 0 ? '' : `. Real content, non-blocking: ${summary(nonBlocking)}`;

  // --- verify only ------------------------------------------------------------------------------
  if (command === 'verify') {
    const checked = checkFiles(files, { crossEntry: false });
    return finishVerify(checked);
  }

  // --- check ------------------------------------------------------------------------------------
  stages.push('check');
  const checked = checkFiles(files);
  all.push(...checked.findings);
  report(`check (${SOURCE_DIR[decision.source]}, ${checked.fileCount} files)`, checked.findings);
  if (checked.crossEntrySkipped) {
    log(
      '  The rules that read the whole content were not run, because a file has errors. Fix those first.',
    );
  }

  if (decision.realCheck !== 'none') {
    const realFiles = readSafely(CONTENT_DIR);
    if (realFiles === undefined) return done(2, decision);
    const blocking = decision.realCheck === 'blocking';
    if (realFiles.length === 0) {
      if (blocking) {
        const missing: Finding = {
          code: 'PIPELINE-CONTENT-MISSING',
          severity: 'error',
          message: `${CONTENT_DIR}/ holds no content files, but the content phase needs the owner's content (config/content-phase.json is "content").`,
          file: CONTENT_DIR,
        };
        all.push(missing);
        report(`check (real content, ${CONTENT_DIR}/, blocking)`, [missing]);
      } else {
        log(
          `check (real content, ${CONTENT_DIR}/): no content files yet (not blocking in pre-content).`,
        );
      }
    } else {
      const real = checkFiles(realFiles);
      if (blocking) {
        all.push(...real.findings);
        report(
          `check (real content, ${CONTENT_DIR}/, ${real.fileCount} files, blocking)`,
          real.findings,
        );
      } else {
        // Reported and counted on their own: they never decide the exit code in pre-content.
        nonBlocking.push(...real.findings);
        report(
          `check (real content, ${CONTENT_DIR}/, ${real.fileCount} files, NON-BLOCKING in pre-content)`,
          real.findings,
          '[non-blocking] ',
        );
      }
    }
  }

  // External links: only a local run with --check-links ever touches the network.
  if (decision.checkLinks) {
    const links = externalLinks(checked.set);
    const fetchLink: LinkFetch = deps.fetchLink ?? ((url, init) => fetch(url, init));
    const unreachable = await unreachableLinkWarnings(links, { fetch: fetchLink });
    all.push(...unreachable);
    report(`links (${links.length} tried)`, unreachable);
  } else {
    log('links: not checked (WARN-LINK-UNREACHABLE runs only with --check-links, on a local run).');
  }

  if (errorsOf(all).length > 0) {
    log(`${command}: blocked. ${summary(all)}${nonBlockingNote()}.`);
    if (command === 'publish' && !decision.preview) cleanPublicOutputs(root);
    return done(1, decision);
  }
  if (command === 'check') {
    log(`check: passed. ${summary(all)}${nonBlockingNote()}.`);
    return done(0, decision);
  }

  // --- resolve ----------------------------------------------------------------------------------
  const mode = decision.preview ? 'preview' : 'public';
  if (mode === 'public') cleanPublicOutputs(root);
  stages.push('resolve');
  const resolved = resolveContent(checked.set, {
    mode,
    origin,
    sampleData: decision.sampleData,
    phase: decision.phase,
  });
  const resolveFindings = dedupe(resolved.findings).filter(
    (finding) =>
      !all.some((known) => known.code === finding.code && known.message === finding.message),
  );
  all.push(...resolveFindings);
  report(`resolve (${mode})`, resolveFindings);
  if (resolved.document === undefined) {
    log(`publish: blocked at resolve. ${summary(all)}.`);
    return done(1, decision);
  }

  // --- build ------------------------------------------------------------------------------------
  stages.push('build');
  log(`build (${mode}): writing the data and running next build...`);
  const built = buildSite({
    root,
    mode,
    document: resolved.document,
    env: deps.env as NodeJS.ProcessEnv,
    next: deps.next ?? runNextBuild,
  });
  if (!built.ok) {
    all.push({
      code: 'PIPELINE-OUTPUT-MISSING',
      severity: 'error',
      message: built.message ?? 'The build failed.',
    });
    log(`publish: the build failed. ${built.message ?? ''}`);
    return done(1, decision);
  }
  log(`build (${mode}): data in ${built.dataFile}, site in ${built.outDir}/`);
  if (mode === 'preview') {
    log(
      'verify: skipped for a preview. A preview holds drafts and temp values by design. Never deploy it.',
    );
    return done(0, decision);
  }

  return finishVerify(checked);

  // --- verify (shared by `publish` and `verify`) -----------------------------------------------
  function finishVerify(source: CheckOutcome): PipelineResult {
    stages.push('verify');
    const exceptions = blocksNamed(source.set, 'site-settings').flatMap(({ block }) =>
      block.reviewedNumberExceptions.map((exception) => exception.text),
    );
    const verified = verifyOutput({
      outDir: join(root, 'out'),
      releaseMode: decision.releaseMode,
      numberExceptions: exceptions,
      leaks: leakTargetsOf(source.set),
    });
    all.push(...verified.findings);
    report('verify (out/)', verified.findings);
    if (verified.weight) {
      log(
        `  Home's first visit, about ${(verified.weight.bytes / 1000).toFixed(0)} kB compressed (${verified.weight.files.length} files).`,
      );
    }
    if (errorsOf(all).length > 0) {
      // A failed output is never left where something could deploy it.
      cleanPublicOutputs(root);
      log(`${command}: the output failed verification, and out/ was removed. ${summary(all)}.`);
      return done(1, decision);
    }
    log(`${command}: done. ${summary(all)}${nonBlockingNote()}.`);
    return done(0, decision);
  }
}
