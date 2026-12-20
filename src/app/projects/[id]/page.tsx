import type { Metadata } from 'next';
import { notFound } from 'next/navigation';
import { getFrame, getProjectIds, getProjectPage } from '../../_data/index.ts';
import { pageMetadata } from '../../_navigation/metadata.ts';
import { ProjectView } from '../../_sections/project-view/index.ts';

// Only the projects in the published data exist; any other address is the 404 (D-136).
export const dynamicParams = false;

export function generateStaticParams() {
  return getProjectIds().map((id) => ({ id }));
}

type Props = Readonly<{ params: Promise<{ id: string }> }>;

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const page = getProjectPage((await params).id);
  if (page === undefined) notFound();
  return pageMetadata(getFrame(), page.meta);
}

export default async function ProjectPage({ params }: Props) {
  const page = getProjectPage((await params).id);
  if (page === undefined) notFound();
  return <ProjectView page={page} />;
}
