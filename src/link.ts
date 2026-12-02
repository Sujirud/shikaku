// The address bar and shared links name the puzzle being played.
import { openedOn } from './core/daily';
import { type Identity, type PuzzleLink, parseQuery, toQuery } from './core/identity';

/** The puzzle the page's link opens on the device's date, if any. */
export function linkedPuzzle(today: string): PuzzleLink | null {
  const link = parseQuery(location.search);
  return link && openedOn(link, today);
}

/** Points the address bar at the puzzle without adding a history entry, so Back leaves the game. */
export function showInAddressBar(identity: Identity) {
  try {
    history.replaceState(null, '', `?${toQuery(identity)}`);
  } catch {
    // Some browsers limit history changes on file://; the link still works from Share.
  }
}

/**
 * The address to share puzzles from: the hosted site, so a link made from a copy opened from disk
 * works for anyone. Without one, the page's own address when it is on the web; never a local path.
 */
function shareBase(): string | null {
  if (import.meta.env.VITE_SITE_URL) return import.meta.env.VITE_SITE_URL;
  return location.protocol === 'https:' || location.protocol === 'http:' ? location.origin + location.pathname : null;
}

export const canShare = shareBase() !== null;

export function shareLink(identity: Identity): string {
  return `${shareBase()}?${toQuery(identity)}`;
}
