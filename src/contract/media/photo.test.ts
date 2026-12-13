import { describe, expect, it } from 'vitest';
import { photoSchema } from './photo';

describe('photo reference (D-152)', () => {
  it('needs a URL and alt text', () => {
    expect(
      photoSchema.safeParse({ url: 'https://example.com/a.jpg', alt: 'A photo.' }).success,
    ).toBe(true);
    expect(photoSchema.safeParse({ alt: 'A photo.' }).success).toBe(false);
    expect(photoSchema.safeParse({ url: '', alt: 'A photo.' }).success).toBe(false);
  });

  it('rejects a non-decorative photo with missing or blank alt text', () => {
    expect(photoSchema.safeParse({ url: 'https://example.com/a.jpg' }).success).toBe(false);
    expect(photoSchema.safeParse({ url: 'https://example.com/a.jpg', alt: '  ' }).success).toBe(
      false,
    );
    expect(
      photoSchema.safeParse({ url: 'https://example.com/a.jpg', decorative: false }).success,
    ).toBe(false);
  });

  it('lets a decorative photo go without alt text, and takes an optional caption', () => {
    const result = photoSchema.safeParse({
      url: 'https://example.com/a.jpg',
      decorative: true,
      caption: 'A caption.',
    });
    expect(result.success).toBe(true);
    expect(result.data?.decorative).toBe(true);
  });

  it('defaults decorative to false and rejects other fields', () => {
    expect(photoSchema.parse({ url: 'https://example.com/a.jpg', alt: 'x' }).decorative).toBe(
      false,
    );
    expect(
      photoSchema.safeParse({ url: 'https://example.com/a.jpg', alt: 'x', width: 100 }).success,
    ).toBe(false);
  });

  it('does not check the URL itself yet: syntax, HTTPS and sharing-page rules belong to T3', () => {
    expect(photoSchema.safeParse({ url: 'http://example.com/a.jpg', alt: 'x' }).success).toBe(true);
  });
});
