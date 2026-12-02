<script lang="ts">
  import Dialog from './Dialog.svelte';
  import LinkField from './LinkField.svelte';
  import type { Identity } from '../core/identity';
  import type { SolveResult } from '../core/solveLog';
  import { formatCount, formatDate, t } from '../i18n/index.svelte';

  let {
    open,
    time,
    identity,
    result,
    streak,
    link,
    onclose,
    onnew,
    onreplay,
    onshare,
  }: {
    open: boolean;
    time: string;
    identity: Identity;
    /** What the solve did to the stats; null for a finished game brought back by a reload. */
    result: SolveResult | null;
    /** The current streak, shown for a daily puzzle solved on its day; null for any other. */
    streak: number | null;
    /** The link Share copies; null when there is no address to share from. */
    link: string | null;
    onclose: () => void;
    onnew: () => void;
    onreplay: () => void;
    /** Copies the link; false when copying was refused. */
    onshare: () => Promise<boolean>;
  } = $props();

  // Everything outside a modal dialog is inert, so a link that could not be copied is shown here,
  // until the dialog closes.
  let refused = $state(false);
</script>

<Dialog
  {open}
  title={t('solved')}
  onclose={() => {
    refused = false;
    onclose();
  }}
>
  <dl>
    <div class="row">
      <dt>{t('time')}</dt>
      <dd>
        {time}
        {#if result === 'newBest'}<span class="badge">{t('newBest')}</span>{/if}
      </dd>
    </div>
    {#if identity.kind === 'custom'}
      <div class="row"><dt>{t('width')}</dt><dd>{identity.width}</dd></div>
      <div class="row"><dt>{t('height')}</dt><dd>{identity.height}</dd></div>
    {:else if identity.kind === 'daily'}
      <div class="row">
        <dt>{t('difficulty')}</dt>
        <dd>{t('dailyResult', { difficulty: t(identity.difficulty), date: formatDate(identity.date, 'short') })}</dd>
      </div>
    {:else}
      <div class="row"><dt>{t('difficulty')}</dt><dd>{t(identity.difficulty)}</dd></div>
    {/if}
    {#if streak !== null}
      <div class="row"><dt>{t('streak')}</dt><dd>{formatCount(streak)}</dd></div>
    {/if}
  </dl>
  {#if result === 'alreadySolved'}
    <p class="note">{t('alreadySolved')}</p>
  {/if}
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
</Dialog>

<style>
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

  .badge {
    margin-left: 8px;
    padding: 2px 10px;
    border-radius: 999px;
    background: var(--piece-2);
    color: var(--clue-on-piece);
    font-size: 13px;
    vertical-align: 1px;
  }

  .note {
    margin: 12px 0 0;
    text-align: center;
    color: var(--muted);
    font-size: 15px;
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
