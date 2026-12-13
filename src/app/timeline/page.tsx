import type { Metadata } from 'next';
import { getFrame, getSectionPage } from '../_data/index.ts';
import { pageMetadata } from '../_navigation/metadata.ts';
import { TimelineView } from '../_sections/TimelineView.tsx';

export function generateMetadata(): Metadata {
  return pageMetadata(getFrame(), getSectionPage('timeline').meta);
}

export default function TimelinePage() {
  return <TimelineView page={getSectionPage('timeline')} />;
}
