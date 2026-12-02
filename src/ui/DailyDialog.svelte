<script lang="ts">
  import { tick } from 'svelte';
  import Dialog from './Dialog.svelte';
  import Icon from './Icon.svelte';
  import { tooltip } from './tooltip';
  import { addDays, addMonths, dayNumber, monthWeeks } from '../core/calendar';
  import { dailySolves, FIRST_DAILY, streaks } from '../core/daily';
  import { difficulties } from '../core/difficulty';
  import type { Identity } from '../core/identity';
  import type { SolveLog } from '../core/solveLog';
  import { formatCount, formatDate, formatTime, t, weekdays } from '../i18n/index.svelte';

  let {
    open,
    today,
    log,
    onplay,
    onclose,
  }: {
    open: boolean;
    /** The device's date: the last day with puzzles to play. */
    today: string;
    log: SolveLog;
    onplay: (identity: Identity) => void;
    onclose: () => void;
  } = $props();

  // Each opening starts on today; the calendar shows the chosen day's month.
  let selected = $derived.by(() => {
    void open;
    return today;
  });
  const month = $derived(selected.slice(0, 7));
  const solvedDays = $derived(dailySolves(log));
  const currentStreaks = $derived(new Map(streaks(log, today).map((s) => [s.difficulty, s.current])));
  let grid = $state<HTMLTableElement>();

  const playable = (date: string) => date >= FIRST_DAILY && date <= today;

  /** Chooses a day, kept to the days that have puzzles to play. */
  function select(date: string) {
    selected = date < FIRST_DAILY ? FIRST_DAILY : date > today ? today : date;
  }

  /** Shows another month, on the same day of it where it has one. */
  function showMonth(months: number) {
    const target = addMonths(month, months);
    const last = addDays(`${addMonths(target, 1)}-01`, -1);
    const date = `${target}-${selected.slice(8)}`;
    select(date > last ? last : date);
  }

  async function focusSelected() {
    await tick();
    grid?.querySelector<HTMLElement>('[aria-selected="true"]')?.focus();
  }

  // Arrow keys move by day and week, Home and End to the week's ends, Page Up and Down by month.
  function onkeydown(event: KeyboardEvent) {
    const weekday = (dayNumber(selected) + 3) % 7;
    const days: Record<string, number> = { ArrowLeft: -1, ArrowRight: 1, ArrowUp: -7, ArrowDown: 7, Home: -weekday, End: 6 - weekday };
    if (event.key in days) select(addDays(selected, days[event.key]));
    else if (event.key === 'PageUp' || event.key === 'PageDown') showMonth(event.key === 'PageUp' ? -1 : 1);
    else return;
    event.preventDefault();
    focusSelected();
  }

  // A month button that the move just disabled would drop the focus; the chosen day takes it.
  async function clickMonth(event: MouseEvent, months: number) {
    const button = event.currentTarget as HTMLButtonElement;
    showMonth(months);
    await tick();
    if (button.disabled) focusSelected();
  }
</script>

