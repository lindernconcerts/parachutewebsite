// Prüft das gebaute HTML in dist/. Vorher: npm run build
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readdirSync, readFileSync, existsSync } from 'node:fs';
import { join, relative } from 'node:path';
import { fileURLToPath } from 'node:url';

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
