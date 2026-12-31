import historieData from '@/data/historie.json';

const cancelledYears = new Set(historieData.filter(e => e.cancelled).map(e => e.year));

/** „2019“, aber „2020 (abgesagt)“ */
export function yearLabel(year: number): string {
  return cancelledYears.has(year) ? `${year} (abgesagt)` : String(year);
}
