<script lang="ts">
  import LinkField from './LinkField.svelte';
  import type { Identity } from '../core/identity';
  import { t } from '../i18n/index.svelte';

  let {
    open,
    time,
    identity,
    link,
    onclose,
    onnew,
    onreplay,
    onshare,
  }: {
    open: boolean;
    time: string;
    identity: Identity;
    /** The link Share copies; null when there is no address to share from. */
    link: string | null;
    onclose: () => void;
    onnew: () => void;
    onreplay: () => void;
    /** Copies the link; false when copying was refused. */
    onshare: () => Promise<boolean>;
  } = $props();

  // Everything outside a modal dialog is inert, so a link that could not be copied is shown here.
  let refused = $state(false);

  let dialog = $state<HTMLDialogElement>();

  // A modal <dialog> keeps focus inside, closes on Esc and returns focus when it closes.
  $effect(() => {
    if (!dialog) return;
    if (open && !dialog.open) {
      refused = false;
      dialog.showModal();
    }
    else if (!open && dialog.open) dialog.close();
  });
</script>

<!-- The content fills the dialog box, so a click that lands on the dialog itself is on the backdrop. -->
<dialog
  bind:this={dialog}
  aria-labelledby="solved-title"
  {onclose}
  onclick={(e) => {
    if (e.target === e.currentTarget) e.currentTarget.close();
  }}
>
  <div class="content">
    <h2 id="solved-title">{t('solved')}</h2>
    <dl>
      <div class="row"><dt>{t('time')}</dt><dd>{time}</dd></div>
      {#if identity.kind === 'custom'}
        <div class="row"><dt>{t('width')}</dt><dd>{identity.width}</dd></div>
        <div class="row"><dt>{t('height')}</dt><dd>{identity.height}</dd></div>
      {:else}
        <div class="row"><dt>{t('difficulty')}</dt><dd>{t(identity.difficulty)}</dd></div>
      {/if}
    </dl>
    <div class="actions">
      <button class="btn primary" onclick={onnew}>{t('newPuzzle')}</button>
      <button class="btn" onclick={onreplay}>{t('replay')}</button>
      {#if link}
        <button class="btn" onclick={async () => (refused = !(await onshare()))}>{t('share')}</button>
      {/if}
    </div>
    {#if refused && link}
      <div class="link"><LinkField {link} /></div>
    {/if}
    <p class="hint">{t('lookAtBoard')}</p>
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

  dl {
    margin: 0;
  }
  .row {
    display: flex;
    justify-content: space-between;
    padding: 10px 0;
    border-bottom: 1px solid var(--line);
    font-size: 17px;
  }
  dt,
  dd {
    margin: 0;
  }
  dd {
    font-weight: 700;
    font-variant-numeric: tabular-nums;
  }

  .actions {
    display: flex;
    gap: 10px;
    margin-top: 18px;
  }
  .actions .btn {
    flex: 1;
    padding: 0 10px;
  }

  .link {
    margin-top: 14px;
  }

  .hint {
    margin: 14px 0 0;
    text-align: center;
    color: var(--muted);
    font-size: 13px;
  }
</style>
