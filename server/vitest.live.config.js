import { defineConfig } from 'vitest/config';

export default defineConfig({
  test: {
    include: ['server/src/tests/**/*.live.test.js'],
    environment: 'node',
    globals: true,
    testTimeout: 30000,
    hookTimeout: 30000,
  },
});
