<script lang="ts">
  import Dialog from './Dialog.svelte';
  import { t } from '../i18n/index.svelte';

  let {
    open,
    onleave,
    onstay,
  }: {
    open: boolean;
    /** `askAgain` false: the player ticked "Don't ask again". */
    onleave: (askAgain: boolean) => void;
    /** Cancel, Esc or a click outside. */
    onstay: () => void;
  } = $props();

  let dontAsk = $state(false);
</script>

<!-- Cancel comes first, so it takes the focus: the choice that loses nothing. -->
<Dialog
  {open}
  title={t('leaveTitle')}
  onclose={() => {
    // Cancel and Leave close it through `open`; Esc or a click outside closes it while `open` is
    // still true, which means staying.
    if (open) onstay();
    dontAsk = false;
  }}
>
  <p class="message">{t('leaveMessage')}</p>
  <div class="actions">
    <button class="btn" onclick={onstay}>{t('cancel')}</button>
    <button class="btn primary" onclick={() => onleave(!dontAsk)}>{t('leave')}</button>
  </div>
  <label class="dont-ask">
    <input type="checkbox" bind:checked={dontAsk} />
    {t('dontAskAgain')}
  </label>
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

  .dont-ask {
    display: flex;
    align-items: center;
    justify-content: center;
    gap: 8px;
    margin-top: 16px;
    color: var(--muted);
    font-size: 15px;
    cursor: pointer;
  }
  input {
    width: 18px;
    height: 18px;
    margin: 0;
    accent-color: var(--accent);
    cursor: pointer;
  }
</style>
