<script lang="ts">
  import type { Snippet } from 'svelte';
  import Dialog from './Dialog.svelte';
  import { t } from '../i18n/index.svelte';

  let {
    open,
    title,
    message,
    confirm,
    onconfirm,
    oncancel,
    children,
  }: {
    open: boolean;
    title: string;
    message: string;
    /** The label of the button that goes ahead. */
    confirm: string;
    onconfirm: () => void;
    /** Cancel, Esc or a click outside. */
    oncancel: () => void;
    /** Shown under the buttons. */
    children?: Snippet;
  } = $props();
</script>

<!-- Cancel comes first, so it takes the focus: the choice that loses nothing. -->
<Dialog
  {open}
  {title}
  onclose={() => {
    // Both buttons close it through `open`; Esc or a click outside closes it while `open` is still
    // true, which means cancelling.
    if (open) oncancel();
  }}
>
  <p class="message">{message}</p>
  <div class="actions">
    <button class="btn" onclick={oncancel}>{t('cancel')}</button>
    <button class="btn primary" onclick={onconfirm}>{confirm}</button>
  </div>
  {@render children?.()}
</Dialog>

<style>
  .message {
    margin: 0;
    text-align: center;
    font-size: 17px;
  }

  .actions {
    display: flex;
    gap: 10px;
    margin-top: 20px;
  }
  .actions .btn {
    flex: 1;
  }
</style>
