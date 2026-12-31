// Alles, was sich aus den Angaben zum nächsten Festival (src/data/site.json) ableitet.

export type TicketStatus = 'soon' | 'open' | 'soldout';

export interface Edition {
  year: number;
  date: string;
  endDate: string;
  dateDisplay: string;
  location: string;
  ticketStatus: TicketStatus;
  ticketsUrl: string | null;
  presaleStart: string | null;
  doors: string | null;
  pricePresale: number | null;
  priceDoor: number | null;
  /** Band-IDs aus bands.json */
  lineup: string[];
}

const DAY = 24 * 60 * 60 * 1000;
const SITE = 'https://parachutefestival.de';

// en-CA liefert JJJJ-MM-TT
const berlinDate = new Intl.DateTimeFormat('en-CA', {
  timeZone: 'Europe/Berlin',
  year: 'numeric',
  month: '2-digit',
  day: '2-digit',
});

/** Kalendertage in Europe/Berlin bis zum Ziel. 0 = heute, negativ = vorbei. */
export function daysUntil(targetIso: string, now: Date): number {
  const day = (d: Date) => Date.parse(`${berlinDate.format(d)}T00:00:00Z`);
  return (day(new Date(targetIso)) - day(now)) / DAY;
}

export function daysLabel(targetIso: string, endIso: string, now: Date): string {
  const days = daysUntil(targetIso, now);
  if (days > 1) return `Noch ${days} Tage`;
  if (days === 1) return 'Morgen geht es los';
  // Das Festival läuft über Mitternacht
  if (days === 0 || (days < 0 && now < new Date(endIso))) return 'Heute!';
  return `Danke, das war ${berlinDate.format(new Date(targetIso)).slice(0, 4)}!`;
}

const CTA: Record<TicketStatus, { label: string; note: string }> = {
  soon: {
    label: 'Ticket-Infos',
    note: 'Der Vorverkauf startet später. Den Termin geben wir hier und auf Instagram bekannt.',
  },
  open: {
    label: 'Tickets sichern',
    note: 'Der Vorverkauf läuft. Online ist günstiger als an der Abendkasse.',
  },
  soldout: {
    label: 'Ausverkauft',
    note: 'Alle Tickets sind weg. Danke für euren Support!',
  },
};

/** presaleStart kommt als Text, zum Beispiel „1. Februar 2027“. */
export function ticketCta(status: TicketStatus, presaleStart: string | null = null): { label: string; note: string } {
  if (status === 'soon' && presaleStart) {
    return { ...CTA.soon, note: `Der Vorverkauf startet am ${presaleStart}.` };
  }
  return CTA[status];
}

/** 15 → „15 €“, 12.5 → „12,50 €“. null bleibt null (steht noch nicht fest). */
export function formatEuro(price: number | null): string | null {
  if (price === null) return null;
  const digits = Number.isInteger(price) ? 0 : 2;
  return `${price.toLocaleString('de-DE', { minimumFractionDigits: digits, maximumFractionDigits: digits })}\u00a0€`;
}

/** schema.org-Daten zum Festival. Was noch offen ist, fehlt, statt geraten zu werden. */
export function eventJsonLd(edition: Edition, bandNames: string[]): Record<string, unknown> {
  const event: Record<string, unknown> = {
    '@context': 'https://schema.org',
    '@type': 'MusicEvent',
    name: `Parachute Festival ${edition.year}`,
    description:
      'Ehrenamtliches Rock- und Punkfestival in Lindern (Oldenburg). Non-profit, handgemacht, seit 2000.',
    startDate: edition.date,
    endDate: edition.endDate,
    eventStatus: 'https://schema.org/EventScheduled',
    eventAttendanceMode: 'https://schema.org/OfflineEventAttendanceMode',
    location: {
      '@type': 'Place',
      name: 'Schützenplatz Lindern',
      address: {
        '@type': 'PostalAddress',
        streetAddress: 'Am Schützenpl.',
        addressLocality: 'Lindern',
        postalCode: '49699',
        addressRegion: 'Niedersachsen',
        addressCountry: 'DE',
      },
      geo: { '@type': 'GeoCoordinates', latitude: 52.8446, longitude: 7.7671 },
    },
    organizer: {
      '@type': 'Organization',
      name: 'Projektunterstützungsverein Lindern e.V.',
      url: SITE,
      email: 'lindernconcerts@gmail.com',
    },
    image: `${SITE}/images/og-${edition.year}.jpg`,
    url: `${SITE}/`,
  };
  if (bandNames.length > 0) {
    event.performer = bandNames.map(name => ({ '@type': 'MusicGroup', name }));
  }
  if (edition.ticketStatus === 'open' && edition.ticketsUrl && edition.pricePresale !== null) {
    event.offers = {
      '@type': 'Offer',
      url: edition.ticketsUrl,
      price: edition.pricePresale,
      priceCurrency: 'EUR',
      availability: 'https://schema.org/InStock',
    };
  }
  return event;
}
