#!/usr/bin/env node
// Generates the hub's QR codes as local SVGs in /qr/ and points the hub
// pages at them, so no card depends on a third-party QR service.
//
// Usage: node scripts/generate-qr.js
//
// For a new card, give its QR <img> the src
//   https://api.qrserver.com/v1/create-qr-code/?size=184x184&data=<encoded prod URL>
// (or any src under /qr/) and run this script: it writes /qr/<slug>.svg and
// rewrites the src. Existing /qr/ files are regenerated from the URL each run.
//
// QR encoder: qrcode-generator 1.4.4 by Kazuhiko Arase (MIT), vendored in
// scripts/vendor/ so the script needs no npm install.

const fs = require('fs');
const path = require('path');
const qrcode = require('./vendor/qrcode-generator.js');

const ROOT = path.resolve(__dirname, '..');
const ORIGIN = 'https://hlidacky-prototypes.vercel.app';
const PAGES = ['index.html', 'components/index.html'];
const MARGIN = 2; // modules of quiet zone; the cards add white padding around it

function slugFor(url) {
  const p = new URL(url).pathname.replace(/^\/|\/$/g, '');
  return p ? p.replace(/\//g, '-') : 'hub';
}

function svgFor(url) {
  const qr = qrcode(0, 'M');
  qr.addData(url);
  qr.make();
  const n = qr.getModuleCount();
  const size = n + MARGIN * 2;
  let d = '';
  for (let r = 0; r < n; r++) {
    // One rectangle per horizontal run of dark modules keeps the file small.
    for (let c = 0; c < n; c++) {
      if (!qr.isDark(r, c)) continue;
      let w = 1;
      while (c + w < n && qr.isDark(r, c + w)) w++;
      d += `M${c + MARGIN} ${r + MARGIN}h${w}v1h-${w}z`;
      c += w - 1;
    }
  }
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${size} ${size}" shape-rendering="crispEdges"><title>${url}</title><rect width="${size}" height="${size}" fill="#fff"/><path d="${d}" fill="#000"/></svg>\n`;
}

fs.mkdirSync(path.join(ROOT, 'qr'), { recursive: true });
const written = new Set();

for (const page of PAGES) {
  const file = path.join(ROOT, page);
  const html = fs.readFileSync(file, 'utf8');
  const out = html.replace(
    /src="https:\/\/api\.qrserver\.com\/v1\/create-qr-code\/\?[^"]*?data=([^"&]+)[^"]*"/g,
    (_, data) => {
      const url = decodeURIComponent(data);
      if (!url.startsWith(ORIGIN + '/')) throw new Error(`Unexpected QR target in ${page}: ${url}`);
      const slug = slugFor(url);
      fs.writeFileSync(path.join(ROOT, 'qr', slug + '.svg'), svgFor(url));
      written.add(slug);
      return `src="/qr/${slug}.svg"`;
    }
  );
  if (out !== html) fs.writeFileSync(file, out);
}

// Refresh every SVG already referenced from /qr/, so a change to the
// encoder settings above applies to all of them.
for (const page of PAGES) {
  const html = fs.readFileSync(path.join(ROOT, page), 'utf8');
  for (const [, slug] of html.matchAll(/src="\/qr\/([a-z0-9-]+)\.svg"/g)) {
    if (written.has(slug)) continue;
    // Each SVG carries its target URL in <title>; read it back from there.
    const svgPath = path.join(ROOT, 'qr', slug + '.svg');
    const url = fs.readFileSync(svgPath, 'utf8').match(/<title>([^<]+)<\/title>/)[1];
    fs.writeFileSync(svgPath, svgFor(url));
    written.add(slug);
  }
}

console.log(`Wrote ${written.size} QR codes to /qr/`);
