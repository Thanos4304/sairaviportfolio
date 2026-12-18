import { cpSync, readFileSync, writeFileSync } from 'node:fs';

// Keep preview links and search results pointing to the production domain.
const hostname = process.env.VERCEL_PROJECT_PRODUCTION_URL || process.env.VERCEL_URL;
const base = hostname ? new URL('https://' + hostname).origin : '';
cpSync('site', 'dist', { recursive: true });
const html = readFileSync('site/index.html', 'utf8');
if (base) {
  writeFileSync('dist/index.html', html
    .replace('property="og:image" content="assets/social.jpg"', 'property="og:image" content="' + base + '/assets/social.jpg"')
    .replace('property="og:url" content="/"', 'property="og:url" content="' + base + '/"')
    .replace('rel="canonical" href="/"', 'rel="canonical" href="' + base + '/"'));
}
