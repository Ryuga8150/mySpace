import type { Metadata } from 'next';
import { getFrame, getSectionPage } from '../_data/index.ts';
import { pageMetadata } from '../_navigation/metadata.ts';
import { WhatsNextView } from '../_sections/whats-next-view/index.ts';

export function generateMetadata(): Metadata {
  return pageMetadata(getFrame(), getSectionPage('whats-next').meta);
}

export default function WhatsNextPage() {
  return <WhatsNextView page={getSectionPage('whats-next')} />;
}
