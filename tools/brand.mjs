// Run after changing src/lib/brand.ts: `npm run brand`.
// Builds the site, makes the picture that shared links show (public/og.jpg) from
// the real home page, and says what else carries the name.
import { execSync, spawn } from 'node:child_process';
import { chromium } from '@playwright/test';

execSync('npm run build', { stdio: 'inherit' });
const server = spawn('npx', ['vite', 'preview', '--port', '4301', '--strictPort'], { detached: true, stdio: 'ignore' });
await new Promise((r) => setTimeout(r, 2500));
const browser = await chromium.launch({ executablePath: process.env.CHROME || '/usr/bin/google-chrome', args: ['--no-sandbox'] });
const page = await browser.newPage({ viewport: { width: 1200, height: 630 }, reducedMotion: 'reduce' });
await page.goto('http://localhost:4301/');
await page.evaluate(() => document.fonts.ready);
await page.addStyleTag({ content: '.site-header,.hero .actions,.stats,.skip{display:none!important}.hero .wrap{min-height:630px!important;grid-template-columns:1fr 512px!important;gap:20px!important;width:1090px!important}.hero-text{padding-top:130px!important}.hero-art{zoom:1!important;top:-12px;left:6px!important}.hero{height:630px;overflow:hidden}' });
await page.waitForTimeout(400);
await page.screenshot({ path: 'public/og.jpg', type: 'jpeg', quality: 86 });
await browser.close();
process.kill(-server.pid);
execSync('npm run build', { stdio: 'ignore' });
console.log('\nDone. Still to do by hand: the headings in README.md and CLAUDE.md, and new comparison pictures:\n  npx playwright test visual --update-snapshots=all');
