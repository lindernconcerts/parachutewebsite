import siteData from '@/data/site.json';
import type { Edition } from './season';

/** Das nächste Festival aus site.json, mit Typ. */
export const nextEdition = siteData.nextEdition as Edition;
