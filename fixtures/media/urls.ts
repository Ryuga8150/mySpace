/**
 * Example photo addresses for tests and for pages built before real content exists (T6, T7).
 * SYNTHETIC: `example.com` is reserved for documentation and testing; nothing here is ever fetched
 * (D-152). Plain values only, so a test can import this file without touching the content contract.
 */
const BASE = 'https://example.com/sample-media';

export const EXAMPLE_PHOTOS = {
  hero: `${BASE}/hero.jpg`,
  cover: `${BASE}/cover.jpg`,
  previewCard: `${BASE}/preview-card.jpg`,
  diagram: `${BASE}/diagram.png`,
  /** The nth photo of a gallery, counting from 1. */
  photo: (n: number): string => `${BASE}/photo-${n}.jpg`,
} as const;

/** Addresses a published photo must not use, with the rule that rejects each. */
export const BAD_URLS = {
  'MEDIA-URL-SYNTAX': [
    '/sample-media/a.jpg',
    '//example.com/sample-media/a.jpg',
    'not a web address',
  ],
  'MEDIA-URL-HTTPS': [
    'http://example.com/sample-media/a.jpg',
    'data:image/png;base64,AAAA',
    'file:///sample-media/a.jpg',
  ],
  'MEDIA-SHARING-PAGE': [
    'https://drive.google.com/file/d/sample-id/view',
    'https://photos.app.goo.gl/sample',
    'https://www.dropbox.com/s/sample/a.jpg?dl=0',
  ],
} as const;
