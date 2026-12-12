// Builds the Vandana pages from the app's own content files, so the site never drifts
// from the app and every word on it is the text already reviewed for the app.
// Run from this repo's root (needs the Vandana repo with node_modules installed):
//   node scripts/build-vandana.js ../Vandana/src/content/catalog.ts
// It rewrites vandana/, sitemap.xml, robots.txt and .well-known/assetlinks.json.
// Commit and push the result.
//
// How a link works: https://ankurailabs.github.io/vandana/chalisa/<id>/
// - Vandana 1.1.0+ installed: Android opens the app directly (App Links, verified
//   through .well-known/assetlinks.json), so this page is never seen.
// - Otherwise the page shows the full text with meaning (so it can be found through
//   Google search) and buttons to open the app or get it from Google Play.
// Never rename the /vandana/chalisa/<id>/ path: the 1.1.0 app and every shared link use it.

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

// Load the app's TypeScript content directly, using the TypeScript compiler from the
// Vandana repo, so this script needs no build step and no copy of the content.
const contentDir = path.dirname(path.resolve(catalogPath));
const ts = require(path.resolve(contentDir, '..', '..', 'node_modules', 'typescript'));
require.extensions['.ts'] = (module, filename) => {
  const out = ts.transpileModule(fs.readFileSync(filename, 'utf8'), {
    fileName: filename,
    compilerOptions: { module: ts.ModuleKind.CommonJS, target: ts.ScriptTarget.ES2020 },
  });
  module._compile(out.outputText, filename);
};
const { getCatalog, getVerses } = require(path.join(contentDir, 'repository.ts'));

const entries = getCatalog();
const missing = entries.filter((e) => getVerses(e.id).length === 0).map((e) => e.id);
if (entries.length === 0 || missing.length) {
  console.error(`Content missing for: ${missing.join(', ') || 'the whole catalog'}`);
  process.exit(1);
}

const SECTION = { doha: 'दोहा', chaupai: 'चौपाई', stanza: 'श्लोक', mantra: 'मंत्र', stotra: 'स्तोत्र' };
const CATEGORY = {
  chalisa: { hi: 'चालीसा', en: 'Chalisa' },
  aarti: { hi: 'आरती', en: 'Aarti' },
  mantra: { hi: 'मंत्र', en: 'Mantra' },
  stotra: { hi: 'स्तोत्र', en: 'Stotra' },
};

const esc = (s) =>
  String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');

// Android intent link: opens the app at this content if installed, else the Play Store
const intentUrl = (appPath) =>
  `intent://${appPath}#Intent;scheme=vandana;package=${PACKAGE};S.browser_fallback_url=${encodeURIComponent(PLAY_URL)};end`;

const STYLE = `
  * { box-sizing: border-box; }
  body { margin: 0; background: #241004; color: #F4DCA9;
         font-family: "Noto Sans Devanagari", system-ui, sans-serif; }
  main { max-width: 40rem; margin: 0 auto; padding: 1.25rem 1.25rem 3rem; }
  a { color: #E9B936; }
  header.top { display: flex; align-items: center; gap: 0.75rem; padding-bottom: 1rem;
               border-bottom: 1px solid #4A2A10; }
  header.top img { width: 44px; height: 44px; border-radius: 11px; }
  header.top a.brand { color: #E9B936; font-size: 1.3rem; font-weight: 700; text-decoration: none; flex: 1; }
  a.small { background: #FF6B00; color: #1A0A00; font-weight: 700; text-decoration: none;
            padding: 0.55rem 1rem; border-radius: 2rem; font-size: 1rem; white-space: nowrap; }
  h1 { color: #E9B936; font-size: 2rem; line-height: 1.3; margin: 1.5rem 0 0.25rem; }
  p.sub { color: #D9B77E; font-size: 1.1rem; margin: 0 0 1.5rem; }
  section.verse { padding: 1.1rem 0; border-bottom: 1px solid #3A200A; }
  .label { color: #D99A20; font-size: 0.95rem; font-weight: 700; margin-bottom: 0.4rem; }
  h2 { color: #E9B936; font-size: 1.35rem; margin: 0 0 0.5rem; }
  .lines { font-size: 1.3rem; line-height: 1.5; color: #FFE7B8; }
  .roman { font-size: 1.05rem; line-height: 1.5; color: #C9A878; margin-top: 0.4rem; font-style: italic; }
  .meaning { font-size: 1.15rem; line-height: 1.55; margin-top: 0.7rem; }
  .meaning.en { color: #D9C29A; }
  .note { font-size: 1.05rem; color: #D9B77E; margin-top: 0.5rem; }
  .cta { margin-top: 2rem; padding: 1.5rem; background: #321806; border-radius: 1.25rem; text-align: center; }
  .cta p { font-size: 1.15rem; line-height: 1.5; margin: 0 0 1.25rem; }
  a.btn { display: block; background: #FF6B00; color: #1A0A00; font-weight: 700; font-size: 1.2rem;
          text-decoration: none; padding: 1rem 1.25rem; border-radius: 2rem; }
  a.alt { display: inline-block; margin-top: 1rem; color: #D99A20; font-size: 1.05rem; }
  ul.list { list-style: none; padding: 0; margin: 0 0 1.5rem; }
  ul.list li { border-bottom: 1px solid #3A200A; }
  ul.list a { display: block; padding: 0.8rem 0; text-decoration: none; font-size: 1.25rem; }
  ul.list span { display: block; color: #C9A878; font-size: 1rem; }
`;

