import { defineConfig } from 'vitest/config';

export default defineConfig({
  // Resolve the tsconfig `@/*` alias in tests.
  resolve: { tsconfigPaths: true },
  test: {
    environment: 'node',
    include: ['src/**/*.test.{ts,tsx}', 'tests/unit/**/*.test.{ts,tsx}'],
    exclude: ['tests/e2e/**', 'node_modules/**', 'out/**', '.next/**'],
  },
});
