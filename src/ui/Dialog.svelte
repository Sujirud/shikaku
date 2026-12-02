<script lang="ts">
  import type { Snippet } from 'svelte';
  import Icon from './Icon.svelte';
  import { modals } from './modals.svelte';
  import { tooltip } from './tooltip';
  import { t } from '../i18n/index.svelte';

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
    /** Called however the dialog closes: the close button, Esc, a click outside, or `open` turning false. */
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
    <!-- Last in the Tab order, though it shows in the corner: the dialog starts on its first control
         (the choice that loses nothing) or on its title. -->
    <button class="btn icon plain close" aria-label={t('close')} onclick={() => dialog?.close()} {@attach tooltip()}>
      <Icon name="close" />
    </button>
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
    /* The middle of the close button: on the title's first line (the 24px padding + half its 32px
       line), and far enough in that its icon, about 12px wide, ends on the content's right edge. */
    --close-y: 40px;
    --close-x: 30px;
    position: relative;
    padding: 24px;
  }

  h2 {
    margin: 0 0 16px;
    /* As much room on the left as the close button takes on the right, so the title stays centred
       and wraps before it reaches the button. */
    padding-inline: calc(var(--close-x) + var(--control-height) / 2 - 24px + 8px);
    text-align: center;
    font-size: 24px;
    line-height: 32px;
  }
  /* Only a starting point for Tab, not a control. */
  h2:focus {
    outline: none;
  }

  .close {
    position: absolute;
    top: calc(var(--close-y) - var(--control-height) / 2);
    right: calc(var(--close-x) - var(--control-height) / 2);
  }
</style>
