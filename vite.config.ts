import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';

// https://vitejs.dev/config/
export default defineConfig({
  root: 'frontend',
  publicDir: 'public',
  plugins: [react()],
  build: {
    outDir: '../dist',
    emptyOutDir: true,
  },
  preview: {
    allowedHosts: true,
  },
  server: {
    allowedHosts: true,
    fs: {
      allow: ['..'],
    },
  },
});

