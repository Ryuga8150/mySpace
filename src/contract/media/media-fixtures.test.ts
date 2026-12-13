import { describe, expect, it } from 'vitest';
import { checkPhotoUrl } from '@/contract/media';
import { BAD_URLS, EXAMPLE_PHOTOS } from '../../../fixtures/media/urls.ts';

describe('media fixtures', () => {
  it('has example photo addresses that the media URL rules accept, all on example.com', () => {
    const urls = [
      EXAMPLE_PHOTOS.hero,
      EXAMPLE_PHOTOS.cover,
      EXAMPLE_PHOTOS.previewCard,
      EXAMPLE_PHOTOS.diagram,
      EXAMPLE_PHOTOS.photo(1),
      EXAMPLE_PHOTOS.photo(2),
    ];
    expect(new Set(urls).size).toBe(urls.length);
    for (const url of urls) {
      expect(new URL(url).hostname, url).toBe('example.com');
      expect(checkPhotoUrl(url), url).toBe('ok');
    }
  });

  it('has bad addresses that each fail with their own rule', () => {
    for (const [rule, urls] of Object.entries(BAD_URLS)) {
      for (const url of urls) expect(checkPhotoUrl(url), url).toBe(rule);
    }
  });
});
