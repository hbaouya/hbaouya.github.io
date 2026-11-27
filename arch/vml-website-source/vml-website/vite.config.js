import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';

// base './' makes every asset path relative, so the same build works at
// https://<user>.github.io/<repo>/ , at https://<user>.github.io/ or on any other host.
// Set VITE_BASE (e.g. VITE_BASE=/vml/ npm run build) only if you need absolute paths.
export default defineConfig({
  base: process.env.VITE_BASE || './',
  plugins: [react()],
});
