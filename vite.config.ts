import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';

export default defineConfig({
  plugins: [react()],
  build: {
    // the three.js chunk (GlassLens3D) is large but lazy: it loads only near its section
    chunkSizeWarningLimit: 1100,
  },
});
