// Builds the Vandana link pages from the app's own content list, so the site never
// drifts from the app. Run from this repo's root:
//   node scripts/build-vandana.js ../Vandana/src/content/catalog.ts
// It rewrites vandana/ and .well-known/assetlinks.json. Commit and push the result.
//
// How a link works: https://ankurailabs.github.io/vandana/chalisa/<id>/
// - Vandana 1.1.0+ installed: Android opens the app directly (App Links, verified
//   through .well-known/assetlinks.json), so this page is never seen.
// - Otherwise the page shows the title (and gives WhatsApp a preview) with one button.
//   On Android the button opens the app if it is installed (older versions too, via the
//   vandana:// scheme) or the Play Store if it is not.

const fs = require('fs');
const path = require('path');

const catalogPath = process.argv[2];
if (!catalogPath) {
  console.error('Usage: node scripts/build-vandana.js <path to Vandana src/content/catalog.ts>');
  process.exit(1);
}

const PACKAGE = 'com.vandana.app';
const PLAY_URL = `https://play.google.com/store/apps/details?id=${PACKAGE}`;
const SITE = 'https://ankurailabs.github.io';

// Play app signing certificates (Play Console > Protected with Play > Play app signing).
// Both are listed: the key was upgraded, and phones that installed earlier may still
// carry the previous one.
const FINGERPRINTS = [
  'AA:D2:48:25:03:7A:10:CB:AA:50:C6:F9:AE:BF:57:38:21:72:64:F4:0F:6C:CB:1D:EF:78:59:D8:02:40:A0:CA', // current key
  'E9:9E:83:FB:00:BB:5E:E1:CF:F1:EF:BD:A2:9C:C8:22:37:80:D6:6E:F7:F4:3A:6D:8B:38:9E:87:D6:B5:2D:86', // previous key (7 Sept 2026)
];

// Read id and titles from the catalog source. Each entry lists id, titleDevanagari and
// titleEnglish in that order.
const source = fs.readFileSync(catalogPath, 'utf8');
const entryPattern = /id:\s*'([^']+)',\s*titleDevanagari:\s*'([^']+)',\s*titleEnglish:\s*'([^']+)'/g;
const entries = [];
for (const m of source.matchAll(entryPattern)) {
  entries.push({ id: m[1], hi: m[2], en: m[3] });
}
const declared = (source.match(/^\s{4}id:\s*'/gm) || []).length;
if (entries.length === 0 || entries.length !== declared) {
  console.error(`Read ${entries.length} entries but the catalog declares ${declared}. Check the catalog format.`);
  process.exit(1);
}

const escapeHtml = (s) =>
  s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');

// Android intent link: opens the app at this content if installed, else the fallback URL
const intentUrl = (appPath) =>
  `intent://${appPath}#Intent;scheme=vandana;package=${PACKAGE};S.browser_fallback_url=${encodeURIComponent(PLAY_URL)};end`;

function page({ title, subtitle, url, appPath }) {
  const t = escapeHtml(title);
  const s = escapeHtml(subtitle);
  return `<!DOCTYPE html>
<html lang="hi">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>${t}</title>
<meta name="description" content="${s}">
<meta property="og:title" content="${t}">
<meta property="og:description" content="${s}">
<meta property="og:url" content="${url}">
<meta property="og:image" content="${SITE}/vandana/icon.png">
<meta property="og:type" content="website">
<style>
  body { margin: 0; min-height: 100vh; display: flex; align-items: center; justify-content: center;
         background: #241004; color: #F4DCA9; font-family: "Noto Sans Devanagari", system-ui, sans-serif; }
  main { max-width: 26rem; padding: 2rem 1.5rem; text-align: center; }
  img { width: 96px; height: 96px; border-radius: 22px; }
  h1 { color: #E9B936; font-size: 1.9rem; line-height: 1.3; margin: 1.25rem 0 0.5rem; }
  p { font-size: 1.15rem; line-height: 1.5; margin: 0 0 1.75rem; }
  a.btn { display: block; background: #FF6B00; color: #1A0A00; font-weight: 700; font-size: 1.25rem;
          text-decoration: none; padding: 1rem 1.25rem; border-radius: 2rem; }
  a.alt { display: inline-block; margin-top: 1.25rem; color: #D99A20; font-size: 1.05rem; }
</style>
</head>
<body>
<main>
  <img src="/vandana/icon.png" alt="Vandana">
  <h1>${t}</h1>
  <p>${s}</p>
  <a class="btn" href="${appPath ? intentUrl(appPath) : PLAY_URL}">Vandana ऐप में खोलें / Open in Vandana</a>
  <a class="alt" href="${PLAY_URL}">Google Play से डाउनलोड करें / Get it on Google Play</a>
</main>
</body>
</html>
`;
}

const root = path.resolve(__dirname, '..');
const outDir = path.join(root, 'vandana');

// Start clean, so removed content does not leave old pages behind; keep the icon
const iconPath = path.join(outDir, 'icon.png');
const icon = fs.existsSync(iconPath) ? fs.readFileSync(iconPath) : null;
fs.rmSync(outDir, { recursive: true, force: true });
fs.mkdirSync(outDir, { recursive: true });
if (icon) fs.writeFileSync(iconPath, icon);

const subtitle = 'अर्थ सहित पढ़ें, Vandana ऐप में। मुफ़्त, बिना विज्ञापन। Read with meaning in the Vandana app. Free, no ads.';

fs.writeFileSync(
  path.join(outDir, 'index.html'),
  page({ title: 'Vandana: चालीसा, आरती, मंत्र, पंचांग', subtitle, url: `${SITE}/vandana/`, appPath: null }),
);

for (const e of entries) {
  const dir = path.join(outDir, 'chalisa', e.id);
  fs.mkdirSync(dir, { recursive: true });
  fs.writeFileSync(
    path.join(dir, 'index.html'),
    page({
      title: `${e.hi} | ${e.en}`,
      subtitle,
      url: `${SITE}/vandana/chalisa/${e.id}/`,
      appPath: `chalisa/${e.id}`,
    }),
  );
}

const wellKnown = path.join(root, '.well-known');
fs.mkdirSync(wellKnown, { recursive: true });
fs.writeFileSync(
  path.join(wellKnown, 'assetlinks.json'),
  JSON.stringify(
    [
      {
        relation: ['delegate_permission/common.handle_all_urls'],
        target: { namespace: 'android_app', package_name: PACKAGE, sha256_cert_fingerprints: FINGERPRINTS },
      },
    ],
    null,
    2,
  ) + '\n',
);

console.log(`Built ${entries.length} content pages, the Vandana landing page and assetlinks.json`);
