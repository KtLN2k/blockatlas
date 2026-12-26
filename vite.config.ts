import { defineConfig, type Plugin } from 'vite';
import react from '@vitejs/plugin-react';

const env: Record<string, string | undefined> = (globalThis as any).process?.env ?? {};
// The GitHub Pages copy is served from a subfolder and has no backend, so its
// workflow sets VITE_BASE and points VITE_API_BASE at the Cloudflare site.
const base = env.VITE_BASE || '/';
const api = env.VITE_API_BASE || '';

const policy = [
  "default-src 'self'",
  "script-src 'self'",
  "style-src 'self' 'unsafe-inline'",
  "img-src 'self' data: blob: https://tile.openstreetmap.org",
  `connect-src 'self'${api ? ` ${api}` : ''}`,
  "object-src 'none'",
  "base-uri 'none'",
  "form-action 'self'",
].join('; ');

const contentPolicy: Plugin = {
  name: 'content-policy',
  apply: 'build',
  transformIndexHtml: () => [
    { tag: 'meta', attrs: { 'http-equiv': 'Content-Security-Policy', content: policy }, injectTo: 'head-prepend' },
  ],
};

export default defineConfig({ plugins: [react(), contentPolicy], base });
