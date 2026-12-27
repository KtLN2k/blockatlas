import { defineConfig, type Plugin } from 'vite';
import react from '@vitejs/plugin-react';
import { BRAND } from './src/lib/brand';

const policy = [
  "default-src 'self'",
  "script-src 'self'",
  "style-src 'self' 'unsafe-inline'",
  "img-src 'self' data: blob: https://tile.openstreetmap.org",
  "connect-src 'self'",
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

/** Puts the product's name into index.html. */
const brandNames: Plugin = {
  name: 'brand',
  transformIndexHtml: { order: 'pre', handler: (html) => html.replaceAll('%NAME%', BRAND.name).replaceAll('%TAGLINE%', BRAND.tagline) },
};

/** Tells the browser early about the two fonts every page needs. */
const preloadFonts: Plugin = {
  name: 'preload-fonts',
  apply: 'build',
  transformIndexHtml: { order: 'post', handler: (_html, ctx) => Object.keys(ctx.bundle ?? {})
    .filter((f) => /noto-sans-latin-wght-normal|arimo-latin-700/.test(f))
    .map((f) => ({ tag: 'link', attrs: { rel: 'preload', as: 'font', type: 'font/woff2', crossorigin: '', href: `/${f}` }, injectTo: 'head' as const })) },
};

export default defineConfig({ plugins: [react(), brandNames, contentPolicy, preloadFonts] });
