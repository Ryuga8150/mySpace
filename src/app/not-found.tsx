import type { Metadata } from 'next';
import { getFrame, getNotFoundPage } from './_data/index.ts';
import { fullTitle } from './_navigation/metadata.ts';
import { NotFoundView } from './_sections/not-found-view/index.ts';

// The 404 view (becomes out/404.html). It is marked not-for-indexing (FR-GLB-09) by Next itself: every
// not-found page gets `<meta name="robots" content="noindex">`. Adding a robots value here would write a second
// robots tag, so there is none. `robots: null` drops the one a preview build's root layout adds (noindex,
// nofollow), which would otherwise be a second tag next to Next's.
export function generateMetadata(): Metadata {
  const frame = getFrame();
  const page = getNotFoundPage();
  return {
    title: { absolute: fullTitle(frame, page.headline) },
    description: page.searchDescription,
    robots: null,
  };
}

export default function NotFound() {
  return <NotFoundView page={getNotFoundPage()} sections={getFrame().sections} />;
}
