import { describe, expect, it } from 'vitest';
import { parseContentFile } from './parse-file.ts';

const ROLE = `---
type: role
id: sample-role
title: T
company: C
summary: S
place: P
date: { start: "2024", end: now }
state: draft
---
`;

function codes(source: string): string[] {
  return parseContentFile(source, 'x.md').diagnostics.map((d) => d.code);
}

describe('parsing content files', () => {
  it('needs front matter, valid YAML and a declared kind', () => {
    expect(codes('just text')).toEqual(['FORMAT-FRONT-MATTER']);
    expect(codes('---\nid: [unclosed\n---\n')).toEqual(['FORMAT-FRONT-MATTER']);
    expect(codes('---\na: 1\na: 2\n---\n')).toEqual(['FORMAT-FRONT-MATTER']); // duplicate key
    expect(codes('---\n- a\n- b\n---\n')).toEqual(['FORMAT-FRONT-MATTER']);
    expect(codes('---\nid: x\n---\n')).toEqual(['FORMAT-UNKNOWN-TYPE']);
    expect(codes('---\ntype: role\nblock: hero\n---\n')).toEqual(['FORMAT-UNKNOWN-TYPE']);
  });

  it('rejects types that cannot be a file of their own', () => {
    expect(codes('---\ntype: ticket\n---\n')).toEqual(['FORMAT-UNKNOWN-TYPE']);
    expect(codes('---\ntype: build-log-entry\n---\n')).toEqual(['FORMAT-UNKNOWN-TYPE']);
    expect(codes('---\ncollection: notes\n---\n')).toEqual(['FORMAT-UNKNOWN-TYPE']);
    expect(codes('---\nblock: sidebar\n---\n')).toEqual(['FORMAT-UNKNOWN-TYPE']);
  });

  it('reads a role with no body', () => {
    const parsed = parseContentFile(ROLE, 'role.md');
    expect(parsed.kind).toBe('entry');
    expect(parsed.name).toBe('role');
    expect(parsed.diagnostics).toEqual([]);
  });

  it('reports text in a file that has no body sections', () => {
    expect(codes(`${ROLE}\nSome stray text.\n`)).toEqual(['FORMAT-UNEXPECTED-CONTENT']);
    expect(codes('---\nblock: hero\n---\n\nStray.\n')).toEqual(['FORMAT-UNEXPECTED-CONTENT']);
    expect(codes('---\ncollection: moments\nitems: []\n---\n\nStray.\n')).toEqual([
      'FORMAT-UNEXPECTED-CONTENT',
    ]);
  });

  it('reads prose from headings on the syntax tree, ignoring headings inside code fences', () => {
    const source = `---
type: trip
---

## Story

Before the fence.

\`\`\`
## Not a heading
:::build-log
\`\`\`

After the fence.
`;
    const parsed = parseContentFile(source, 'trip.md');
    expect(parsed.diagnostics).toEqual([]);
    expect(parsed.data?.['story']).toBe(
      'Before the fence.\n\n```\n## Not a heading\n:::build-log\n```\n\nAfter the fence.',
    );
  });

  it('matches headings ignoring case and curly apostrophes', () => {
    const source = `---\ntype: case-study\n---\n\n## what I’d do differently\n\nx\n`;
    const parsed = parseContentFile(source, 'cs.md');
    expect(parsed.diagnostics).toEqual([]);
    expect(parsed.data?.['whatIdDoDifferently']).toBe('x');
  });

  it('reports unknown and repeated headings, text before the first heading and clashes with front matter', () => {
    expect(codes('---\ntype: trip\n---\n\n## Diary\n\nx\n')).toEqual(['FORMAT-UNKNOWN-SECTION']);
    expect(codes('---\ntype: trip\n---\n\n## Story\n\nx\n\n## Story\n\ny\n')).toEqual([
      'FORMAT-DUPLICATE-SECTION',
    ]);
    expect(codes('---\ntype: trip\n---\n\nIntro text.\n\n## Story\n\nx\n')).toEqual([
      'FORMAT-UNEXPECTED-CONTENT',
    ]);
    expect(codes('---\ntype: trip\nstory: in front matter\n---\n\n## Story\n\nx\n')).toEqual([
      'FORMAT-DUPLICATE-FIELD',
    ]);
  });

  it('ignores HTML comments in the body', () => {
    const parsed = parseContentFile(
      '---\ntype: trip\n---\n\n<!-- a note -->\n\n## Story\n\n<!-- another -->\n\nReal text.\n',
      't.md',
    );
    expect(parsed.diagnostics).toEqual([]);
    expect(parsed.data?.['story']).toBe('Real text.');
  });

  it('reads build-log entries only under a project\'s "Build log" section', () => {
    const block = (id: string) =>
      `:::build-log\n\`\`\`yaml\nid: ${id}\ndate: "2024-04-12"\nstate: draft\n\`\`\`\n\n### What changed\n\nChanged.\n\n### What's next\n\nNext.\n:::\n`;
    const ok = parseContentFile(
      `---\ntype: project\n---\n\n## Build log\n\n${block('sample-a')}\n${block('sample-b')}`,
      'p.md',
    );
    expect(ok.diagnostics).toEqual([]);
    const log = ok.data?.['buildLog'] as Record<string, unknown>[];
    expect(log).toHaveLength(2);
    expect(log[0]).toMatchObject({
      type: 'build-log-entry',
      id: 'sample-a',
      changed: 'Changed.',
      next: 'Next.',
    });

    // In a prose section, or in a file that has no build log, the entry is an error.
    expect(codes(`---\ntype: project\n---\n\n## Lessons\n\n${block('sample-a')}`)).toEqual([
      'FORMAT-UNKNOWN-DIRECTIVE',
    ]);
    expect(codes(`---\ntype: trip\n---\n\n## Build log\n\n${block('sample-a')}`)).toEqual([
      'FORMAT-UNKNOWN-SECTION',
    ]);
  });

  it('reports a malformed build-log entry', () => {
    const noYaml = ':::build-log\n### What changed\n\nx\n:::\n';
    expect(codes(`---\ntype: project\n---\n\n## Build log\n\n${noYaml}`)).toEqual([
      'FORMAT-BUILD-LOG',
    ]);
    const other = ':::gallery\nx\n:::\n';
    expect(codes(`---\ntype: project\n---\n\n## Build log\n\n${other}`)).toEqual([
      'FORMAT-BUILD-LOG',
    ]);
    const badYaml = ':::build-log\n```yaml\nid: [oops\n```\n:::\n';
    expect(codes(`---\ntype: project\n---\n\n## Build log\n\n${badYaml}`)).toContain(
      'FORMAT-BUILD-LOG',
    );
  });

  it('adds the item type to collection items', () => {
    const parsed = parseContentFile(
      '---\ncollection: moments\nitems:\n  - id: sample-m\n---\n',
      'm.md',
    );
    expect(parsed.data?.['items']).toEqual([{ type: 'moment', id: 'sample-m' }]);
  });
});
