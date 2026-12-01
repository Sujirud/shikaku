<script lang="ts">
  import type { Snippet } from 'svelte';

  let {
    id,
    label,
    anchor,
    above = false,
    children,
  }: {
    id: string;
    label: string;
    /** The element the popover opens next to, looked up when it opens. */
    anchor: () => HTMLElement | undefined;
    /** Opens above the anchor, for anchors at the bottom of the screen. */
    above?: boolean;
    children: Snippet;
  } = $props();

  let element = $state<HTMLElement>();

  export function show() {
    element?.showPopover();
  }

  export function hide() {
    element?.hidePopover();
  }

  // Native popovers open in the middle of the screen; these belong next to their button. They are
  // placed before they show, so they never flash elsewhere: lined up with the button's edge on the
  // side of the screen it is on, so they open toward the middle and stay inside the window.
  function place(e: ToggleEvent) {
    const target = anchor();
    if (e.newState !== 'open' || !element || !target) return;
    const box = target.getBoundingClientRect();
    const rightHalf = box.left + box.width / 2 > innerWidth / 2;
    element.style.top = above ? 'auto' : `${box.bottom + 8}px`;
    element.style.bottom = above ? `${innerHeight - box.top + 8}px` : 'auto';
    element.style.left = rightHalf ? 'auto' : `${box.left}px`;
    element.style.right = rightHalf ? `${innerWidth - box.right}px` : 'auto';
  }

  // The first field gets the focus so a keyboard user can type at once.
  function focusField(e: ToggleEvent) {
    if (e.newState === 'open') element?.querySelector('input')?.focus();
  }
</script>

<div {id} class="popover" role="dialog" aria-label={label} popover bind:this={element} onbeforetoggle={place} ontoggle={focusField}>
  {@render children()}
</div>

<style>
  .popover {
    inset: auto;
    max-width: calc(100vw - 16px);
    margin: 0;
    padding: 6px;
    border: 1px solid var(--line);
    border-radius: 12px;
    background: var(--bar);
    color: var(--text);
    box-shadow: 0 12px 32px rgb(0 0 0 / 0.3);
  }
</style>
