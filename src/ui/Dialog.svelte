<script lang="ts">
  import type { Snippet } from 'svelte';
  import { modals } from './modals.svelte';

  let {
    open,
    title,
    focusTitle = false,
    onclose,
    children,
  }: {
    open: boolean;
    title: string;
    /**
     * Start on the title instead of the first control: for long dialogs, so their top stays in view
     * and Tab walks down from it.
     */
    focusTitle?: boolean;
    /** Called however the dialog closes: Esc, a click outside, or `open` turning false. */
    onclose: () => void;
    children: Snippet;
  } = $props();

  const id = $props.id();
  let dialog = $state<HTMLDialogElement>();
  let heading = $state<HTMLHeadingElement>();
  /** Counted among the open modals, until its close event. */
  let counted = false;

  // A modal <dialog> keeps focus inside, closes on Esc and returns focus when it closes.
  $effect(() => {
    if (!dialog) return;
    if (open && !dialog.open) {
      dialog.showModal();
      if (!counted) modals.open++;
      counted = true;
      if (focusTitle) heading?.focus();
    } else if (!open && dialog.open) dialog.close();
  });

  function closed() {
    if (counted) modals.open--;
    counted = false;
    onclose();
  }
</script>

<!-- The content fills the dialog box, so a click that lands on the dialog itself is on the backdrop. -->
<dialog
  bind:this={dialog}
  aria-labelledby="{id}-title"
  onclose={closed}
  onclick={(e) => {
    if (e.target === e.currentTarget) e.currentTarget.close();
  }}
>
  <div class="content">
    <!-- Focusable by script only, and only when asked: otherwise the dialog would start on it. -->
    <!-- svelte-ignore a11y_no_noninteractive_tabindex -->
    <h2 id="{id}-title" tabindex={focusTitle ? -1 : undefined} bind:this={heading}>{title}</h2>
    {@render children()}
  </div>
</dialog>

<style>
  dialog {
    width: min(420px, calc(100% - 32px));
    padding: 0;
    border: 1px solid var(--line);
    border-radius: 18px;
    background: var(--bar);
    color: var(--text);
    box-shadow: 0 20px 60px rgb(0 0 0 / 0.4);
  }
  dialog::backdrop {
    background: var(--overlay);
    backdrop-filter: blur(3px);
    -webkit-backdrop-filter: blur(3px);
  }

  .content {
    padding: 24px;
  }

  h2 {
    margin: 0 0 16px;
    text-align: center;
    font-size: 24px;
  }
  /* Only a starting point for Tab, not a control. */
  h2:focus {
    outline: none;
  }
</style>
