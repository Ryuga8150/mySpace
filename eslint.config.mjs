import { defineConfig, globalIgnores } from 'eslint/config';
import nextVitals from 'eslint-config-next/core-web-vitals';
import nextTs from 'eslint-config-next/typescript';

export default defineConfig([
  ...nextVitals,
  ...nextTs,
  // Canonical docs and Markdown are never linted or reformatted (D-132).
  globalIgnores([
    'docs/**',
    '_handoff/**',
    'CLAUDE.md',
    '**/*.md',
    'node_modules/**',
    '.next/**',
    'out/**',
    '.generated/**',
    'next-env.d.ts',
    'coverage/**',
    'test-results/**',
    'playwright-report/**',
    'blob-report/**',
    '.lighthouseci/**',
    '.vercel/**',
  ]),
]);
