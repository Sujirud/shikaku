<script lang="ts">
  import ConfirmDialog from './ConfirmDialog.svelte';
  import Dialog from './Dialog.svelte';
  import Tabs from './Tabs.svelte';
  import { streaks } from '../core/daily';
  import { type GroupStats, type SolveLog, statsTable } from '../core/solveLog';
  import { formatCount, formatTime, t } from '../i18n/index.svelte';

  let {
    open,
    log,
    today,
    onreset,
    onclose,
  }: {
    open: boolean;
    log: SolveLog;
    /** The device's date, where current streaks end. */
    today: string;
    /** Deletes every recorded solve, once the player has confirmed. */
    onreset: () => void;
    onclose: () => void;
  } = $props();

  const table = $derived(statsTable(log));
  const streakRows = $derived(streaks(log, today));
  const kinds = ['freePlay', 'daily'] as const;
  type Kind = (typeof kinds)[number];
  let kind = $state<Kind>('freePlay');
  let confirming = $state(false);

  const name = ({ group }: GroupStats) => (group.kind === 'custom' ? t('customSize', { width: group.width, height: group.height }) : t(group.difficulty));
  const time = (ms: number | null) => (ms === null ? t('noTime') : formatTime(ms));
</script>

{#snippet rows(list: GroupStats[])}
  {#each list as row (name(row))}
    <tr class:none={row.solved === 0}>
      <th scope="row">{name(row)}</th>
      <td>{formatCount(row.solved)}</td>
      <td>{time(row.best)}</td>
      <td>{time(row.average)}</td>
    </tr>
  {/each}
{/snippet}

<Dialog {open} title={t('stats')} {onclose}>
  <Tabs label={t('statsKinds')} tabs={kinds.map((value) => ({ value, label: t(value) }))} bind:selected={kind}>
    {#snippet panel(each: Kind)}
      <table>
        <thead>
          <tr>
            <td></td>
            <th scope="col">{t('solvedCount')}</th>
            <th scope="col">{t('best')}</th>
            <th scope="col">{t('average')}</th>
          </tr>
        </thead>
        <tbody>
          {@render rows(each === 'freePlay' ? table.std : table.daily)}
        </tbody>
        {#if each === 'freePlay' && table.custom.length > 0}
          <tbody>
            <tr><th class="section" scope="rowgroup" colspan="4">{t('custom')}</th></tr>
            {@render rows(table.custom)}
          </tbody>
        {/if}
      </table>
      {#if each === 'daily'}
        <table class="streaks">
          <thead>
            <tr>
              <td></td>
              <th scope="col">{t('currentStreak')}</th>
              <th scope="col">{t('longestStreak')}</th>
            </tr>
          </thead>
          <tbody>
            {#each streakRows as row (row.difficulty)}
              <tr class:none={row.longest === 0}>
                <th scope="row">{t(row.difficulty)}</th>
                <td>{formatCount(row.current)}</td>
                <td>{formatCount(row.longest)}</td>
              </tr>
            {/each}
          </tbody>
        </table>
      {/if}
    {/snippet}
  </Tabs>
  <div class="actions">
    <button class="btn" onclick={() => (confirming = true)}>{t('resetStats')}</button>
    <button class="btn primary" onclick={onclose}>{t('done')}</button>
  </div>
</Dialog>

<ConfirmDialog
  open={confirming}
  title={t('resetTitle')}
  message={t('resetMessage')}
  confirm={t('reset')}
  onconfirm={() => {
    confirming = false;
    onreset();
  }}
  oncancel={() => (confirming = false)}
/>

<style>
  table {
    width: 100%;
    border-collapse: collapse;
    font-size: 16px;
    font-variant-numeric: tabular-nums;
  }
  th,
  td {
    padding: 8px 0 8px 12px;
    border-bottom: 1px solid var(--line);
    text-align: right;
    white-space: nowrap;
  }
  th[scope='row'],
  .section {
    padding-left: 0;
    text-align: left;
  }
  td {
    font-weight: 700;
  }
  thead th,
  .section {
    color: var(--muted);
    font-size: 13px;
  }
  thead th {
    padding-top: 4px;
  }
  .section {
    padding-top: 16px;
  }
  .streaks {
    margin-top: 16px;
  }
  .none td {
    color: var(--muted);
    font-weight: 400;
  }

  .actions {
    display: flex;
    gap: 10px;
    margin-top: 16px;
  }
  .actions .btn {
    flex: 1;
  }
</style>
