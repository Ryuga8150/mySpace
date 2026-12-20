import type { Metadata } from 'next';
import type { ReactNode } from 'react';
import { getFrame } from './_data/index.ts';
import { FadeOnNavigation } from './_behaviours/fade-on-navigation/index.ts';
import { Frame } from './_frame/frame/index.ts';
import { PageNavigation } from './_navigation/page-navigation/index.ts';
import { rootMetadata } from './_navigation/metadata.ts';
import { PRE_PAINT_SCRIPT } from './_state/index.ts';
import '@/design-system/base/index.ts';
import { fontVariableClasses } from '@/design-system/fonts/index.ts';

export function generateMetadata(): Metadata {
  return rootMetadata(getFrame());
}

export default function RootLayout({ children }: Readonly<{ children: ReactNode }>) {
  return (
    // suppressHydrationWarning is on <html> only: the script below adds data-js and data-tidy to it before
    // React runs, so React would otherwise report an attribute mismatch. Nothing else is suppressed.
    <html lang="en" className={fontVariableClasses} suppressHydrationWarning>
      <head>
        {/* Runs before the first paint: sets data-js, then data-tidy from this tab's storage (App state). */}
        {/* A plain script with the text as its child: React writes a script's text as it is. (next/script would
            queue it behind Next's own bundle, and so after the first paint.) */}
        <script>{PRE_PAINT_SCRIPT}</script>
      </head>
      <body>
        <Frame frame={getFrame()}>
          <FadeOnNavigation>{children}</FadeOnNavigation>
        </Frame>
        {/* After the frame, so its effects run after the router's own: focus, scroll and the title announcement. */}
        <PageNavigation origin={getFrame().build.origin} />
      </body>
    </html>
  );
}
