import { defineConfig } from 'vitest/config';

export default defineConfig({
  test: {
    exclude: ['src/tests/**/*.live.test.js', 'node_modules/**'],
    environment: 'node',
    globals: true,
    testTimeout: 30000,
    hookTimeout: 30000,
  },
});
