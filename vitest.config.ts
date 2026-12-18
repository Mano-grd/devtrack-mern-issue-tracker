import { defineConfig } from 'vitest/config';
import react from '@vitejs/plugin-react';

export default defineConfig({
  plugins: [react()],
  test: {
    projects: [
      {
        test: {
          name: 'server',
          include: ['server/src/tests/**/*.test.js'],
          exclude: ['server/src/tests/**/*.live.test.js'],
          environment: 'node',
          globals: true,
          testTimeout: 30000,
          hookTimeout: 30000,
        },
      },
      {
        test: {
          name: 'client',
          include: ['client/src/tests/**/*.test.{js,jsx}'],
          environment: 'jsdom',
          globals: true,
          setupFiles: ['./client/src/tests/setup.js'],
        },
      },
    ],
  },
});
