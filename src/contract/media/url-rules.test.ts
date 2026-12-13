import { describe, expect, it } from 'vitest';
import { validateSource } from '../test-support/fixtures';
import { checkPhotoUrl } from './url-rules';
import { SHARING_PAGES, sharingPageOf } from './sharing-pages';

describe('checkPhotoUrl: syntax, HTTPS and sharing pages by text alone (D-152)', () => {
  const verdicts = (urls: readonly string[]) => urls.map(checkPhotoUrl);

  it('passes direct https image addresses on any host (no allow-list)', () => {
    expect(
      verdicts([
        'https://example.com/a.jpg',
        'https://img.example.com:8443/a/b.webp?w=800#top',
        'HTTPS://EXAMPLE.COM/A.JPG',
        'https://lh3.googleusercontent.com/abc=w800',
        'https://drive.google.com/uc?export=view&id=sample',
        'https://dl.dropboxusercontent.com/s/sample/a.jpg',
      ]),
    ).toEqual(Array(6).fill('ok'));
  });

  it('flags text that is not an absolute address as MEDIA-URL-SYNTAX', () => {
    expect(
      verdicts([
        'not a web address',
        '/media/a.jpg',
        'media/a.jpg',
        './a.jpg',
        '//example.com/a.jpg',
        'example.com/a.jpg',
        'https:///a.jpg',
        'https://',
        'https:example.com/a.jpg',
        'https:\\\\example.com\\a.jpg',
        ' https://example.com/a.jpg',
        'https://example.com/a b.jpg',
        'https://user:pass@example.com/a.jpg',
        'https://user@example.com/a.jpg',
        'https://:pass@example.com/a.jpg',
      ]),
    ).toEqual(Array(15).fill('MEDIA-URL-SYNTAX'));
  });

  it('flags every other scheme as MEDIA-URL-HTTPS, whatever follows it', () => {
    expect(
      verdicts([
        'http://example.com/a.jpg',
        'HTTP://example.com/a.jpg',
        'javascript:alert(1)',
        'data:image/png;base64,AAAA',
        'file:///a.jpg',
        'blob:https://example.com/0000',
        'ftp://example.com/a.jpg',
        'mailto:someone@example.com',
      ]),
    ).toEqual(Array(8).fill('MEDIA-URL-HTTPS'));
  });

  it('flags the listed sharing pages as MEDIA-SHARING-PAGE', () => {
    expect(
      verdicts([
        'https://drive.google.com/file/d/sample/view',
        'https://drive.google.com/open?id=sample',
        'https://drive.google.com/drive/folders/sample',
        'https://docs.google.com/document/d/sample/edit',
        'https://photos.google.com/share/sample',
        'https://photos.google.com/album/sample',
        'https://photos.app.goo.gl/sample',
        'https://www.dropbox.com/s/sample/a.jpg',
        'https://www.dropbox.com/s/sample/a.jpg?dl=0',
        'https://www.dropbox.com/scl/fi/sample/a.jpg?rlkey=x&dl=0',
        'https://www.dropbox.com/scl/fo/sample/folder',
        'https://www.dropbox.com/sh/sample/folder?raw=1',
        'https://1drv.ms/i/sample',
        'https://onedrive.live.com/?id=sample',
        'https://www.icloud.com/sharedalbum/#sample',
        'https://share.icloud.com/photos/sample',
      ]),
    ).toEqual(Array(16).fill('MEDIA-SHARING-PAGE'));
  });

  it('lets a Dropbox file link through only with raw=1 or dl=1', () => {
    expect(
      verdicts([
        'https://www.dropbox.com/s/sample/a.jpg?raw=1',
        'https://www.dropbox.com/s/sample/a.jpg?dl=1',
        'https://www.dropbox.com/scl/fi/sample/a.jpg?rlkey=x&raw=1',
        'https://dropbox.com/scl/fi/sample/a.jpg?dl=1',
      ]),
    ).toEqual(Array(4).fill('ok'));
  });

  it('does not judge an empty or blank value: that is a missing field', () => {
    expect(verdicts(['', '   '])).toEqual(['ok', 'ok']);
  });

  it('keeps the patterns in one documented list, naming each service once', () => {
    const services = SHARING_PAGES.map((p) => p.service);
    expect(new Set(services).size).toBe(services.length);
    expect(services).toEqual([
      'Google Drive',
      'Google Docs',
      'Google Photos',
      'Dropbox',
      'OneDrive',
      'iCloud shared albums',
    ]);
    expect(sharingPageOf(new URL('https://photos.app.goo.gl/sample'))).toBe('Google Photos');
    expect(sharingPageOf(new URL('https://example.com/a.jpg'))).toBeUndefined();
  });

  it('is deterministic and needs no network: it only reads the text', () => {
    const before = globalThis.fetch;
    globalThis.fetch = (() => {
      throw new Error('network access in a media URL test');
    }) as typeof fetch;
    try {
      expect(checkPhotoUrl('https://drive.google.com/file/d/x/view')).toBe('MEDIA-SHARING-PAGE');
    } finally {
      globalThis.fetch = before;
    }
  });
});

