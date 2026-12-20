import type { ReactElement } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { DATA_FILE_ENV, loadSiteDocument } from '@/app/_data/load.ts';

/**
 * What the page tests share: the sample document, and a small reader for the markup a view renders, so a
 * test can ask "which elements, with which attributes and text" instead of matching the markup's exact shape
 * with a regular expression. The markup comes from React's own server renderer, so it is well formed: tags
 * are closed or void, attributes are quoted and escaped.
 *
 * Page-wide rules live in tests/unit/app/pages.test.tsx. Each section's own checks live in its own file in
 * this folder (<section>.test.tsx), so a section's change touches only its own test file.
 */

/** The published sample every page test renders (fixtures/published/sample-site.json). */
export const sample = loadSiteDocument({ [DATA_FILE_ENV]: 'fixtures/published/sample-site.json' });

/** A view's static markup. */
export const html = (element: ReactElement): string => renderToStaticMarkup(element);

export interface MarkupElement {
  tag: string;
  /** Attribute names are lower case; values are decoded. A bare attribute has the value "". */
  attrs: Record<string, string>;
  children: (MarkupElement | string)[];
  parent: MarkupElement | undefined;
}

const VOID = new Set(['area', 'base', 'br', 'col', 'embed', 'hr', 'img', 'input', 'link', 'meta']);

function decode(text: string): string {
  return text
    .replace(/&#x([0-9a-f]+);/gi, (_, hex: string) => String.fromCodePoint(parseInt(hex, 16)))
    .replace(/&#(\d+);/g, (_, dec: string) => String.fromCodePoint(Number(dec)))
    .replace(/&quot;/g, '"')
    .replace(/&apos;/g, "'")
    .replace(/&lt;/g, '<')
    .replace(/&gt;/g, '>')
    .replace(/&amp;/g, '&');
}

const TOKEN =
  /<!--[\s\S]*?-->|<\/([a-zA-Z][\w-]*)\s*>|<([a-zA-Z][\w-]*)((?:\s+[^\s=>/]+(?:\s*=\s*(?:"[^"]*"|'[^']*'))?)*)\s*(\/?)>|([^<]+)/g;
const ATTRIBUTE = /([^\s=>/]+)(?:\s*=\s*(?:"([^"]*)"|'([^']*)'))?/g;

/** Reads static markup into a tree. The root is a stand-in element with the tag `#root`. */
export function parseMarkup(markup: string): MarkupElement {
  const root: MarkupElement = { tag: '#root', attrs: {}, children: [], parent: undefined };
  let current = root;
  for (const match of markup.matchAll(TOKEN)) {
    const [whole, closing, opening, rawAttrs, selfClosing, text] = match;
    if (whole.startsWith('<!--')) continue;
    if (text !== undefined) {
      current.children.push(decode(text));
    } else if (closing !== undefined) {
      if (current.tag !== closing.toLowerCase() || current.parent === undefined) {
        throw new Error(`Unbalanced markup: </${closing}> inside <${current.tag}>`);
      }
      current = current.parent;
    } else if (opening !== undefined) {
      const attrs: Record<string, string> = {};
      for (const attr of (rawAttrs ?? '').matchAll(ATTRIBUTE)) {
        attrs[(attr[1] ?? '').toLowerCase()] = decode(attr[2] ?? attr[3] ?? '');
      }
      const tag = opening.toLowerCase();
      const element: MarkupElement = { tag, attrs, children: [], parent: current };
      current.children.push(element);
      if (!VOID.has(tag) && selfClosing !== '/') current = element;
    }
  }
  if (current !== root) throw new Error(`Unbalanced markup: <${current.tag}> is not closed`);
  return root;
}

/** Every element under `node`, in document order. */
export function elementsOf(node: MarkupElement): MarkupElement[] {
  return node.children.flatMap((child) =>
    typeof child === 'string' ? [] : [child, ...elementsOf(child)],
  );
}

/** The element children of `node` (text left out). */
export function childElements(node: MarkupElement): MarkupElement[] {
  return node.children.filter((child): child is MarkupElement => typeof child !== 'string');
}

/** The text a reader gets from `node` and everything under it. */
export function textOf(node: MarkupElement | string): string {
  return typeof node === 'string' ? node : node.children.map(textOf).join('');
}

/** A rendered view, ready to ask questions of. */
export interface RenderedMarkup {
  readonly root: MarkupElement;
  readonly all: readonly MarkupElement[];
  /** All the text. */
  readonly text: string;
  /** The elements with this tag. */
  tag(name: string): MarkupElement[];
  /** The elements with this id (there should be at most one). */
  withId(id: string): MarkupElement[];
  /** The ids of all elements, in document order. */
  ids(): string[];
  /** The `href` of every element that has one. */
  hrefs(): string[];
  /** The levels of the headings, in document order. */
  headingLevels(): number[];
  /** The `<img>` elements that ask for high priority (`fetchPriority="high"`). */
  priorityImages(): MarkupElement[];
  /** Every element that mentions `fetchPriority` at all (an image, or the preload link React adds). */
  withFetchPriority(): MarkupElement[];
  /** True if some attribute of some element has exactly this value. */
  hasAttributeValue(value: string): boolean;
}

/** Renders a view and reads its markup. */
export function render(element: ReactElement): RenderedMarkup {
  return read(html(element));
}

/** Reads markup that is already rendered. */
export function read(markup: string): RenderedMarkup {
  const root = parseMarkup(markup);
  const all = elementsOf(root);
  const tag = (name: string) => all.filter((element) => element.tag === name);
  return {
    root,
    all,
    text: textOf(root),
    tag,
    withId: (id) => all.filter((element) => element.attrs.id === id),
    ids: () => all.flatMap((element) => (element.attrs.id === undefined ? [] : [element.attrs.id])),
    hrefs: () =>
      all.flatMap((element) => (element.attrs.href === undefined ? [] : [element.attrs.href])),
    headingLevels: () =>
      all.flatMap((element) => {
        const level = /^h([1-6])$/.exec(element.tag)?.[1];
        return level === undefined ? [] : [Number(level)];
      }),
    priorityImages: () =>
      tag('img').filter((element) => element.attrs.fetchpriority?.toLowerCase() === 'high'),
    withFetchPriority: () => all.filter((element) => element.attrs.fetchpriority !== undefined),
    hasAttributeValue: (value) =>
      all.some((element) => Object.values(element.attrs).some((candidate) => candidate === value)),
  };
}
