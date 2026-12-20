import type { ReactNode } from 'react';
import type { BlockNode, InlineNode } from '@/contract/published/index.ts';
import { Heading } from '../../_shared/heading/index.ts';
import { SiteLink } from '../../_shared/site-link/index.ts';
import { ExternalLink } from '../../_shared/external-link/index.ts';

/**
 * Renders the published rich-text tree with plain React elements, one per node type. There is no HTML string
 * anywhere: text is always escaped by React, and a link may only be what the published shape allows (https,
 * mailto, a site path or a fragment). `headingBase` is the heading level the authored level 3 becomes (level 4
 * becomes one deeper), so prose headings sit correctly under whatever heading the page has put above them.
 */

function Inline({ node }: Readonly<{ node: InlineNode }>) {
  switch (node.type) {
    case 'text':
      return node.value;
    case 'inlineCode':
      return <code>{node.value}</code>;
    case 'break':
      return <br />;
    case 'emphasis':
      return <em>{inlines(node.children)}</em>;
    case 'strong':
      return <strong>{inlines(node.children)}</strong>;
    case 'delete':
      return <del>{inlines(node.children)}</del>;
    case 'link':
      if (node.url.startsWith('/'))
        return <SiteLink href={node.url}>{inlines(node.children)}</SiteLink>;
      if (node.url.startsWith('#')) return <a href={node.url}>{inlines(node.children)}</a>;
      return <ExternalLink href={node.url}>{inlines(node.children)}</ExternalLink>;
  }
}

function inlines(nodes: readonly InlineNode[]): ReactNode {
  return nodes.map((node, index) => <Inline key={index} node={node} />);
}

function Block({ node, headingBase }: Readonly<{ node: BlockNode; headingBase: number }>) {
  switch (node.type) {
    case 'paragraph':
      return <p>{inlines(node.children)}</p>;
    case 'heading':
      return <Heading level={headingBase + node.level - 3}>{inlines(node.children)}</Heading>;
    case 'list': {
      const items = node.items.map((item, index) => (
        <li key={index}>{blocks(item, headingBase)}</li>
      ));
      return node.ordered ? <ol>{items}</ol> : <ul>{items}</ul>;
    }
    case 'blockquote':
      return <blockquote>{blocks(node.children, headingBase)}</blockquote>;
    case 'code':
      return (
        <pre>
          <code {...(node.lang === undefined ? {} : { 'data-lang': node.lang })}>{node.value}</code>
        </pre>
      );
    case 'thematicBreak':
      return <hr />;
  }
}

function blocks(nodes: readonly BlockNode[], headingBase: number): ReactNode {
  return nodes.map((node, index) => <Block key={index} node={node} headingBase={headingBase} />);
}

export function RichText({
  nodes,
  headingBase,
}: Readonly<{ nodes: readonly BlockNode[]; headingBase: number }>) {
  return <>{blocks(nodes, headingBase)}</>;
}
