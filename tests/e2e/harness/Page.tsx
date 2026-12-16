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
  html[data-tidy] [data-scrap] { display: none; }
`;

function Scrap({ index, className, turn }: { index: number; className: string; turn: number }) {
  const style = { '--scrap-index': index, transform: `rotate(${turn}deg)` } as CSSProperties;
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

export function HarnessPage() {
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
