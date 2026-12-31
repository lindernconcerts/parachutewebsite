// Prüft das gebaute HTML in dist/. Vorher: npm run build
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readdirSync, readFileSync, existsSync, statSync } from 'node:fs';
import { join, relative } from 'node:path';
import { fileURLToPath } from 'node:url';
import sharp from 'sharp';

const root = fileURLToPath(new URL('..', import.meta.url));
const dist = join(root, 'dist');
assert.ok(existsSync(dist), 'dist/ fehlt, erst "npm run build" ausführen');

const { nextEdition } = JSON.parse(readFileSync(join(root, 'src/data/site.json'), 'utf8'));

const pages = readdirSync(dist, { recursive: true })
  .filter(f => f.endsWith('.html'))
  .map(f => ({
    path: '/' + f.replaceAll('\\', '/').replace(/index\.html$/, ''),
    html: readFileSync(join(dist, f), 'utf8'),
  }));
const page = path => {
  const found = pages.find(p => p.path === path);
  assert.ok(found, `Seite ${path} fehlt`);
  return found.html;
};
const text = html =>
  html
    .replace(/<(script|style)[\s\S]*?<\/\1>/g, ' ')
    .replace(/<[^>]+>/g, ' ')
    .replace(/&amp;/g, '&')
    .replace(/&#39;/g, "'")
    .replace(/&quot;/g, '"')
    .replace(/\s+/g, ' ');
const jsonLd = html =>
  [...html.matchAll(/<script type="application\/ld\+json">([\s\S]*?)<\/script>/g)].map(m => JSON.parse(m[1]));

function assertNowhere(needles, pick = p => text(p.html)) {
  for (const p of pages) {
    const haystack = pick(p);
    for (const needle of needles) {
      assert.ok(!haystack.includes(needle), `${p.path} enthält "${needle}"`);
    }
  }
}

test('keine veralteten Angaben zum Festivaljahr', () => {
  assertNowhere(
    ['Bis zum nächsten Jahr', 'Ticket für 2026', 'Festival 2026 findet', 'Festival 2026 steht', 'bevor es ausverkauft ist'],
    p => p.html,
  );
});

test('kein Kaufaufruf, solange es nichts zu kaufen gibt', { skip: nextEdition.ticketStatus !== 'soon' }, () => {
  assertNowhere(['Tickets sichern', 'Tickets kaufen', 'Tickets holen'], p => p.html);
});

test('Eventdaten der Startseite behaupten nichts Offenes', () => {
  const event = jsonLd(page('/')).find(d => d['@type'] === 'MusicEvent');
  assert.ok(event);
  assert.equal(event.startDate, nextEdition.date);
  assert.equal('performer' in event, nextEdition.lineup.length > 0);
  if (nextEdition.ticketStatus === 'soon') assert.ok(!('offers' in event));
});

test('Bedienung: Menü, Formular, Galerie und Bandfilter', () => {
  const tag = (html, id) => html.match(new RegExp(`<[^>]*\\sid="${id}"[^>]*>`))?.[0] ?? '';
  assert.match(tag(page('/'), 'mobile-menu'), /\sinert/);
  assertNowhere(['onerror=', 'onmouseover=', 'transition-all'], p => p.html);
  assert.doesNotMatch(tag(page('/kontakt/'), 'contact-form'), /novalidate/);
  assert.match(tag(page('/kontakt/'), 'cf-topic'), /<select[^>]*required/);
  assert.match(tag(page('/kontakt/'), 'cf-status'), /role="status"/);
  const library = page('/band-library/');
  assert.ok(!library.includes('az-btn'));
  assert.match(library, /<label[^>]*for="band-search-input"/);
  assert.match(library, /<label[^>]*for="year-select"/);
  assert.ok(text(library).includes('2020 (abgesagt)'));
});

test('echte Umlaute in allen sichtbaren Texten', () => {
  assertNowhere([
    'laeuft', 'heisst', 'Atmosphaere', 'schuetzt', 'fliess', ' gross ', 'Hoer', 'hoeren', 'Kanael', 'uenstig', 'Getraenke',
    'atuerlich', 'auptsaechlich', 'fuehren', 'zugaenglich', 'Jaehrige', 'rundsaetzlich', 'Sanitaere', 'fuehl', 'erklaeren',
    'Gaensehaut', 'waere', 'Haeufig', 'Hoehn', 'Gefuehl', 'gefuehl', 'schliess', 'Spass', 'schweiss', 'reissend', 'Klaenge', 'Einfluess',
  ], p => text(p.html) + (p.html.match(/<meta name="description"[^>]*>/)?.[0] ?? ''));
});

test('Partner ohne Logo erscheinen als Schriftzug', () => {
  assert.ok(!page('/partner/').includes('placeholder'));
  assert.ok(text(page('/partner/')).includes('Fahrschule Timm Niehoff'));
});

test('Bilder: Maße gesetzt, vorhanden, höchstens 250 KB', () => {
  for (const p of pages) {
    for (const [tag] of p.html.matchAll(/<img\b[^>]*>/g)) {
      assert.match(tag, /\swidth="\d+"/, `${p.path}: ${tag}`);
      assert.match(tag, /\sheight="\d+"/, `${p.path}: ${tag}`);
      const srcset = tag.match(/\ssrcset="([^"]*)"/)?.[1] ?? '';
      const urls = [tag.match(/\ssrc="([^"]*)"/)[1], ...srcset.split(', ').filter(Boolean).map(s => s.split(' ')[0])];
      for (const url of urls.filter(u => u.startsWith('/'))) {
        const file = join(dist, decodeURIComponent(url));
        assert.ok(existsSync(file), `${p.path}: ${url} fehlt`);
        const kb = statSync(file).size / 1024;
        assert.ok(kb <= 250, `${p.path}: ${url} hat ${Math.round(kb)} KB`);
      }
    }
  }
});