<Dialog {open} title={t('dailyPuzzles')} focusTitle {onclose}>
  <!-- Drawn only while open, so loading the page does not build a month of days it may never show. -->
  {#if open}
    <div class="month">
      <button
        class="btn icon"
        aria-label={t('previousMonth')}
        disabled={month <= FIRST_DAILY.slice(0, 7)}
        onclick={(e) => clickMonth(e, -1)}
        {@attach tooltip()}
      >
        <Icon name="chevronLeft" />
      </button>
      <span class="month-name" aria-live="polite">{formatDate(`${month}-01`, 'month')}</span>
      <button class="btn icon" aria-label={t('nextMonth')} disabled={month >= today.slice(0, 7)} onclick={(e) => clickMonth(e, 1)} {@attach tooltip()}>
        <Icon name="chevronRight" />
      </button>
    </div>

    <table class="calendar" role="grid" aria-label={formatDate(`${month}-01`, 'month')} bind:this={grid} {onkeydown}>
      <thead>
        <tr>
          {#each weekdays() as day, index (index)}
            <th scope="col" abbr={day.long}>{day.narrow}</th>
          {/each}
        </tr>
      </thead>
      <tbody>
        {#each monthWeeks(month) as week (week.find(Boolean))}
          <tr>
            {#each week as date, index (date ?? index)}
              {#if date}
                {@const solved = solvedDays.get(date) ?? {}}
                <td
                  role="gridcell"
                  aria-current={date === today ? 'date' : undefined}
                  tabindex={date === selected ? 0 : -1}
                  aria-selected={date === selected}
                  aria-disabled={!playable(date)}
                  aria-label={t('calendarDay', {
                    date: formatDate(date, 'long'),
                    solved: formatCount(Object.keys(solved).length),
                    total: formatCount(difficulties.length),
                  })}
                  onclick={() => playable(date) && select(date)}
                >
                  {formatCount(Number(date.slice(8)))}
                  <span class="dots">
                    {#each difficulties as d (d.id)}<i class:solved={solved[d.id] !== undefined}></i>{/each}
                  </span>
                </td>
              {:else}
                <td role="gridcell"></td>
              {/if}
            {/each}
          </tr>
        {/each}
      </tbody>
    </table>

    <h3>{formatDate(selected, 'day')}</h3>
    <div class="cards">
      {#each difficulties as d (d.id)}
        {@const time = solvedDays.get(selected)?.[d.id]}
        {@const size = t('customSize', { width: d.size, height: d.size })}
        {@const streak = formatCount(currentStreaks.get(d.id) ?? 0)}
        <button
          class="card"
          aria-label={time === undefined
            ? t('dailyPlayCard', { difficulty: t(d.id), size, streak })
            : t('dailySolvedCard', { difficulty: t(d.id), size, time: formatTime(time), streak })}
          onclick={() => onplay({ kind: 'daily', date: selected, difficulty: d.id })}
        >
          <span class="name">
            {t(d.id)}
            {#if time !== undefined}<span class="check"><Icon name="check" size={18} /></span>{/if}
          </span>
          <span class="sub">
            <span>{size} · {time === undefined ? t('play') : formatTime(time)}</span>
            <span class="streak"><span class="flame"><Icon name="flame" size={15} /></span>{streak}</span>
          </span>
        </button>
      {/each}
    </div>
    <p class="hint"><span class="flame"><Icon name="flame" size={15} /></span>{t('streakHint')}</p>
  {/if}
</Dialog>

<style>
  .month {
    display: flex;
    align-items: center;
    justify-content: space-between;
    margin-bottom: 8px;
  }
  .month .btn {
    width: 36px;
    height: 36px;
  }
  .month-name {
    font-weight: 700;
    font-size: 17px;
  }

  .calendar {
    width: 100%;
    border-collapse: separate;
    border-spacing: 2px;
    table-layout: fixed;
    text-align: center;
    font-variant-numeric: tabular-nums;
  }
  th {
    padding-bottom: 2px;
    color: var(--muted);
    font-size: 12px;
  }
  td {
    padding: 5px 0 4px;
    border-radius: 10px;
    font-size: 15px;
    font-weight: 700;
    line-height: 1.2;
    cursor: pointer;
  }
  td:empty {
    cursor: default;
  }
  td[aria-disabled='true'] {
    color: var(--muted);
    opacity: 0.45;
    cursor: default;
  }
  /* The accent's darker lip colour, which stands out from the dialog in both themes. */
  td[aria-current='date'] {
    box-shadow: inset 0 0 0 2px var(--accent-lip);
  }
  td[aria-selected='true'] {
    background: var(--accent);
    color: var(--accent-ink);
  }

  .dots {
    display: flex;
    justify-content: center;
    gap: 2px;
    margin-top: 3px;
  }
  .dots i {
    width: 5px;
    height: 5px;
    border: 1.5px solid currentColor;
    border-radius: 50%;
    opacity: 0.5;
  }
  .dots i.solved {
    background: currentColor;
    opacity: 1;
  }

  h3 {
    margin: 14px 0 8px;
    font-size: 17px;
  }

  .cards {
    display: grid;
    grid-template-columns: 1fr 1fr;
    gap: 10px;
  }
  .card {
    display: grid;
    gap: 4px;
    padding: 10px 12px;
    border: 0;
    border-radius: 12px;
    background: var(--btn);
    box-shadow: 0 3px 0 var(--btn-lip);
    color: var(--text);
    text-align: left;
    cursor: pointer;
    transition: transform 60ms ease, box-shadow 60ms ease;
  }
  .card:active {
    transform: translateY(2px);
    box-shadow: 0 1px 0 var(--btn-lip);
  }
  :global(:root[data-motion='reduced']) .card {
    transition: none;
  }
  .name,
  .sub {
    display: flex;
    align-items: center;
    justify-content: space-between;
    gap: 6px;
  }
  .name {
    font-weight: 700;
    font-size: 17px;
  }
  .sub {
    color: var(--muted);
    font-size: 14px;
    font-variant-numeric: tabular-nums;
  }
  .check {
    color: var(--solved);
  }
  .streak {
    display: inline-flex;
    align-items: center;
    gap: 3px;
  }
  .flame {
    color: var(--streak);
  }

  .hint {
    display: flex;
    justify-content: center;
    align-items: center;
    gap: 4px;
    margin: 12px 0 0;
    color: var(--muted);
    font-size: 13px;
  }
</style>
