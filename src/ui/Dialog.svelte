<script lang="ts">
  import type { Snippet } from 'svelte';

  let {
    open,
    title,
    onclose,
    children,
  }: {
    open: boolean;
    title: string;
    /** Called however the dialog closes: Esc, a click outside, or `open` turning false. */
    onclose: () => void;
    children: Snippet;
  } = $props();

  const id = $props.id();
  let dialog = $state<HTMLDialogElement>();

  // A modal <dialog> keeps focus inside, closes on Esc and returns focus when it closes.
  $effect(() => {
    if (!dialog) return;
    if (open && !dialog.open) dialog.showModal();
    else if (!open && dialog.open) dialog.close();
  });
</script>

<!-- The content fills the dialog box, so a click that lands on the dialog itself is on the backdrop. -->
<dialog
  bind:this={dialog}
  aria-labelledby="{id}-title"
  {onclose}
  onclick={(e) => {
    if (e.target === e.currentTarget) e.currentTarget.close();
  }}
>
  <div class="content">
    <h2 id="{id}-title">{title}</h2>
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
</style>
