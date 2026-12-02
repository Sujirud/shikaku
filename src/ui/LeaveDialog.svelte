<script lang="ts">
  import ConfirmDialog from './ConfirmDialog.svelte';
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

  // Each question starts unticked.
  let dontAsk = $state(false);
</script>

<ConfirmDialog
  {open}
  title={t('leaveTitle')}
  message={t('leaveMessage')}
  confirm={t('leave')}
  onconfirm={() => {
    const askAgain = !dontAsk;
    dontAsk = false;
    onleave(askAgain);
  }}
  oncancel={() => {
    dontAsk = false;
    onstay();
  }}
>
  <label class="dont-ask">
    <input class="checkbox" type="checkbox" bind:checked={dontAsk} />
    {t('dontAskAgain')}
  </label>
</ConfirmDialog>

<style>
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
</style>
