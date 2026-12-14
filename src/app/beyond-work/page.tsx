import type { Metadata } from 'next';
import { getFrame, getSectionPage } from '../_data/index.ts';
import { pageMetadata } from '../_navigation/metadata.ts';
import { BeyondWorkView } from '../_sections/BeyondWorkView.tsx';

export function generateMetadata(): Metadata {
  return pageMetadata(getFrame(), getSectionPage('beyond-work').meta);
}

export default function BeyondWorkPage() {
  return <BeyondWorkView page={getSectionPage('beyond-work')} />;
}
