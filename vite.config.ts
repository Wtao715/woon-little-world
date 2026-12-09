import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';

export default defineConfig({
  plugins: [react()],
  base: './',
  build: {
    // The 3D island (three.js + React Three Fiber, ~280 KB gzipped) is one chunk of about 1 MB.
    // That is expected: it is loaded on demand after the page shell, and never by the 2D fallback.
    chunkSizeWarningLimit: 1200,
  },
});
