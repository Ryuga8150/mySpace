import type { Metadata } from 'next';
import { getFrame, getNotFoundPage } from './_data/index.ts';
import { fullTitle } from './_navigation/metadata.ts';
import { NotFoundView } from './_sections/not-found-view/index.ts';

// The 404 view (becomes out/404.html): marked not-for-indexing (FR-GLB-09).
export function generateMetadata(): Metadata {
  const frame = getFrame();
  const page = getNotFoundPage();
  return {
    title: { absolute: fullTitle(frame, page.headline) },
    description: page.searchDescription,
    robots: { index: false, follow: false },
  };
}

export default function NotFound() {
  return <NotFoundView page={getNotFoundPage()} sections={getFrame().sections} />;
}
