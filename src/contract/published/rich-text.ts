import { z } from 'zod';

/**
 * Rich text: the published form of authored prose (case-study sections, project lessons, trip stories,
 * build-log entries). A small, strict, JSON tree. The pipeline converts the content's Markdown syntax tree
 * (mdast) into it; the app renders it to plain React elements. It is never an HTML string: there is no raw
 * HTML node and no image node (photos are separate fields), and a link may only be https:, mailto: or
 * site-relative. Every node is a strict object told apart by `type`, so an unknown node is an error.
 */

export interface TextNode {
  type: 'text';
  value: string;
}
export interface InlineCodeNode {
  type: 'inlineCode';
  value: string;
}
export interface BreakNode {
  type: 'break';
}
export interface EmphasisNode {
  type: 'emphasis';
  children: InlineNode[];
}
export interface StrongNode {
  type: 'strong';
  children: InlineNode[];
}
export interface DeleteNode {
  type: 'delete';
  children: InlineNode[];
}
export interface LinkNode {
  type: 'link';
  url: string;
  children: InlineNode[];
}
export type InlineNode =
  TextNode | InlineCodeNode | BreakNode | EmphasisNode | StrongNode | DeleteNode | LinkNode;

export interface ParagraphNode {
  type: 'paragraph';
  children: InlineNode[];
}
/** Sub-headings inside a section: levels 3 and 4 only (the section titles themselves are the fields). */
export interface HeadingNode {
  type: 'heading';
  level: 3 | 4;
  children: InlineNode[];
}
export interface ListNode {
  type: 'list';
  ordered: boolean;
  items: BlockNode[][];
}
export interface BlockquoteNode {
  type: 'blockquote';
  children: BlockNode[];
}
export interface CodeNode {
  type: 'code';
  lang?: string;
  value: string;
}
export interface ThematicBreakNode {
  type: 'thematicBreak';
}
export type BlockNode =
  ParagraphNode | HeadingNode | ListNode | BlockquoteNode | CodeNode | ThematicBreakNode;

/** A link address: `https:`, `mailto:`, or a site-relative path or fragment (`/projects/plura`, `#top`). */
export function isAllowedLinkUrl(url: string): boolean {
  if (/[\s\\]/.test(url) || url.length === 0) return false;
  if (url.startsWith('#')) return url.length > 1;
  if (url.startsWith('/')) return !url.startsWith('//');
  if (url.toLowerCase().startsWith('mailto:')) return url.length > 'mailto:'.length;
  try {
    const parsed = new URL(url);
    return (
      parsed.protocol === 'https:' &&
      parsed.hostname !== '' &&
      url.toLowerCase().startsWith('https://')
    );
  } catch {
    return false;
  }
}

const text = z.string();

export const inlineNodeSchema: z.ZodType<InlineNode> = z.lazy(() =>
  z.discriminatedUnion('type', [
    z.strictObject({ type: z.literal('text'), value: text }),
    z.strictObject({ type: z.literal('inlineCode'), value: text }),
    z.strictObject({ type: z.literal('break') }),
    z.strictObject({ type: z.literal('emphasis'), children: z.array(inlineNodeSchema) }),
    z.strictObject({ type: z.literal('strong'), children: z.array(inlineNodeSchema) }),
    z.strictObject({ type: z.literal('delete'), children: z.array(inlineNodeSchema) }),
    z.strictObject({
      type: z.literal('link'),
      url: z.string().refine(isAllowedLinkUrl, {
        error: 'A link in prose is https:, mailto:, or a site-relative path or fragment.',
      }),
      children: z.array(inlineNodeSchema),
    }),
  ]),
);

export const blockNodeSchema: z.ZodType<BlockNode> = z.lazy(() =>
  z.discriminatedUnion('type', [
    z.strictObject({ type: z.literal('paragraph'), children: z.array(inlineNodeSchema) }),
    z.strictObject({
      type: z.literal('heading'),
      level: z.union([z.literal(3), z.literal(4)]),
      children: z.array(inlineNodeSchema),
    }),
    z.strictObject({
      type: z.literal('list'),
      ordered: z.boolean(),
      items: z.array(z.array(blockNodeSchema)),
    }),
    z.strictObject({ type: z.literal('blockquote'), children: z.array(blockNodeSchema) }),
    z.strictObject({ type: z.literal('code'), lang: z.string().min(1).optional(), value: text }),
    z.strictObject({ type: z.literal('thematicBreak') }),
  ]),
);

/** A piece of authored prose: at least one block. */
export const richTextSchema = z.array(blockNodeSchema).min(1);
export type RichText = BlockNode[];