function shell({ title, description, url, body }) {
  return `<!DOCTYPE html>
<html lang="hi">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>${esc(title)}</title>
<meta name="description" content="${esc(description)}">
<link rel="canonical" href="${url}">
<meta property="og:title" content="${esc(title)}">
<meta property="og:description" content="${esc(description)}">
<meta property="og:url" content="${url}">
<meta property="og:image" content="${SITE}/vandana/icon.png">
<meta property="og:type" content="website">
<style>${STYLE}</style>
</head>
<body>
<main>
${body}
</main>
</body>
</html>
`;
}

const topBar = (appPath) => `<header class="top">
  <img src="/vandana/icon.png" alt="Vandana">
  <a class="brand" href="/vandana/">Vandana</a>
  <a class="small" href="${appPath ? intentUrl(appPath) : PLAY_URL}">ऐप में खोलें</a>
</header>`;

const appCard = (appPath) => `<div class="cta">
  <p>रोज़ के पाठ के लिए Vandana ऐप: अर्थ सहित पाठ, जप माला, पंचांग और त्योहार। मुफ़्त, बिना विज्ञापन।<br>
  Vandana app for daily paath: meaning, japa mala, panchang and festivals. Free, no ads.</p>
  <a class="btn" href="${appPath ? intentUrl(appPath) : PLAY_URL}">Vandana ऐप में खोलें / Open in Vandana</a>
  <a class="alt" href="${PLAY_URL}">Google Play से डाउनलोड करें / Get it on Google Play</a>
</div>`;

function verseHtml(v) {
  const parts = [];
  if (v.mantraName) {
    parts.push(`<h2>${esc(v.mantraName.hi)}</h2>`);
  } else {
    parts.push(`<div class="label">${SECTION[v.sectionType] || ''} ${v.sequenceNumber}</div>`);
  }
  parts.push(`<div class="lines">${v.lines.map(esc).join('<br>')}</div>`);
  if (v.transliteration && v.transliteration.length) {
    parts.push(`<div class="roman" lang="en">${v.transliteration.map(esc).join('<br>')}</div>`);
  }
  if (v.meanings && v.meanings.hi) parts.push(`<div class="meaning">${esc(v.meanings.hi)}</div>`);
  if (v.meanings && v.meanings.en) parts.push(`<div class="meaning en" lang="en">${esc(v.meanings.en)}</div>`);
  if (v.usageNote && v.usageNote.hi) parts.push(`<div class="note">${esc(v.usageNote.hi)}</div>`);
  return `<section class="verse">\n${parts.join('\n')}\n</section>`;
}

