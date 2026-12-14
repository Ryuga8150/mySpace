import remarkDirective from 'remark-directive';
import remarkFrontmatter from 'remark-frontmatter';
import remarkParse from 'remark-parse';
import { unified } from 'unified';

/**
 * The few parts of a Markdown syntax tree (mdast) the contract reads. Kept as plain structural types so
 * the contract needs no type packages beyond its direct dependencies.
 */
export interface MdPoint {
  readonly line: number;
  readonly offset: number;
}

export interface MdNode {
  readonly type: string;
  readonly value?: string;
  readonly depth?: number;
  readonly lang?: string | null;
  /** Directive name, for `containerDirective` and `leafDirective` nodes. */
  readonly name?: string;
  readonly children?: readonly MdNode[];
  readonly position?: { readonly start: MdPoint; readonly end: MdPoint };
}

const processor = unified().use(remarkParse).use(remarkFrontmatter, ['yaml']).use(remarkDirective);

/** Parse a content file into a syntax tree: front matter, headings, `:::` sections and prose. */
export function parseMarkdown(source: string): MdNode {
  return processor.parse(source) as unknown as MdNode;
}

/** The plain text of a node (a heading's words, for example). */
export function textOf(node: MdNode): string {
  if (node.children) return node.children.map(textOf).join('');
  return node.value ?? '';
}

/** The original Markdown source of a node. */
export function sourceOf(source: string, node: MdNode): string {
  if (!node.position) return '';
  return source.slice(node.position.start.offset, node.position.end.offset);
}
