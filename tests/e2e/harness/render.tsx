import { renderToString } from 'react-dom/server';
import { ENTRIES_CSS, EntriesPage } from './entries-page.tsx';
import { HARNESS_CSS, HarnessPage, type HarnessVariant } from './Page.tsx';

/** The server's markup for the harness page, as the app's server would send it. */
export function renderHarnessBody(variant: HarnessVariant): string {
  return renderToString(<HarnessPage variant={variant} />);
}

export { HARNESS_CSS };

/** The server's markup for the Navigation harness page. */
export function renderEntriesBody(): string {
  return renderToString(<EntriesPage />);
}

export { ENTRIES_CSS };
