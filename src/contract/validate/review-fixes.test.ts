import { describe, expect, it } from 'vitest';
import { expectedTicketId, ticketIdMatchesNumber } from '../entries/ticket.ts';
import { codes, validateSource } from '../test-support/fixtures.ts';

const ROLE = (date: string, extra = '') =>
  `---\ntype: role\nid: sample-r\ntitle: T\ncompany: C\nsummary: S\nplace: P\n${date}state: draft\n${extra}---\n`;
const RANGE = 'date:\n  start: "2024-06"\n  end: now\n';

describe('blank YAML values count as missing (review finding 2)', () => {
  it('reports a blank required field as STRUCT-REQUIRED-FIELD with a plain message', () => {
    const source = ROLE(RANGE).replace('company: C', 'company:');
    const result = validateSource(source);
    expect(result.diagnostics.map((d) => [d.code, d.path.join('.')])).toEqual([
      ['STRUCT-REQUIRED-FIELD', 'company'],
    ]);
    expect(result.diagnostics[0]?.message).not.toContain('Invalid input');
    expect(codes(validateSource(source.replace('company:', 'company: null')))).toEqual([
      'STRUCT-REQUIRED-FIELD',
    ]);
  });

  it('reports a blank nested required field too', () => {
    const result = validateSource(ROLE('date:\n  start: "2024-06"\n  end:\n'));
    expect(result.diagnostics.map((d) => [d.code, d.path.join('.')])).toEqual([
      ['STRUCT-REQUIRED-FIELD', 'date.end'],
    ]);
  });

  it('treats a blank collection field as empty', () => {
    const result = validateSource(ROLE(RANGE, 'skills:\ntags: null\n'));
    expect(result.diagnostics).toEqual([]);
  });
});

describe('"not used" fields need a value to be an error (review finding 3)', () => {
  it('lets a blank or null "not used" field pass', () => {
    expect(validateSource(ROLE(RANGE, 'cover:\n')).diagnostics).toEqual([]);
    expect(validateSource(ROLE(RANGE, 'cover: null\n')).diagnostics).toEqual([]);
  });

  it('still reports one that has a value', () => {
    const cover = 'cover:\n  url: https://example.com/c.jpg\n  alt: C.\n';
    expect(codes(validateSource(ROLE(RANGE, cover)))).toEqual(['STRUCT-NOT-USED-FIELD']);
  });
});

describe('dates are reported once (review finding 4)', () => {
  const project = (date: string) =>
    `---\ntype: project\nid: sample-p\ntitle: T\nsummary: S\ndate:${date}\nstate: draft\nstatus: final-cut\n---\n\n## Why I built it\n\nW.\n\n## Lessons\n\nL.\n`;

  it('reports an unquoted year once, in a role range and in a project range', () => {
    const role = validateSource(ROLE('date:\n  start: 2021\n  end: now\n'));
    expect(role.diagnostics.map((d) => [d.code, d.path.join('.')])).toEqual([
      ['STRUCT-DATE-INVALID', 'date.start'],
    ]);
    const inProject = validateSource(project('\n  start: 2021\n  end: now'));
    expect(inProject.diagnostics.map((d) => [d.code, d.path.join('.')])).toEqual([
      ['STRUCT-DATE-INVALID', 'date.start'],
    ]);
    expect(inProject.diagnostics[0]?.message).toContain('in quotes');
  });

  it('reports an unquoted project year, and a badly written date, once', () => {
    expect(codes(validateSource(project(' 2021')))).toEqual(['STRUCT-DATE-INVALID']);
    expect(codes(validateSource(project(' "soon"')))).toEqual(['STRUCT-DATE-INVALID']);
    expect(codes(validateSource(ROLE('date:\n  start: "2024-06"\n  end: "oops"\n')))).toEqual([
      'STRUCT-DATE-INVALID',
    ]);
  });

  it('keeps the calendar check for well-shaped dates', () => {
    expect(codes(validateSource(project(' "2024-02-30"')))).toEqual(['STRUCT-DATE-INVALID']);
  });
});

describe('ticket IDs (owner decision C)', () => {
  const tickets = (id: string, number: number) =>
    `---\ncollection: tickets\nitems:\n  - { id: ${id}, number: ${number}, title: T, summary: S, state: draft, quest: main, status: open, priority: low }\n---\n`;

  it('writes the number with at least two digits', () => {
    expect(expectedTicketId(7)).toBe('ticket-07');
    expect(expectedTicketId(12)).toBe('ticket-12');
    expect(expectedTicketId(123)).toBe('ticket-123');
  });

  it('accepts ticket-NN, and sample-ticket-NN in fixtures', () => {
    expect(ticketIdMatchesNumber('ticket-07', 7)).toBe(true);
    expect(ticketIdMatchesNumber('sample-ticket-07', 7)).toBe(true);
    expect(validateSource(tickets('ticket-07', 7)).diagnostics).toEqual([]);
    expect(validateSource(tickets('ticket-123', 123)).diagnostics).toEqual([]);
    expect(validateSource(tickets('sample-ticket-01', 1)).diagnostics).toEqual([]);
  });

  it('reports an ID that is the wrong shape or disagrees with the number as FORMAT-TICKET-ID', () => {
    for (const [id, number] of [
      ['ticket-07', 8],
      ['ticket-7', 7],
      ['ticket-007', 7],
      ['sample-ticket-1', 1],
      ['other-07', 7],
      ['sample-sample-ticket-07', 7],
    ] as const) {
      const result = validateSource(tickets(id, number));
      expect(codes(result), id).toEqual(['FORMAT-TICKET-ID']);
      expect(result.diagnostics[0]?.path.join('.')).toBe('items.0.id');
    }
  });
});