describe('media URL rules apply to published records only (the SAFE-ALT-TEXT reading)', () => {
  const trip = (state: string, cover: string, photo = 'https://example.com/b.jpg') =>
    `---\ntype: trip\nid: sample-trip\ntitle: T\nsummary: S\ndate: { start: "2025-09-03", end: "2025-09-11" }\nstate: ${state}\ncover: { url: "${cover}", alt: "A." }\nplaces: [{ name: N, country: C }]\nphotos: [{ url: "${photo}", alt: "B." }]\n---\n\n## Story\n\nA story.\n`;
  const where = (source: string) =>
    validateSource(source).diagnostics.map((d) => [d.code, d.path.join('.')]);

  it('lets a draft hold a placeholder or unsafe address, but not a published entry', () => {
    for (const bad of ['/placeholder.jpg', 'http://example.com/a.jpg', 'https://1drv.ms/i/x']) {
      expect(validateSource(trip('draft', bad)).diagnostics, bad).toEqual([]);
      expect(validateSource(trip('published', bad)).ok, bad).toBe(false);
    }
  });

  it('reports each bad address in its own place, with the rule that fits it', () => {
    expect(
      where(trip('published', '/cover.jpg', 'https://drive.google.com/file/d/x/view')),
    ).toEqual([
      ['MEDIA-URL-SYNTAX', 'cover.url'],
      ['MEDIA-SHARING-PAGE', 'photos.0.url'],
    ]);
    expect(where(trip('published', 'http://example.com/a.jpg'))).toEqual([
      ['MEDIA-URL-HTTPS', 'cover.url'],
    ]);
  });

  it('reports a missing alt text and a bad address in the same photo separately', () => {
    const source = trip('published', 'http://example.com/a.jpg').replace(', alt: "A."', '');
    expect(where(source)).toEqual([
      ['SAFE-ALT-TEXT', 'cover.alt'],
      ['MEDIA-URL-HTTPS', 'cover.url'],
    ]);
  });

  it('judges a nested build-log entry by its own state, not its project', () => {
    const project = (projectState: string, logState: string) =>
      `---\ntype: project\nid: sample-p\ntitle: T\nsummary: S\ndate: "2024"\nstate: ${projectState}\nstatus: final-cut\ncover: { url: "https://example.com/c.jpg", alt: "C." }\n---\n\n## Why I built it\n\nW.\n\n## Lessons\n\nL.\n\n## Build log\n\n:::build-log\n\`\`\`yaml\nid: sample-p-log-2024-04-12\ndate: "2024-04-12"\nstate: ${logState}\nphotos:\n  - url: http://example.com/l.jpg\n    alt: L.\n\`\`\`\n\n### What changed\n\nC.\n:::\n`;
    expect(where(project('published', 'draft'))).toEqual([]);
    expect(where(project('draft', 'published'))).toEqual([
      ['MEDIA-URL-HTTPS', 'buildLog.0.photos.0.url'],
    ]);
  });

  it('applies to blocks, which are always published, and to a case study diagram', () => {
    const hero =
      '---\nblock: hero\nidentityLine: I\nphoto:\n  url: "https://1drv.ms/i/x"\n  alt: H.\n---\n';
    expect(where(hero)).toEqual([['MEDIA-SHARING-PAGE', 'photo.url']]);
    const study = (state: string) =>
      `---\ntype: case-study\nid: sample-cs\ntitle: T\nrole: sample-role\nsummary: S\noutcome: O\nstate: ${state}\ndiagram:\n  url: "diagram.png"\n  description: D.\n---\n\n## Problem\n\nP.\n\n## My part\n\nM.\n\n## Constraints and trade-offs\n\n- C.\n\n## Outcome detail\n\nO.\n\n## What I'd do differently\n\nD.\n`;
    expect(where(study('published'))).toEqual([['MEDIA-URL-SYNTAX', 'diagram.url']]);
    expect(where(study('draft'))).toEqual([]);
  });

  it('reports a credentials-in-URL address as a syntax error', () => {
    expect(where(trip('published', 'https://user:pass@example.com/a.jpg'))).toEqual([
      ['MEDIA-URL-SYNTAX', 'cover.url'],
    ]);
  });

  it('leaves a blank address to the required-field rule alone', () => {
    expect(where(trip('published', '')).map(([code]) => code)).toEqual(['STRUCT-REQUIRED-FIELD']);
  });
});
