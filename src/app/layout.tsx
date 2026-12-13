import type { Metadata } from 'next';
import type { ReactNode } from 'react';

// Placeholder root layout (T1). Replaced by the real frame in T6/M2.
export const metadata: Metadata = {
  title: 'mySpace',
};

export default function RootLayout({ children }: Readonly<{ children: ReactNode }>) {
  return (
    <html lang="en">
      <body>{children}</body>
    </html>
  );
}