describe('headings in an entry body (review findings 5 and 6)', () => {
  const TRIP_HEAD = '---\ntype: trip\n---\n\n';
  const diags = (source: string) =>
    validateSource(source).diagnostics.filter(
      (d) => d.code.startsWith('FORMAT-') && d.code !== 'FORMAT-UNKNOWN-FIELD',
    );

  it('gives a clear message for a "#" heading, before or inside a section', () => {
    const before = diags(`${TRIP_HEAD}# My trip\n\n## Story\n\nx\n`);
    expect(before.map((d) => d.code)).toEqual(['FORMAT-UNEXPECTED-CONTENT']);
    expect(before[0]?.message).toContain('# My trip');
    expect(before[0]?.message).toContain('front matter');
    const inside = diags(`${TRIP_HEAD}## Story\n\nx\n\n# Another\n\ny\n`);
    expect(inside.map((d) => d.code)).toEqual(['FORMAT-UNEXPECTED-CONTENT']);
  });

  it('gives a clear message for a "###" heading outside any section, but keeps it as prose inside one', () => {
    const outside = diags(`${TRIP_HEAD}### Orphan\n\ntext\n\n## Story\n\nx\n`);
    expect(outside.map((d) => d.code)).toContain('FORMAT-UNEXPECTED-CONTENT');
    expect(outside.some((d) => d.message.includes('### Orphan'))).toBe(true);
    const inside = validateSource(`${TRIP_HEAD}## Story\n\nx\n\n### Sub heading\n\ny\n`);
    expect(inside.diagnostics.some((d) => d.code === 'FORMAT-UNEXPECTED-CONTENT')).toBe(false);
  });

  const LOG = (body: string) =>
    `---\ntype: project\nid: sample-p\ntitle: T\nsummary: S\ndate: "2024"\nstate: draft\nstatus: final-cut\n---\n\n## Why I built it\n\nW.\n\n## Lessons\n\nL.\n\n## Build log\n\n:::build-log\n\`\`\`yaml\nid: sample-p-log-2024-04-12\ndate: "2024-04-12"\nstate: draft\n\`\`\`\n\n${body}\n:::\n`;

  it('lets a build-log entry use #### and deeper headings as part of its prose', () => {
    const result = validateSource(
      LOG(
        "### What changed\n\nIntro.\n\n#### Details\n\nMore.\n\n##### Deeper\n\nEven more.\n\n### What's next\n\nNext.\n",
      ),
    );
    expect(result.diagnostics).toEqual([]);
    const project = result.records[0];
    const log =
      project && 'type' in project && project.type === 'project' ? project.buildLog[0] : undefined;
    expect(log?.changed).toBe('Intro.\n\n#### Details\n\nMore.\n\n##### Deeper\n\nEven more.');
    expect(log?.next).toBe('Next.');
  });

  it('reports a build-log heading above level 3, and text outside the two sections', () => {
    expect(codes(validateSource(LOG('## What changed\n\nx\n')))).toContain('FORMAT-BUILD-LOG');
    expect(codes(validateSource(LOG('Loose text.\n\n### What changed\n\nx\n')))).toEqual([
      'FORMAT-UNEXPECTED-CONTENT',
    ]);
    expect(codes(validateSource(LOG('### Notes\n\nx\n')))).toContain('FORMAT-UNKNOWN-SECTION');
  });
});

describe('wording (review finding 7)', () => {
  it('calls a :::build-log an entry, not a block, in its messages', () => {
    const source = '---\ntype: project\n---\n\n## Lessons\n\n:::gallery\nx\n:::\n';
    const message = validateSource(source).diagnostics.find(
      (d) => d.code === 'FORMAT-UNKNOWN-DIRECTIVE',
    )?.message;
    expect(message).toContain('build-log entry');
    expect(message).not.toMatch(/block/i);
    const noYaml =
      '---\ntype: project\n---\n\n## Build log\n\n:::build-log\n### What changed\n\nx\n:::\n';
    const logMessage = validateSource(noYaml).diagnostics.find(
      (d) => d.code === 'FORMAT-BUILD-LOG',
    )?.message;
    expect(logMessage).toContain('build-log entry');
  });
});
