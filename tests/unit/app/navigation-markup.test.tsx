import { renderToStaticMarkup } from 'react-dom/server';
import { describe, expect, it } from 'vitest';
import { PageNavigation } from '@/app/_navigation/page-navigation/index.ts';

describe('what the server sends for Navigation', () => {
  const html = () => renderToStaticMarkup(<PageNavigation origin="https://example.com" />);

  it('is one empty polite, atomic live region, the same for every visitor', () => {
    const markup = html();
    expect(markup).toMatch(
      /^<div role="status" aria-live="polite" aria-atomic="true"[^>]*><\/div>$/,
    );
    expect(html()).toBe(markup);
  });

  it('is off screen, never display:none (that would silence it)', () => {
    const markup = html();
    expect(markup).toContain('position:absolute');
    expect(markup).not.toContain('display:none');
    expect(markup).not.toContain('visibility:hidden');
  });
});
