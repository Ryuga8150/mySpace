import type { CSSProperties, ReactNode } from 'react';
import { SettleSection } from '@/app/_behaviours/settle-section/index.ts';
import { toggleTidy } from '@/app/_state/index.ts';

/**
 * Fixture markup for the settling tests: sections with scraps that follow the T3/T4 shared contract
 * (`data-scrap`, `--scrap-index`, the final position in `transform`, and a scrap's own opacity). No page of the
 * app has scraps yet, so the real behaviours, the real store and the real styles are shown this instead.
 */
export const HARNESS_CSS = `
  body { margin: 0; font: 16px/1.5 system-ui; }
  main { padding: 24px; max-width: 700px; }
  .card { position: relative; width: 320px; padding: 24px; margin: 40px 0; border: 1px solid #aaa; }
  .scrap { position: absolute; pointer-events: none; width: 60px; height: 24px; background: #c33; }
  .scrap-a { top: -12px; left: 20px; opacity: 0.55; }
  .scrap-b { top: -10px; right: 20px; }
  .scrap-c { bottom: -10px; left: 40%; opacity: 0.85; }
  .spacer { height: 2400px; }
  main.tiny-page { padding-bottom: 0; }
  .tiny { position: relative; height: 30px; }
  html[data-tidy] [data-scrap] { display: none; }
`;

// Test fixture markup, not design-system components: one file holds the several little pieces on purpose.
function Scrap({ index, className, turn }: { index: number; className: string; turn: number }) {
  // As T3's scraps do: the angle is `--scrap-rotation` on the scrap, and its `transform` reads it.
  const style = {
    '--scrap-index': index,
    '--scrap-rotation': `${turn}deg`,
    transform: 'rotate(var(--scrap-rotation))',
  } as CSSProperties;
  return <div data-scrap="" aria-hidden="true" className={`scrap ${className}`} style={style} />;
}

function Card({ children }: { children: ReactNode }) {
  return (
    <div className="card">
      <p>{children}</p>
      <Scrap index={0} className="scrap-a" turn={-6} />
      <Scrap index={1} className="scrap-b" turn={4} />
      <Scrap index={2} className="scrap-c" turn={9} />
    </div>
  );
}

export type HarnessVariant = 'normal' | 'tiny';

/**
 * `normal`: a section in view on load and one far below the fold. `tiny`: one 30 px section that is the last
 * thing on a long page, so at the end of the scroll it sits entirely in the bottom strip of the screen.
 */
export function HarnessPage({ variant }: { variant: HarnessVariant }) {
  if (variant === 'tiny') {
    return (
      <main className="tiny-page">
        <h1>Settling harness (a tiny last section)</h1>
        <div className="spacer" />
        <SettleSection sectionKey="tiny">
          <div className="tiny">
            <Scrap index={0} className="scrap-a" turn={-6} />
            <Scrap index={1} className="scrap-b" turn={4} />
          </div>
        </SettleSection>
      </main>
    );
  }
  return (
    <main>
      <h1>Settling harness (fixture scraps)</h1>
      <button id="toggle-tidy" type="button" onClick={() => toggleTidy()}>
        Tidy mode
      </button>
      <SettleSection sectionKey="top">
        <Card>Top section: in view on load.</Card>
      </SettleSection>
      <div className="spacer" />
      <SettleSection sectionKey="bottom">
        <Card>Bottom section: below the fold.</Card>
      </SettleSection>
    </main>
  );
}
