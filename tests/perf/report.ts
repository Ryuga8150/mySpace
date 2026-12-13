import { BUDGET_BYTES, type Hop, type Measurement } from './measure.ts';

/** Plain-text report of one NFR-PERF-02 measurement (evaluation.md §6: totals by category, prefetches, lists). */

const kb = (bytes: number) => `${(bytes / 1000).toFixed(1)} kB`;
const pad = (text: string, width: number) => text.padEnd(width);
const path = (url: string) => {
  const parsed = new URL(url);
  return `${parsed.pathname}${parsed.search ? '?…' : ''}`;
};

function hopLine(hop: Hop): string {
  const status = hop.failed ? `FAILED ${hop.failureText ?? ''}` : String(hop.status ?? '-');
  const flags = [hop.kind === 'redirect' ? 'redirect' : '', hop.fromCache ? 'cached' : ''].filter(
    Boolean,
  );
  return `  ${pad(`${hop.method} ${path(hop.url)}`, 64)} ${pad(hop.resourceType, 10)} ${pad(status, 8)} ${String(hop.bytes).padStart(8)} B ${flags.join(' ')}`;
}

export function formatMeasurement(m: Measurement): string {
  const lines: string[] = [];
  lines.push(
    `NFR-PERF-02 · ${m.url} · ${m.viewport.width} px wide · window ${(m.windowMs / 1000).toFixed(1)} s (load at ${(m.loadAt / 1000).toFixed(1)} s${
      m.prefetchesDoneAt === undefined
        ? ''
        : `, prefetches done at ${(m.prefetchesDoneAt / 1000).toFixed(1)} s`
    }, then quiet)`,
  );
  lines.push(
    `  TOTAL ${m.totalBytes} B (${kb(m.totalBytes)}) against the ${kb(BUDGET_BYTES)} target: ${m.budget.over ? 'OVER (advisory only)' : 'within'}`,
  );
  lines.push('  By category:');
  for (const [name, bytes] of Object.entries(m.byCategory)) {
    if (bytes > 0 || name === 'prefetch')
      lines.push(`    ${pad(name, 12)} ${String(bytes).padStart(8)} B`);
  }
  if (Object.keys(m.prefetchBytes).length > 0) {
    lines.push('  The four section prefetches:');
    for (const [route, bytes] of Object.entries(m.prefetchBytes)) {
      lines.push(`    ${pad(route, 14)} ${String(bytes).padStart(8)} B`);
    }
  }
  lines.push(`  Hops counted (${m.hops.length}):`);
  for (const hop of m.hops) lines.push(hopLine(hop));
  if (m.redirects.length > 0)
    lines.push(`  Redirect hops counted once each: ${m.redirects.length}`);
  lines.push(
    m.cached.length === 0
      ? '  Cached responses: none (as expected with an empty cache)'
      : `  Cached responses (counted as 0 B; with an empty cache each is unexpected): ${m.cached.map((h) => path(h.url)).join(', ')}`,
  );
  lines.push(
    m.failed.length === 0
      ? '  Failed requests: none'
      : `  Failed requests (included in the total): ${m.failed.map((h) => `${path(h.url)} (${h.failed ? h.failureText : h.status})`).join(', ')}`,
  );
  lines.push(
    m.lookAhead.length === 0
      ? '  Look-ahead images (excluded): none'
      : `  Look-ahead images (excluded, ${m.lookAhead.reduce((sum, h) => sum + h.bytes, 0)} B): ${m.lookAhead.map((h) => path(h.url)).join(', ')}`,
  );
  if (m.ignoredAfterWindow.length > 0) {
    lines.push(
      `  Started after the window (ignored): ${m.ignoredAfterWindow.map((h) => path(h.url)).join(', ')}`,
    );
  }
  lines.push(
    '  Diagnostic, no threshold (Resource Timing encodedBodySize vs the sum of CDP dataReceived, final hops):',
  );
  const differing = m.resourceTiming.filter(
    (row) => row.difference !== undefined && row.difference !== 0,
  );
  lines.push(
    `    ${m.resourceTiming.length} final hops compared, ${differing.length} differ${
      differing.length === 0
        ? ''
        : `: ${differing.map((row) => `${path(row.url)} (${row.difference} B)`).join(', ')}`
    }`,
  );
  lines.push(`  ${m.budget.note}`);
  return lines.join('\n');
}
