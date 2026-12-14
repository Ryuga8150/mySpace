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
};

export default nextConfig;
