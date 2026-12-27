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
  "frame-src 'none'",
  "worker-src 'none'",
  "manifest-src 'self'",
].join('; ');

const contentPolicy: Plugin = {
  name: 'content-policy',
  apply: 'build',
  transformIndexHtml: () => [
    // Which version this is, so a check can tell that the newest one is live.
    { tag: 'meta', attrs: { name: 'version', content: process.env.CF_PAGES_COMMIT_SHA ?? process.env.GITHUB_SHA ?? 'local' }, injectTo: 'head' },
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

/**
 * The page for addresses that do not exist. With it, Cloudflare answers 404
 * instead of sending the home page in place of a missing file.
 */
const notFound: Plugin = {
  name: 'not-found',
  apply: 'build',
  closeBundle: async () => {
    const { readFile, writeFile } = await import('node:fs/promises');
    const html = await readFile('dist/index.html', 'utf8');
    await writeFile('dist/404.html', html.replace(/<link rel="canonical"[^>]*>/, '<meta name="robots" content="noindex" />').replace(/<title>[^<]*/, `<title>Page not found · ${BRAND.name}`));
  },
};

export default defineConfig({ plugins: [react(), brandNames, contentPolicy, preloadFonts, notFound] });
