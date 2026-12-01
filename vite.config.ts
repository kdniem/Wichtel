import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';

// GitHub Pages hostet unter /<repo>/
export default defineConfig({
  base: process.env.VITE_BASE ?? '/Wichtel/',
  plugins: [react()],
});