test('jede Seite hat genau eine H1 und einen eigenen Titel', () => {
  const titles = new Map();
  for (const p of pages) {
    assert.equal([...p.html.matchAll(/<h1\b/g)].length, 1, `${p.path}: H1`);
    const title = p.html.match(/<title>([^<]*)/)[1];
    assert.ok(title.includes('Parachute Festival Lindern'), `${p.path}: ${title}`);
    assert.ok(!titles.has(title), `${p.path} und ${titles.get(title)}: gleicher Titel`);
    titles.set(title, p.path);
  }
});

test('interne Links: enden auf / und führen irgendwohin', () => {
  for (const p of pages) {
    for (const [, href] of p.html.matchAll(/<a\b[^>]*\shref="(\/[^"]*)"/g)) {
      const [path, anchor] = href.split('#');
      assert.ok(path.endsWith('/'), `${p.path}: ${href}`);
      const target = pages.find(x => x.path === path);
      assert.ok(target, `${p.path}: ${href} gibt es nicht`);
      if (anchor) assert.ok(target.html.includes(`id="${anchor}"`), `${p.path}: ${href} ohne Ziel`);
    }
  }
});

test('404, Sitemap und robots.txt', () => {
  assert.ok(existsSync(join(dist, '404.html')));
  assert.ok(!existsSync(join(dist, 'sitemap.xml')));
  const sitemap = readFileSync(join(dist, 'sitemap-0.xml'), 'utf8');
  for (const path of ['agb', 'datenschutz', 'impressum', 'jugendschutz', '404']) {
    assert.ok(!sitemap.includes(`/${path}/`), `Sitemap enthält ${path}`);
  }
  assert.ok(sitemap.includes('https://parachutefestival.de/tickets/'));
  const robots = readFileSync(join(dist, 'robots.txt'), 'utf8');
  assert.ok(!robots.includes('Disallow'));
  assert.ok(robots.includes('ai-train=yes'));
});

test('Weiterleitungen führen auf bestehende Seiten', () => {
  const rules = readFileSync(join(dist, '_redirects'), 'utf8').split(/\r?\n/).filter(l => l.trim() && !l.startsWith('#')).map(l => l.trim().split(/\s+/));
  for (const [from, to, code] of rules) {
    assert.equal(code, '301', from);
    assert.ok(existsSync(join(dist, to)), `${from} führt auf ${to}, das es nicht gibt`);
    assert.ok(!pages.some(p => p.path === from), `${from} verdeckt eine Seite`);
  }
  const map = Object.fromEntries(rules);
  assert.equal(map['/unsere-partner'], '/partner/');
  assert.equal(map['/tickets.html'], '/tickets/');
  assert.equal(map['/sitemap.xml'], '/sitemap-index.xml');
});

