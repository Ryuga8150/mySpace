import { describe, expect, it } from 'vitest';
import { parseMarkup, read, textOf } from './support.ts';

/** The markup reader the page tests use, checked on its own so the page tests can trust it. */

describe('the markup reader', () => {
  it('reads nesting, attributes (any order, bare ones too), void elements and text', () => {
    const markup = read(
      '<link rel="preload" href="/a.jpg"/><div class="x" id="top"><h1>Hi &amp; <em>bye</em></h1><img src="/b.jpg" alt="A &quot;b&quot;" fetchPriority="high"/><input disabled=""/></div>',
    );
    expect(markup.tag('div')).toHaveLength(1);
    expect(markup.ids()).toEqual(['top']);
    expect(markup.hrefs()).toEqual(['/a.jpg']);
    expect(markup.headingLevels()).toEqual([1]);
    expect(textOf(markup.tag('h1')[0]!)).toBe('Hi & bye');
    expect(markup.tag('img')[0]?.attrs['alt']).toBe('A "b"');
    expect(markup.priorityImages()).toHaveLength(1);
    expect(markup.withFetchPriority()).toHaveLength(1);
    expect(markup.hasAttributeValue('/b.jpg')).toBe(true);
    expect(markup.hasAttributeValue('/c.jpg')).toBe(false);
    expect(markup.tag('img')[0]?.parent?.tag).toBe('div');
  });

  it('ignores comments, and keeps text between elements', () => {
    const root = parseMarkup('<p>a<!-- x -->b<br/>c</p>');
    expect(textOf(root)).toBe('abc');
  });

  it('refuses markup that is not balanced, so a broken view cannot pass quietly', () => {
    expect(() => parseMarkup('<div><p></div>')).toThrow(/Unbalanced/);
    expect(() => parseMarkup('<div>')).toThrow(/not closed/);
  });
});
