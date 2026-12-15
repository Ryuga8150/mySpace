import { renderToStaticMarkup } from 'react-dom/server';
import { describe, expect, it } from 'vitest';
import { RichText } from '@/app/_prose/rich-text/index.ts';
import type { BlockNode } from '@/contract/published/index.ts';

const html = (nodes: BlockNode[], headingBase = 3) =>
  renderToStaticMarkup(<RichText nodes={nodes} headingBase={headingBase} />);
const text = (value: string) => ({ type: 'text', value }) as const;

describe('RichText (plain React elements, no HTML strings)', () => {
  it('renders every block and inline node type', () => {
    const markup = html([
      { type: 'heading', level: 3, children: [text('Head')] },
      {
        type: 'paragraph',
        children: [
          text('a '),
          { type: 'emphasis', children: [text('em')] },
          { type: 'strong', children: [text('strong')] },
          { type: 'delete', children: [text('del')] },
          { type: 'inlineCode', value: 'code()' },
          { type: 'break' },
        ],
      },
      { type: 'list', ordered: true, items: [[{ type: 'paragraph', children: [text('one')] }]] },
      { type: 'list', ordered: false, items: [[{ type: 'paragraph', children: [text('two')] }]] },
      { type: 'blockquote', children: [{ type: 'paragraph', children: [text('quote')] }] },
      { type: 'code', lang: 'ts', value: 'let x = 1;' },
      { type: 'thematicBreak' },
    ]);
    expect(markup).toContain('<h3>Head</h3>');
    expect(markup).toContain('<em>em</em>');
    expect(markup).toContain('<strong>strong</strong>');
    expect(markup).toContain('<del>del</del>');
    expect(markup).toContain('<code>code()</code>');
    expect(markup).toContain('<br/>');
    expect(markup).toContain('<ol><li><p>one</p></li></ol>');
    expect(markup).toContain('<ul><li><p>two</p></li></ul>');
    expect(markup).toContain('<blockquote><p>quote</p></blockquote>');
    expect(markup).toContain('<pre><code data-lang="ts">let x = 1;</code></pre>');
    expect(markup).toContain('<hr/>');
  });

  it('puts prose headings under the page: the authored level 3 becomes the base level', () => {
    const nodes: BlockNode[] = [
      { type: 'heading', level: 3, children: [text('A')] },
      { type: 'heading', level: 4, children: [text('B')] },
    ];
    expect(html(nodes, 5)).toBe('<h5>A</h5><h6>B</h6>');
    expect(html(nodes, 6)).toBe('<h6>A</h6><h6>B</h6>');
  });

  it('escapes text, so authored HTML-looking text can never become markup', () => {
    const markup = html([
      {
        type: 'paragraph',
        children: [text('<script>alert(1)</script><img src=x onerror=alert(1)>')],
      },
      { type: 'code', value: '<b>not bold</b>' },
    ]);
    expect(markup).not.toContain('<script');
    expect(markup).not.toContain('<img');
    expect(markup).toContain('&lt;script&gt;');
    expect(markup).toContain('&lt;b&gt;not bold&lt;/b&gt;');
  });

  it('renders the three kinds of link: site path, fragment and external', () => {
    const link = (url: string) =>
      html([{ type: 'paragraph', children: [{ type: 'link', url, children: [text('go')] }] }]);
    expect(link('/projects/sample')).toBe('<p><a href="/projects/sample">go</a></p>');
    expect(link('#sample-id')).toBe('<p><a href="#sample-id">go</a></p>');
    expect(link('https://example.com/x')).toBe(
      '<p><a href="https://example.com/x" rel="noopener noreferrer">go</a></p>',
    );
    expect(link('mailto:someone@example.com')).toBe(
      '<p><a href="mailto:someone@example.com">go</a></p>',
    );
  });
});