test('Startseite: Fallschirm, Region, Plakate', () => {
  const home = page('/');
  assert.match(home, /<h1[^>]*>\s*Parachute Festival\s*(<[^>]+>\s*)*Lindern/);
  for (const words of ['Lastenfallschirm', 'Oldenburger Münsterland', `Lineup ${nextEdition.year}`]) {
    assert.ok(text(home).includes(words), words);
  }
  const photos = [...home.matchAll(/<img\b[^>]*data-festival[^>]*>/g)];
  assert.ok(photos.length >= 4, `nur ${photos.length} Festivalbilder`);
  assert.ok(!home.includes('radial-gradient'));
  if (nextEdition.lineup.length === 0) assert.ok(text(home).includes('Die ersten Bands geben wir bald bekannt.'));
});

test('Ticketseite: Stand zum Vorverkauf zuerst, Offenes fehlt', () => {
  const html = page('/tickets/');
  const main = text(html.slice(html.indexOf('<main')));
  assert.ok(main.includes(`Tickets ${nextEdition.year}`));
  const labels = [...html.matchAll(/<dt[^>]*>([^<]*)</g)].map(m => m[1]);
  assert.equal(labels.includes('Einlass'), nextEdition.doors !== null);
  if (nextEdition.ticketStatus === 'soon') assert.ok(main.indexOf('Der Vorverkauf startet') < main.indexOf('Abendkasse'));
  if (nextEdition.pricePresale === null) assert.ok(!labels.includes('Preis im Vorverkauf'));
  if (nextEdition.priceDoor === null) assert.ok(!labels.includes('Preis an der Abendkasse'));
  assertNowhere(['Ticketportal wird hier eingebettet']);
});

test('Vorschaubild für geteilte Links: 1200 × 630, höchstens 300 KB', async () => {
  for (const p of pages) {
    const url = p.html.match(/<meta property="og:image" content="https:\/\/parachutefestival\.de([^"]*)"/)?.[1];
    assert.ok(url, p.path);
    const file = join(dist, url);
    assert.ok(existsSync(file), `${p.path}: ${url} fehlt`);
    const { width, height } = await sharp(file).metadata();
    assert.deepEqual([width, height], [1200, 630], url);
    assert.ok(statSync(file).size <= 300 * 1024, url);
  }
});

test('Historie: je Jahrgang mit bekannten Bands eine Seite', () => {
  const history = JSON.parse(readFileSync(join(root, 'src/data/historie.json'), 'utf8'));
  const years = pages.map(p => p.path.match(/^\/historie\/(\d{4})\/$/)?.[1]).filter(Boolean).map(Number).sort();
  assert.deepEqual(years, history.filter(e => !e.upcoming && e.bands.length > 0).map(e => e.year).sort());
  // Stand 2026: diese 20. Kommt ein Jahr dazu, darf die Liste wachsen, aber nie schrumpfen
  for (const year of [2002, 2003, 2004, 2007, 2010, 2011, 2012, 2013, 2014, 2015, 2016, 2017, 2018, 2019, 2020, 2022, 2023, 2024, 2025, 2026]) {
    assert.ok(years.includes(year), `/historie/${year}/ fehlt`);
  }
  const sitemap = readFileSync(join(dist, 'sitemap-0.xml'), 'utf8');
  const overview = page('/historie/');
  const events = path => jsonLd(page(path)).filter(d => d['@type'] === 'MusicEvent');
  for (const year of years) {
    const entry = history.find(e => e.year === year);
    const path = `/historie/${year}/`;
    assert.ok(sitemap.includes(`https://parachutefestival.de${path}`), `Sitemap ohne ${path}`);
    assert.ok(overview.includes(`href="${path}"`), `Übersicht ohne ${path}`);
    assert.equal([...page(path).matchAll(/<h3\b/g)].length, entry.bands.length, `${path}: Bands`);
    assert.equal(events(path).length, entry.date && !entry.cancelled ? 1 : 0, `${path}: Eventdaten`);
  }
  assert.ok(text(page('/historie/2020/')).includes('Abgesagt'));
  assert.equal(events('/historie/2010/')[0].startDate, '2010-04-05');
  assert.ok(text(overview).includes('Wer hat noch ein Plakat von damals?'));
  assert.ok(text(overview).includes('Uns fehlen 2000, 2001, 2005, 2006, 2007, 2008 und 2009.') || years.length > 20);
});

test('Schriften liegen auf der eigenen Seite, Rechtstexte sagen nichts anderes', () => {
  assertNowhere(['Google Fonts', 'fonts.googleapis', 'fonts.gstatic'], p => p.html);
});
