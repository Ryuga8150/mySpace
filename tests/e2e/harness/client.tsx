import { StrictMode } from 'react';
import { hydrateRoot } from 'react-dom/client';
import { HarnessPage } from './Page.tsx';

// Strict mode on, as the app has it (next.config reactStrictMode): effects run twice in development, so a
// behaviour that leaks an observer or plays twice shows up here.
const root = document.getElementById('root');
if (root !== null) {
  hydrateRoot(
    root,
    <StrictMode>
      <HarnessPage />
    </StrictMode>,
  );
  document.documentElement.setAttribute('data-harness-hydrated', '');
}
