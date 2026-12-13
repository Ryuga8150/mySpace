import { parseMarkdown, published, type MdNode } from '../contract/index.ts';
import type { Finding } from './types.ts';

/**
 * Prose: Markdown source in the content, a strict `RichText` tree in the published data (content-model.md
 * §4.3, `published/rich-text.ts`). The converter reads the Markdown syntax tree (mdast), never HTML, and
 * keeps only what the published shape can hold: paragraphs, sub-headings (levels 3 and 4), lists,
 * blockquotes, code, thematic breaks, and text, emphasis, strong, inline code, line breaks and links.
 *
 * Dropped, and reported as warnings: raw HTML, images (photos have their own fields), and any Markdown
 * construct the shape has no place for. HTML comments are notes to the author and are dropped silently.
 * A link whose address the shape would refuse (anything but https:, mailto: or a site path or fragment) is
 * an error (LINK-URL-SYNTAX), and the link text stays as plain text so the tree is always valid.
 */

/** The parts of an mdast node the converter reads that the contract's `MdNode` leaves out. */
interface Md extends MdNode {
  readonly url?: string;
  readonly identifier?: string;
  readonly ordered?: boolean | null;
  readonly children?: readonly Md[];
}

type RichText = published.RichText;
type BlockNode = published.BlockNode;
type InlineNode = published.InlineNode;

export interface ProseResult {
  readonly blocks: RichText;
  /** What was dropped or refused, as findings without a file (the caller adds the file and path). */
  readonly findings: readonly Omit<Finding, 'file' | 'path'>[];
  /** Every link address kept in the tree (https:, mailto: and site paths), in reading order. */
  readonly links: readonly string[];
}

/** The original Markdown source of a node. */
const sourceOf = (source: string, node: Md): string =>
  node.position ? source.slice(node.position.start.offset, node.position.end.offset) : '';

const isComment = (node: Md): boolean =>
  node.type === 'html' && (node.value ?? '').trimStart().startsWith('<!--');

export function convertProse(source: string): ProseResult {
  const tree = parseMarkdown(source) as Md;
  const findings: Omit<Finding, 'file' | 'path'>[] = [];
  const links: string[] = [];
  const definitions = new Map<string, string>();

  const collectDefinitions = (node: Md): void => {
    if (node.type === 'definition' && node.identifier !== undefined && node.url !== undefined) {
      definitions.set(node.identifier.toLowerCase(), node.url);
    }
    node.children?.forEach(collectDefinitions);
  };
  collectDefinitions(tree);

  const dropped = (what: string): void => {
    findings.push({
      code: 'PIPELINE-DROPPED-MARKDOWN',
      severity: 'warning',
      message: `${what} was left out of the published text.`,
    });
  };

  function inlines(nodes: readonly Md[]): InlineNode[] {
    const result: InlineNode[] = [];
    for (const node of nodes) {
      switch (node.type) {
        case 'text':
          result.push({ type: 'text', value: node.value ?? '' });
          break;
        case 'inlineCode':
          result.push({ type: 'inlineCode', value: node.value ?? '' });
          break;
        case 'break':
          result.push({ type: 'break' });
          break;
        case 'emphasis':
          result.push({ type: 'emphasis', children: inlines(node.children ?? []) });
          break;
        case 'strong':
          result.push({ type: 'strong', children: inlines(node.children ?? []) });
          break;
        case 'delete':
          result.push({ type: 'delete', children: inlines(node.children ?? []) });
          break;
        case 'link':
        case 'linkReference': {
          const url =
            node.type === 'link'
              ? node.url
              : definitions.get((node.identifier ?? '').toLowerCase());
          const children = inlines(node.children ?? []);
          if (url !== undefined && published.isAllowedLinkUrl(url)) {
            links.push(url);
            result.push({ type: 'link', url, children });
          } else {
            findings.push({
              code: 'LINK-URL-SYNTAX',
              severity: 'error',
              message:
                url === undefined
                  ? 'A link has no address (its reference is not defined).'
                  : `The link address "${url}" is not allowed. A link is https://, mailto:, or a path on this site such as /projects/some-id.`,
            });
            result.push(...children);
          }
          break;
        }
        case 'image':
        case 'imageReference':
          dropped('An image in the text (use the photo fields for images)');
          break;
        case 'html':
          if (!isComment(node)) dropped('Raw HTML');
          break;
        default:
          // Anything else that carries text (for example a stray ":name" the directive syntax read) is kept
          // as the text the author wrote.
          if (node.position !== undefined) {
            result.push({ type: 'text', value: sourceOf(source, node) });
          } else if (node.children !== undefined) {
            result.push(...inlines(node.children));
          }
      }
    }
    return result;
  }

  function blocks(nodes: readonly Md[]): BlockNode[] {
    const result: BlockNode[] = [];
    for (const node of nodes) {
      switch (node.type) {
        case 'paragraph':
          result.push({ type: 'paragraph', children: inlines(node.children ?? []) });
          break;
        case 'heading': {
          const depth = node.depth ?? 3;
          result.push({
            type: 'heading',
            level: depth <= 3 ? 3 : 4,
            children: inlines(node.children ?? []),
          });
          break;
        }
        case 'list':
          result.push({
            type: 'list',
            ordered: node.ordered === true,
            items: (node.children ?? []).map((item) => blocks(item.children ?? [])),
          });
          break;
        case 'blockquote':
          result.push({ type: 'blockquote', children: blocks(node.children ?? []) });
          break;
        case 'code': {
          const lang =
            typeof node.lang === 'string' && node.lang.length > 0 ? node.lang : undefined;
          result.push({ type: 'code', ...(lang ? { lang } : {}), value: node.value ?? '' });
          break;
        }
        case 'thematicBreak':
          result.push({ type: 'thematicBreak' });
          break;
        case 'definition':
          break;
        case 'html':
          if (!isComment(node)) dropped('Raw HTML');
          break;
        default:
          dropped(`A "${node.type}" part of the text`);
      }
    }
    return result;
  }

  return { blocks: blocks(tree.children ?? []), findings, links };
}

const INLINE_TYPES = new Set([
  'text',
  'inlineCode',
  'emphasis',
  'strong',
  'delete',
  'link',
  'linkReference',
  'html',
  'textDirective',
]);

/**
 * The text a visitor reads from Markdown source, with the markup removed: `**98765** 43210` reads
 * `98765 43210`. Entities are decoded by the parser. Blocks (paragraphs, list items, headings) are separated by `|`, which is not a number separator, so the numbers in two list items are never one run. The phone check
 * reads this next to the raw source, so a number split by emphasis, a link or inline code is still found.
 */
const BLOCK_BREAK = '|';

export function plainTextOf(source: string): string {
  const out: string[] = [];
  const walk = (node: Md): void => {
    if (node.type === 'html') return; // a tag or a comment: not text a visitor reads
    if (node.type === 'break') {
      out.push('\n');
      return;
    }
    if (node.type === 'text' || node.type === 'inlineCode' || node.type === 'code') {
      out.push(node.value ?? '');
    }
    node.children?.forEach(walk);
    if (!INLINE_TYPES.has(node.type) && node.type !== 'root') out.push(BLOCK_BREAK);
  };
  walk(parseMarkdown(source) as Md);
  return out.join('');
}
