import { renderToString } from 'react-dom/server';
import { HARNESS_CSS, HarnessPage } from './Page.tsx';

/** The server's markup for the harness page, as the app's server would send it. */
export function renderHarnessBody(): string {
  return renderToString(<HarnessPage />);
}

export { HARNESS_CSS };
