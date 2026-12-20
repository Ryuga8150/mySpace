import type { Metadata } from 'next';
import { getFrame, getSectionPage } from './_data/index.ts';
import { HomePrefetch } from './_data/home-prefetch/index.ts';
import { pageMetadata } from './_navigation/metadata.ts';
import { HomeView } from './_sections/home-view/index.ts';

export function generateMetadata(): Metadata {
  return pageMetadata(getFrame(), getSectionPage('home').meta);
}

export default function HomePage() {
  return (
    <>
      <HomeView page={getSectionPage('home')} site={getFrame().site} />
      {/* The D-142 prefetch trigger: Home only. */}
      <HomePrefetch />
    </>
  );
}
