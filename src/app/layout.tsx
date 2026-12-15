import type { Metadata } from 'next';
import type { ReactNode } from 'react';
import { getFrame } from './_data/index.ts';
import { Frame } from './_frame/frame/index.ts';
import { rootMetadata } from './_navigation/metadata.ts';

export function generateMetadata(): Metadata {
  return rootMetadata(getFrame());
}

export default function RootLayout({ children }: Readonly<{ children: ReactNode }>) {
  return (
    <html lang="en">
      <body>
        <Frame frame={getFrame()}>{children}</Frame>
      </body>
    </html>
  );
}
