import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';

export default defineConfig({
  plugins: [react()],
  // Relative asset paths so the build works from any folder or subpath
  // (e.g. https://<user>.github.io/Change-gps/).
  base: './',
  server: { port: 5173 },
  test: {
    environment: 'node',
    include: ['src/**/*.test.js'],
  },
});
