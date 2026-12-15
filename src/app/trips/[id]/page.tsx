import type { Metadata } from 'next';
import { notFound } from 'next/navigation';
import { getFrame, getTripIds, getTripPage } from '../../_data/index.ts';
import { pageMetadata } from '../../_navigation/metadata.ts';
import { TripView } from '../../_sections/trip-view/index.ts';

// Only the trips in the published data exist; any other address is the 404 (D-136).
export const dynamicParams = false;

export function generateStaticParams() {
  return getTripIds().map((id) => ({ id }));
}

type Props = Readonly<{ params: Promise<{ id: string }> }>;

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const page = getTripPage((await params).id);
  if (page === undefined) notFound();
  return pageMetadata(getFrame(), page.meta);
}

export default async function TripPage({ params }: Props) {
  const page = getTripPage((await params).id);
  if (page === undefined) notFound();
  return <TripView page={page} />;
}
