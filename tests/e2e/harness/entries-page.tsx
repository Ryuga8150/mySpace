import { closeEntry, openEntry, useOpenEntry } from '@/app/_navigation/entries.ts';

/**
 * Fixture markup for the Navigation tests: three anchored "entries", the open one shown as text, and the
 * buttons and links that open, close and switch them. It uses the real Navigation modules (entries, announcements,
 * focus, scroll steps) on a plain page, with no router: M3's expanding components do not exist yet, and the
 * app's own pages have nothing that calls `openEntry`.
 */
export const ENTRIES_CSS = `
  body { margin: 0; font: 16px/1.5 system-ui; }
  main { padding: 24px; max-width: 700px; }
  .entry { margin: 24px 0; padding: 16px; border: 1px solid #aaa; }
  .spacer { height: 1600px; }
`;

export function EntriesPage() {
  const open = useOpenEntry();
  return (
    <main id="main_content">
      <h1>Entries harness</h1>
      <p>
        Open entry: <output id="open-entry">{open ?? 'none'}</output>
      </p>
      <p>
        <button id="open-a" type="button" onClick={() => openEntry('entry-a')}>
          Open A
        </button>
        <button id="open-b" type="button" onClick={() => openEntry('entry-b')}>
          Open B
        </button>
        <button id="open-odd" type="button" onClick={() => openEntry('entry with space/&?')}>
          Open odd
        </button>
        <button id="close" type="button" onClick={() => closeEntry()}>
          Close
        </button>
        <a id="link-b" href="#entry-b">
          Link to B
        </a>
      </p>
      <section id="entry-a" className="entry">
        <h2>Entry A</h2>
      </section>
      <section id="entry-hidden" className="entry" hidden>
        <h2>A collapsed entry</h2>
      </section>
      <div className="spacer" />
      <section id="entry-b" className="entry">
        <h2>Entry B</h2>
      </section>
      <section id="entry with space/&?" className="entry">
        <h2>An entry with an odd ID</h2>
      </section>
      <div className="spacer" />
    </main>
  );
}
