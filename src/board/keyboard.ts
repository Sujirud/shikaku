// Which keys do what, apart from the DOM so the rules can be tested.

/** The parts of a keyboard event the rules read. */
export type Key = Pick<KeyboardEvent, 'key' | 'code' | 'ctrlKey' | 'metaKey' | 'shiftKey' | 'altKey'>;

/** Shortcuts that work anywhere on the page except in text fields. */
export type Shortcut = 'undo' | 'redo' | 'zoomIn' | 'zoomOut' | 'zoomFit';

/** Keys the board takes while it has the focus. Space confirms too, but on release (see Stage). */
export type BoardKey = { type: 'move'; dx: number; dy: number } | { type: 'confirm' } | { type: 'remove' };

/**
 * The key as a Latin character. On a layout whose keys type other scripts (Thai, for example),
 * the physical key stands in, so Ctrl+Z and the zoom keys stay where players expect them.
 */
function character(e: Key): string {
  if (/^[\x20-\x7e]$/.test(e.key)) return e.key.toLowerCase();
  const physical: Record<string, string> = { Equal: '=', Minus: '-', Digit0: '0', NumpadAdd: '+', NumpadSubtract: '-', Numpad0: '0' };
  return physical[e.code] ?? e.code.replace(/^Key/, '').toLowerCase();
}

export function shortcut(e: Key): Shortcut | null {
  const c = character(e);
  if (e.altKey) return null;
  if (e.ctrlKey || e.metaKey) {
    if (c === 'z') return e.shiftKey ? 'redo' : 'undo';
    // ⌘Y opens the history in Mac browsers, so only Ctrl+Y redoes.
    if (c === 'y' && e.ctrlKey && !e.shiftKey) return 'redo';
    // Ctrl or ⌘ with + - 0 zooms the page itself, which stays the browser's.
    return null;
  }
  if (c === '+' || c === '=') return 'zoomIn';
  if (c === '-') return 'zoomOut';
  if (c === '0') return 'zoomFit';
  return null;
}

const ARROWS: Record<string, [number, number]> = { ArrowLeft: [-1, 0], ArrowRight: [1, 0], ArrowUp: [0, -1], ArrowDown: [0, 1] };

export function boardKey(e: Key): BoardKey | null {
  if (e.ctrlKey || e.metaKey || e.altKey) return null;
  const arrow = ARROWS[e.key];
  if (arrow) return { type: 'move', dx: arrow[0], dy: arrow[1] };
  if (e.key === 'Enter') return { type: 'confirm' };
  if (e.key === 'Delete' || e.key === 'Backspace') return { type: 'remove' };
  return null;
}