function contentPage(e) {
  const verses = getVerses(e.id);
  const hasMeaning = verses.some((v) => v.meanings && v.meanings.hi);
  const appPath = `chalisa/${e.id}`;
  const url = `${SITE}/vandana/chalisa/${e.id}/`;
  // Aartis carry no meaning, so their pages promise only the words
  const title = hasMeaning
    ? `${e.titleDevanagari} अर्थ सहित | ${e.titleEnglish} Lyrics with Meaning`
    : `${e.titleDevanagari} | ${e.titleEnglish} Lyrics`;
  const firstLine = verses[0].lines[0];
  const description = hasMeaning
    ? `${e.titleDevanagari} के पूरे बोल, हिंदी और English अर्थ सहित। ${firstLine} Full ${e.titleEnglish} lyrics with meaning.`
    : `${e.titleDevanagari} के पूरे बोल। ${firstLine} Full ${e.titleEnglish} lyrics in Hindi and English.`;
  const byline = e.author && e.author !== 'पारंपरिक' ? `रचना: ${e.author} · ` : '';
  const body = `${topBar(appPath)}
<h1>${esc(e.titleDevanagari)}</h1>
<p class="sub">${esc(byline)}${esc(e.titleEnglish)}${hasMeaning ? ' · अर्थ सहित / with meaning' : ''}</p>
${verses.map(verseHtml).join('\n')}
${appCard(appPath)}
<p class="sub" style="margin-top:2rem"><a href="/vandana/">सभी चालीसा, आरती, मंत्र और स्तोत्र / All texts</a></p>`;
  return shell({ title, description, url, body });
}

function indexPage() {
  const groups = Object.keys(CATEGORY)
    .map((cat) => {
      const items = entries.filter((e) => e.category === cat);
      if (!items.length) return '';
      const li = items
        .map((e) => `<li><a href="/vandana/chalisa/${e.id}/">${esc(e.titleDevanagari)}<span>${esc(e.titleEnglish)}</span></a></li>`)
        .join('\n');
      return `<h2 style="margin-top:2rem">${CATEGORY[cat].hi} / ${CATEGORY[cat].en}</h2>\n<ul class="list">\n${li}\n</ul>`;
    })
    .join('\n');
  const body = `${topBar(null)}
<h1>चालीसा, आरती, मंत्र और स्तोत्र अर्थ सहित</h1>
<p class="sub">Chalisa, aarti, mantra and stotra lyrics with meaning, from the Vandana app.</p>
${appCard(null)}
${groups}`;
  return shell({
    title: 'Vandana: चालीसा, आरती, मंत्र, स्तोत्र अर्थ सहित | Lyrics with Meaning',
    description: 'हनुमान चालीसा, शिव चालीसा, आरती, मंत्र और स्तोत्र के पूरे बोल अर्थ सहित। Chalisa, aarti, mantra and stotra lyrics with meaning. Free Vandana app, no ads.',
    url: `${SITE}/vandana/`,
    body,
  });
}

const root = path.resolve(__dirname, '..');
const outDir = path.join(root, 'vandana');

// Start clean, so removed content does not leave old pages behind; keep the icon
const iconPath = path.join(outDir, 'icon.png');
const icon = fs.existsSync(iconPath) ? fs.readFileSync(iconPath) : null;
fs.rmSync(outDir, { recursive: true, force: true });
fs.mkdirSync(outDir, { recursive: true });
if (icon) fs.writeFileSync(iconPath, icon);

fs.writeFileSync(path.join(outDir, 'index.html'), indexPage());
for (const e of entries) {
  const dir = path.join(outDir, 'chalisa', e.id);
  fs.mkdirSync(dir, { recursive: true });
  fs.writeFileSync(path.join(dir, 'index.html'), contentPage(e));
}

// Sitemap and robots.txt tell Google which pages exist
const urls = [`${SITE}/vandana/`, ...entries.map((e) => `${SITE}/vandana/chalisa/${e.id}/`)];
fs.writeFileSync(
  path.join(root, 'sitemap.xml'),
  `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${urls
    .map((u) => `  <url><loc>${u}</loc></url>`)
    .join('\n')}\n</urlset>\n`,
);
fs.writeFileSync(path.join(root, 'robots.txt'), `User-agent: *\nAllow: /\n\nSitemap: ${SITE}/sitemap.xml\n`);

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

console.log(`Built ${entries.length} content pages, the index page, sitemap.xml, robots.txt and assetlinks.json`);
