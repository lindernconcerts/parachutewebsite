import historieData from '@/data/historie.json';

export type HistoryEntry = (typeof historieData)[number];

/** Vergangene Jahrgänge, neueste zuerst. */
export const pastEditions = historieData.filter(e => !e.upcoming).sort((a, b) => b.year - a.year);

/** Das letzte Festival, das stattgefunden hat. */
export const lastEdition = pastEditions.find(e => !e.cancelled)!;

/** Eine eigene Seite bekommt jeder Jahrgang, dessen Bands wir kennen. */
export const hasPage = (edition: HistoryEntry): boolean => !edition.upcoming && edition.bands.length > 0;

const cancelledYears = new Set(historieData.filter(e => e.cancelled).map(e => e.year));

/** „2019“, aber „2020 (abgesagt)“ */
export function yearLabel(year: number): string {
  return cancelledYears.has(year) ? `${year} (abgesagt)` : String(year);
}

const MONTHS = ['Januar', 'Februar', 'März', 'April', 'Mai', 'Juni', 'Juli', 'August', 'September', 'Oktober', 'November', 'Dezember'];

/** „5. April 2010“ → „2010-04-05“, sonst null */
export function isoDate(date: string): string | null {
  const [, day, name, year] = date.match(/^(\d{1,2})\. (\S+) (\d{4})$/) ?? [];
  const month = MONTHS.indexOf(name ?? '') + 1;
  return month ? `${year}-${String(month).padStart(2, '0')}-${day!.padStart(2, '0')}` : null;
}
