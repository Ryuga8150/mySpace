import { describe, expect, it } from 'vitest';
import { validateSource } from '../test-support/fixtures.ts';
import { hasAltOrIsDecorative } from './alt-text.ts';
import { photoSchema } from './photo.ts';

describe('photo reference (D-152)', () => {
  it('needs a URL', () => {
    expect(
      photoSchema.safeParse({ url: 'https://example.com/a.jpg', alt: 'A photo.' }).success,
    ).toBe(true);
    expect(photoSchema.safeParse({ alt: 'A photo.' }).success).toBe(false);
    expect(photoSchema.safeParse({ url: '', alt: 'A photo.' }).success).toBe(false);
  });

  it('leaves alt text optional at the field level, so a draft can omit it', () => {
    expect(photoSchema.safeParse({ url: 'https://example.com/a.jpg' }).success).toBe(true);
  });

  it('takes a decorative flag and an optional caption, and defaults decorative to false', () => {
    const result = photoSchema.parse({
      url: 'https://example.com/a.jpg',
      decorative: true,
      caption: 'C.',
    });
    expect(result.decorative).toBe(true);
    expect(photoSchema.parse({ url: 'https://example.com/a.jpg', alt: 'x' }).decorative).toBe(
      false,
    );
  });

  it('rejects other fields', () => {
    expect(
      photoSchema.safeParse({ url: 'https://example.com/a.jpg', alt: 'x', width: 100 }).success,
    ).toBe(false);
  });

  it('leaves the URL rules to the record that holds the photo: they apply to published photos only (url-rules.ts)', () => {
    expect(photoSchema.safeParse({ url: 'http://example.com/a.jpg', alt: 'x' }).success).toBe(true);
  });

  it('tells which photos satisfy SAFE-ALT-TEXT', () => {
    const photo = (extra: object) =>
      photoSchema.parse({ url: 'https://example.com/a.jpg', ...extra });
    expect(hasAltOrIsDecorative(photo({ alt: 'A.' }))).toBe(true);
    expect(hasAltOrIsDecorative(photo({ decorative: true }))).toBe(true);
    expect(hasAltOrIsDecorative(photo({}))).toBe(false);
    expect(hasAltOrIsDecorative(photo({ alt: '  ' }))).toBe(false);
  });
});

describe('SAFE-ALT-TEXT applies to published records only (content-model.md §7)', () => {
  const PHOTO = 'photos: [{ url: "https://example.com/b.jpg" }]';
  const trip = (
    state: string,
    photos = PHOTO,
    cover = 'cover: { url: "https://example.com/a.jpg", alt: "A." }',
  ) =>
    `---\ntype: trip\nid: sample-trip\ntitle: T\nsummary: S\ndate: { start: "2025-09-03", end: "2025-09-11" }\nstate: ${state}\n${cover}\nplaces: [{ name: N, country: C }]\nfieldNotes: [n]\n${photos}\n---\n\n## Story\n\nA story.\n`;

  it('lets a draft omit alt text, but not a published entry', () => {
    expect(validateSource(trip('draft')).diagnostics).toEqual([]);
    const published = validateSource(trip('published'));
    expect(published.diagnostics.map((d) => [d.code, d.path.join('.')])).toEqual([
      ['SAFE-ALT-TEXT', 'photos.0.alt'],
    ]);
  });

  it('accepts a published photo that is decorative or has alt text, and judges each photo by its place', () => {
    const photos =
      'photos: [{ url: "https://example.com/b.jpg", decorative: true }, { url: "https://example.com/c.jpg", alt: "C." }]';
    expect(validateSource(trip('published', photos)).diagnostics).toEqual([]);
    const cover = 'cover: { url: "https://example.com/a.jpg" }';
    const result = validateSource(trip('published', photos, cover));
    expect(result.diagnostics.map((d) => d.path.join('.'))).toEqual(['cover.alt']);
  });

  it("judges a nested build-log entry by its own state, not its project's", () => {
    const project = (projectState: string, logState: string) =>
      `---\ntype: project\nid: sample-p\ntitle: T\nsummary: S\ndate: "2024"\nstate: ${projectState}\nstatus: final-cut\n---\n\n## Why I built it\n\nW.\n\n## Lessons\n\nL.\n\n## Build log\n\n:::build-log\n\`\`\`yaml\nid: sample-p-log-2024-04-12\ndate: "2024-04-12"\nstate: ${logState}\nphotos:\n  - url: https://example.com/l.jpg\n\`\`\`\n\n### What changed\n\nC.\n:::\n`;
    const draftLog = validateSource(project('published', 'draft'));
    expect(draftLog.diagnostics.map((d) => d.code)).toEqual(['WARN-PROJECT-NO-COVER']);
    const publishedLog = validateSource(project('draft', 'published'));
    expect(publishedLog.diagnostics.map((d) => [d.code, d.path.join('.')])).toEqual([
      ['SAFE-ALT-TEXT', 'buildLog.0.photos.0.alt'],
    ]);
  });

  it('applies to blocks, which are always published', () => {
    const hero =
      '---\nblock: hero\nidentityLine: I\nphoto:\n  url: https://example.com/h.jpg\n---\n';
    expect(validateSource(hero).diagnostics.map((d) => d.code)).toEqual(['SAFE-ALT-TEXT']);
    expect(
      validateSource(hero.replace('  url:', '  decorative: true\n  url:')).diagnostics,
    ).toEqual([]);
  });
});
