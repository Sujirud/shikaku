// The game's own tooltip, for buttons that show an icon or a short form of their name. It appears
// when a mouse rests on the button or the keyboard focuses it, never on touch, where a tap acts at
// once. Buttons keep their accessible names; the tooltip only shows that name to sighted players.
import { on } from 'svelte/events';
import type { Attachment } from 'svelte/attachments';

/** How long a resting mouse waits before the tooltip shows. */
const DELAY = 500;
/** Space between the button and the tooltip, and the least space kept from the window's edges. */
const GAP = 6;
const MARGIN = 8;

// One tooltip serves every button; it is a manual popover so it shows above everything, dialogs too.
let bubble: HTMLElement | null = null;
let owner: HTMLElement | null = null;

function show(target: HTMLElement, text: string) {
  if (!bubble) {
    bubble = document.createElement('div');
    bubble.className = 'tooltip';
    bubble.popover = 'manual';
    // The button's own name already says this to screen readers.
    bubble.setAttribute('aria-hidden', 'true');
    document.body.append(bubble);
  }
  bubble.textContent = text;
  owner = target;
  if (!bubble.matches(':popover-open')) bubble.showPopover();
  // Below the button, or above when the window ends first; centred on it but inside the window.
  const box = target.getBoundingClientRect();
  const { width, height } = bubble.getBoundingClientRect();
  const below = box.bottom + GAP + height <= innerHeight - MARGIN;
  bubble.style.top = `${below ? box.bottom + GAP : box.top - GAP - height}px`;
  bubble.style.left = `${Math.min(Math.max(box.left + box.width / 2 - width / 2, MARGIN), innerWidth - MARGIN - width)}px`;
}

function hide(target: HTMLElement) {
  if (owner !== target) return;
  owner = null;
  if (bubble?.matches(':popover-open')) bubble.hidePopover();
}

/** The text a button shows, leaving out labels hidden at this screen size (no box, or clipped to a pixel). */
function visibleText(element: HTMLElement): string {
  let text = '';
  const walker = document.createTreeWalker(element, NodeFilter.SHOW_TEXT);
  for (let node = walker.nextNode(); node; node = walker.nextNode()) {
    const box = node.parentElement?.getBoundingClientRect();
    if (box && box.width > 1 && box.height > 1) text += node.textContent;
  }
  return text.trim();
}

/**
 * Shows `text` next to the button, unless the button already shows exactly that. Without `text`, the
 * button's `aria-label` is shown: an icon button's name and its tooltip are the same words.
 */
export function tooltip(text?: string): Attachment<HTMLElement> {
  return (element) => {
    let timer: ReturnType<typeof setTimeout> | undefined;
    const open = () => {
      const shown = text ?? element.getAttribute('aria-label') ?? '';
      if (shown && visibleText(element) !== shown) show(element, shown);
    };
    const close = () => {
      clearTimeout(timer);
      hide(element);
    };
    const stop = [
      on(element, 'pointerenter', (e) => {
        if (e.pointerType !== 'mouse') return;
        clearTimeout(timer);
        timer = setTimeout(open, DELAY);
      }),
      on(element, 'pointerleave', close),
      on(element, 'pointerdown', close),
      // Focus also comes back to a button while its popover closes, and no popover may open during
      // that: show just after.
      on(element, 'focus', () => {
        clearTimeout(timer);
        timer = setTimeout(() => {
          if (element.matches(':focus-visible')) open();
        });
      }),
      on(element, 'blur', close),
      on(element, 'keydown', (e) => {
        if (e.key === 'Escape') close();
      }),
    ];
    return () => {
      close();
      for (const off of stop) off();
    };
  };
}
