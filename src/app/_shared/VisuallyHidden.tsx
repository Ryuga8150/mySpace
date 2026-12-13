import type { CSSProperties, ReactNode } from 'react';

const hidden: CSSProperties = {
  position: 'absolute',
  width: 1,
  height: 1,
  margin: -1,
  padding: 0,
  overflow: 'hidden',
  clip: 'rect(0 0 0 0)',
  clipPath: 'inset(50%)',
  whiteSpace: 'nowrap',
  border: 0,
};

/** Text for assistive technology only (the skeleton has no stylesheet yet; M2 may replace this with a class). */
export function VisuallyHidden({ children }: Readonly<{ children: ReactNode }>) {
  return <span style={hidden}>{children}</span>;
}
