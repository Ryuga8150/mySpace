import { fileURLToPath } from 'node:url';
import type { NextConfig } from 'next';

// Static export only (D-135): no request-time rendering, no image optimiser,
// no rewrites, redirects or headers (headers belong to vercel.json, T4).
const nextConfig: NextConfig = {
  output: 'export',
  trailingSlash: false,
  images: { unoptimized: true },
  reactStrictMode: true,
  // Stop `next dev` from generating an AGENTS.md (agent instructions) in the repo.
  agentRules: false,
  experimental: { agentUpgrade: false },
  // Lets any component stylesheet write `@use 'helpers';` (D-155, modules.md §16): Sass looks in the design
  // system's folder, so the bare name finds src/design-system/helpers. Only Sass reads this setting.
  sassOptions: { loadPaths: [fileURLToPath(new URL('./src/design-system', import.meta.url))] },
};

export default nextConfig;
