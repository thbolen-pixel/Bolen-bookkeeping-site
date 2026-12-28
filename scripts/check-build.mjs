// Launch checks on the built site. Runs after every Netlify build and fails the
// deploy if a rule from the SEO spec is broken.
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const dist = fileURLToPath(new URL('../dist/', import.meta.url));
const read = (p) => fs.readFileSync(path.join(dist, p), 'utf8');
const files = fs.readdirSync(dist, { recursive: true }).map((f) => String(f).replaceAll('\\', '/'));
const pages = files.filter((f) => f.endsWith('.html'));
const reviews = JSON.parse(fs.readFileSync(new URL('../src/data/reviews.json', import.meta.url), 'utf8'));
const origin = 'https://bolenbookkeeping.com';
const errors = [];
const fail = (page, msg) => errors.push(`${page}: ${msg}`);
const decode = (s) => s.replace(/&#39;|&#x27;/g, "'").replace(/&quot;/g, '"').replace(/&lt;/g, '<').replace(/&gt;/g, '>').replace(/&amp;/g, '&');
const url = (f) => '/' + f.replace(/index\.html$/, '');

const expected = ['index.html', '404.html', ...['attorneys', 'services', 'services/bookkeeping', 'services/catch-up-bookkeeping', 'services/payroll', 'about', 'contact-us', 'privacy', 'thank-you'].map((p) => `${p}/index.html`)];
for (const p of expected) if (!pages.includes(p)) fail(p, 'page is missing');
for (const p of pages) if (!expected.includes(p)) fail(p, 'unexpected page');
for (const f of ['robots.txt', '_redirects', 'sitemap.xml', 'images/og-default.jpg', 'images/logo.png']) if (!files.includes(f)) fail(f, 'file is missing');

// Words that must never ship, in any text file.
for (const f of files.filter((f) => /\.(html|xml|txt|js|css|json)$/.test(f) || f === '_redirects')) {
  const s = read(f);
  for (const w of ['filler', 'godaddy', 'NEEDS CLIENT CONFIRMATION', 'lorem', 'nonprofit', 'non-profit', '30-minute', 'aggregateRating', 'FAQPage', 'streetAddress', 'postalCode']) {
    if (s.toLowerCase().includes(w.toLowerCase())) fail(f, `contains "${w}"`);
  }
  if (/Quickbooks|Quick Books/.test(s)) fail(f, 'misspells QuickBooks');
}

const seen = { title: new Map(), description: new Map(), canonical: new Map() };
const unique = (kind, value, page) => {
  if (seen[kind].has(value)) fail(page, `${kind} is the same as ${seen[kind].get(value)}`);
  seen[kind].set(value, page);
};
const ids = Object.fromEntries(pages.map((p) => [url(p), new Set([...read(p).matchAll(/\sid="([^"]+)"/g)].map((m) => m[1]))]));

for (const p of pages) {
  const h = read(p);
  const one = (re) => { const m = h.match(re); return m && decode(m[1]); };
  const title = one(/<title>([^<]*)<\/title>/) ?? '';
  const description = one(/<meta name="description" content="([^"]*)"/) ?? '';
  if (!title || title.length > 60) fail(p, `title is ${title.length} characters`);
  if (!description || description.length > 155) fail(p, `description is ${description.length} characters`);
  unique('title', title, p);
  unique('description', description, p);
  if (one(/property="og:title" content="([^"]*)"/) !== title) fail(p, 'og:title does not match');
  if (p !== '404.html') {
    const canonical = one(/<link rel="canonical" href="([^"]*)"/);
    if (canonical !== origin + url(p)) fail(p, `canonical is ${canonical}`);
    unique('canonical', canonical, p);
  }
  if (h.includes('content="noindex"') !== (p === 'thank-you/index.html')) fail(p, 'noindex is wrong');
  if (!h.includes('<html lang="en-US"')) fail(p, 'lang is wrong');

  const levels = [...h.matchAll(/<h([1-6])[\s>]/g)].map((m) => +m[1]);
  if (levels.filter((l) => l === 1).length !== 1 || levels[0] !== 1) fail(p, 'needs exactly one H1, first');
  levels.forEach((l, i) => { if (i && l > levels[i - 1] + 1) fail(p, `heading jumps from H${levels[i - 1]} to H${l}`); });

  const types = [];
  for (const [, json] of h.matchAll(/<script type="application\/ld\+json">([\s\S]*?)<\/script>/g)) {
    try { const o = JSON.parse(json); types.push(...(o['@graph'] ?? [o]).map((n) => n['@type'])); } catch { fail(p, 'JSON-LD does not parse'); }
  }
  const need = p === 'index.html' ? ['AccountingService', 'Person', 'WebSite'] : p === '404.html' ? [] : ['BreadcrumbList'];
  if (/^(services|attorneys)\//.test(p)) need.push('Service');
  for (const t of need) if (!types.includes(t)) fail(p, `JSON-LD is missing ${t}`);

  for (const [img] of h.matchAll(/<img [^>]*>/g)) for (const a of ['alt', 'width', 'height']) if (!new RegExp(`\\s${a}(=|\\s|>)`).test(img)) fail(p, `image has no ${a}`);
  for (const [, href] of h.matchAll(/<a [^>]*href="([^"]+)"/g)) {
    if (/^(https?:|tel:|sms:|mailto:)/.test(href)) continue;
    const [to, hash] = href.split('#');
    const target = to || url(p);
    if (!ids[target]) fail(p, `broken link ${href}`);
    else if (hash && !ids[target].has(hash)) fail(p, `link to missing section ${href}`);
  }

  // Copy rules. Client reviews are quoted word for word, so they are skipped.
  let text = decode(h.replace(/<(script|style|svg)\b[\s\S]*?<\/\1>/g, ' ').replace(/<blockquote>[\s\S]*?<\/blockquote>/g, ' ').replace(/<[^>]+>/g, ' ')).replace(/’/g, "'").replace(/\s+/g, ' ');
  for (const [re, why] of [
    [/\bour team\b|\bour bookkeepers\b/i, 'says "our team"'],
    [/\baccountants?\b|\bCPA\b/i, 'says accountant'],
    [/ProAdvisor|\bcertified\b/i, 'claims a certification'],
    [/end-to-end/i, 'says end-to-end'],
    [/audit-proof|keep you compliant|guarantee/i, 'promises compliance'],
    [/located in Redding|Redding office/i, 'implies a Redding office'],
    [/\bfil(?:e|es|ed|ing)\b(?:(?!payroll)[^.?!]){0,24}\btax/i, 'tax filing without "payroll"'],
    [/Learn more/i, 'uses "Learn more"'],
  ]) { const m = text.match(re); if (m) fail(p, `${why}: "${m[0]}"`); }
  if (p === 'attorneys/index.html' && /\$\s?400/.test(h)) fail(p, 'shows a price');

  const js = [...h.matchAll(/<script(?![^>]*ld\+json)[^>]*>([\s\S]*?)<\/script>/g)].reduce((n, m) => n + m[1].length, 0);
  if (js > 20480) fail(p, `has ${js} bytes of script`);
}

const home = decode(read('index.html'));
for (const r of reviews) for (const t of r.text) if (!home.includes(t)) fail('index.html', `review by ${r.name} is not word for word`);
const sitemap = [...read('sitemap.xml').matchAll(/<loc>([^<]+)/g)].map((m) => m[1]).sort().join();
const indexable = pages.filter((p) => !['404.html', 'thank-you/index.html'].includes(p)).map((p) => origin + url(p)).sort().join();
if (sitemap !== indexable) fail('sitemap.xml', 'does not list exactly the indexable pages');
const contact = read('contact-us/index.html');
for (const s of ['name="contact"', 'data-netlify="true"', 'netlify-honeypot="bot-field"', 'action="/thank-you/"', 'name="form-name" value="contact"', 'Social Security numbers', 'href="/privacy/"']) if (!contact.includes(s)) fail('contact-us', `form is missing ${s}`);
if (/type="file"/.test(contact)) fail('contact-us', 'has a file upload');

if (errors.length) { console.error(`${errors.length} launch check(s) failed:\n- ${errors.join('\n- ')}`); process.exit(1); }
console.log(`All launch checks passed on ${pages.length} pages.`);
