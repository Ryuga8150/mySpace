import { renderToString } from 'react-dom/server';
import { HARNESS_CSS, HarnessPage, type HarnessVariant } from './Page.tsx';

/** The server's markup for the harness page, as the app's server would send it. */
export function renderHarnessBody(variant: HarnessVariant): string {
  return renderToString(<HarnessPage variant={variant} />);
}

export { HARNESS_CSS };
