import siteData from '@/data/site.json';
import { ticketCta, type Edition } from './season';

/** Das nächste Festival aus site.json, mit Typ. */
export const nextEdition = siteData.nextEdition as Edition;

if (nextEdition.ticketStatus === 'open' && !nextEdition.ticketsUrl) {
  throw new Error('site.json: ticketStatus steht auf "open", aber ticketsUrl (Link zu Eventfrog) fehlt.');
}

/** Knopftext und Hinweis zum aktuellen Stand des Vorverkaufs. */
export const cta = ticketCta(nextEdition.ticketStatus, nextEdition.presaleStart);
