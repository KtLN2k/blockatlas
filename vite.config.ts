import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';
// Root base for Cloudflare Pages; the GitHub Pages fallback workflow sets
// VITE_BASE=/blockatlas/ so assets resolve under the project subpath.
export default defineConfig({ plugins: [react()], base: (globalThis as any).process?.env?.VITE_BASE || '/' });
