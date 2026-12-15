import type { Metadata } from 'next';
import { getFrame, getSectionPage } from '../_data/index.ts';
import { pageMetadata } from '../_navigation/metadata.ts';
import { WorkbenchView } from '../_sections/workbench-view/index.ts';

export function generateMetadata(): Metadata {
  return pageMetadata(getFrame(), getSectionPage('workbench').meta);
}

export default function WorkbenchPage() {
  return <WorkbenchView page={getSectionPage('workbench')} />;
}
