import { test } from 'node:test';
import assert from 'node:assert/strict';
import { daysUntil, daysLabel, ticketCta, eventJsonLd, formatEuro } from '../src/lib/season.ts';

const T = '2027-04-24T17:00:00+02:00';
const edition = {
  year: 2027,
  date: T,
  endDate: '2027-04-25T02:00:00+02:00',
  dateDisplay: '24. April 2027',
  location: 'Schützenplatz, Lindern (Oldenburg)',
  ticketStatus: 'soon',
  ticketsUrl: null,
  presaleStart: null,
  doors: null,
  pricePresale: null,
  priceDoor: null,
  lineup: [],
};

test('daysUntil zählt Kalendertage in Berlin, nicht 24-Stunden-Blöcke', () => {
  assert.equal(daysUntil(T, new Date('2027-04-23T23:30:00+02:00')), 1);
  assert.equal(daysUntil(T, new Date('2027-04-24T00:10:00+02:00')), 0);
  // Zeitumstellung am 28.03.2027 darf keinen Tag verschlucken
  assert.equal(daysUntil(T, new Date('2027-03-27T12:00:00+01:00')), 28);
});

test('daysLabel deckt alle Phasen ab', () => {
  assert.equal(daysLabel(T, edition.endDate, new Date('2026-12-31T12:00:00+01:00')), 'Noch 114 Tage');
  assert.equal(daysLabel(T, edition.endDate, new Date('2027-04-22T12:00:00+02:00')), 'Noch 2 Tage');
  assert.equal(daysLabel(T, edition.endDate, new Date('2027-04-23T12:00:00+02:00')), 'Morgen geht es los');
  assert.equal(daysLabel(T, edition.endDate, new Date('2027-04-24T10:00:00+02:00')), 'Heute!');
  assert.equal(daysLabel(T, edition.endDate, new Date('2027-04-25T00:30:00+02:00')), 'Heute!');
  assert.equal(daysLabel(T, edition.endDate, new Date('2027-04-25T12:00:00+02:00')), 'Danke, das war 2027!');
});

test('ticketCta passt zum Status', () => {
  assert.equal(ticketCta('soon').label, 'Ticket-Infos');
  assert.equal(
    ticketCta('soon').note,
    'Der Vorverkauf startet später. Den Termin geben wir hier und auf Instagram bekannt.',
  );
  assert.equal(ticketCta('soon', '1. Februar 2027').note, 'Der Vorverkauf startet am 1. Februar 2027.');
  assert.equal(ticketCta('open', '1. Februar 2027').label, 'Tickets sichern');
  assert.equal(ticketCta('soldout').label, 'Ausverkauft');
});

test('eventJsonLd behauptet nichts, was noch offen ist', () => {
  const event = eventJsonLd(edition, []);
  assert.equal(event['@type'], 'MusicEvent');
  assert.equal(event.name, 'Parachute Festival 2027');
  assert.equal(event.startDate, T);
  assert.ok(!('performer' in event));
  assert.ok(!('offers' in event));
});

test('eventJsonLd nennt Bands und Tickets, sobald sie feststehen', () => {
  const open = { ...edition, ticketStatus: 'open', ticketsUrl: 'https://example.org/t', pricePresale: 15 };
  const event = eventJsonLd(open, ['Band A']);
  assert.deepEqual(event.performer, [{ '@type': 'MusicGroup', name: 'Band A' }]);
  assert.equal(event.offers.price, 15);
  assert.equal(event.offers.url, 'https://example.org/t');
  // offen, aber ohne Preis oder Link: lieber kein Angebot als ein halbes
  assert.ok(!('offers' in eventJsonLd({ ...open, pricePresale: null }, [])));
  assert.ok(!('offers' in eventJsonLd({ ...open, ticketsUrl: null }, [])));
});

test('formatEuro: glatte Beträge ohne Cent, Offenes bleibt offen', () => {
  assert.equal(formatEuro(15), '15\u00a0€');
  assert.equal(formatEuro(12.5), '12,50\u00a0€');
  assert.equal(formatEuro(null), null);
});
