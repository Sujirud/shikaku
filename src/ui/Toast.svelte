<script lang="ts">
  import { modals } from './modals.svelte';

  let { message }: { message: string | null } = $props();

  let element = $state<HTMLElement>();

  // Open from the start in the top layer, so it can show above a dialog (Share in the result).
  $effect(() => {
    if (element && !element.matches(':popover-open')) element.showPopover();
  });

  // A dialog opened later sits above it: a message over a dialog brings it back to the top. Only
  // then, since showing it again skips its slide-in.
  $effect(() => {
    if (!element || message === null || modals.open === 0) return;
    element.hidePopover();
    element.showPopover();
  });
</script>

<!-- Kept in the page while empty, so screen readers hear each message as it appears. -->
<div class="toast" class:shown={message !== null} role="status" popover="manual" bind:this={element}>{message ?? ''}</div>

<style>
  .toast {
    inset: auto auto calc(var(--bottom-height) + env(safe-area-inset-bottom) + 12px) 50%;
    max-width: calc(100% - 32px);
    margin: 0;
    padding: 10px 16px;
    border: 0;
    border-radius: 12px;
    background: var(--text);
    color: var(--bar);
    font-family: var(--font);
    font-weight: 700;
    font-size: 15px;
    text-align: center;
    transform: translate(-50%, 8px);
    opacity: 0;
    pointer-events: none;
    transition: opacity 150ms ease, transform 150ms ease;
  }
  .toast.shown {
    transform: translate(-50%, 0);
    opacity: 1;
  }
  :global(:root[data-motion='reduced']) .toast {
    transition: none;
  }
</style>
