import { defineConfig } from 'vitest/config';

export default defineConfig({
  test: {
    include: ['test/**/*.test.ts'],
    env: { CDS_TYPESCRIPT: 'true' },
    // The integration suites each load CAP and deploy the full schema to an
    // in-memory database before their first test. Running in parallel on a
    // few cores, as in CI, that setup exceeds the 10 second default.
    hookTimeout: 120_000,
    testTimeout: 30_000
  }
});
