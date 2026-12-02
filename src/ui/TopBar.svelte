<script lang="ts">
  import CustomForm from './CustomForm.svelte';
  import Icon from './Icon.svelte';
  import MenuButton from './MenuButton.svelte';
  import Popover from './Popover.svelte';
  import { tooltip } from './tooltip';
  import { formatDate, t } from '../i18n/index.svelte';
  import { difficulties, type DifficultyId } from '../core/difficulty';
  import type { Identity } from '../core/identity';

  let {
    identity,
    time,
    showTimer,
    solved,
    customSize,
    ondaily,
    onchoose,
    oncustom,
    onresult,
    onstats,
    onhelp,
    onsettings,
  }: {
    identity: Identity;
    time: string;
    /** Off hides the clock while playing; a solved puzzle always shows its time. */
    showTimer: boolean;
    solved: boolean;
    /** The size the Custom popover offers. */
    customSize: { width: number; height: number };
    ondaily: () => void;
    /** A difficulty other than the one played: within the same day while playing a daily puzzle. */
    onchoose: (difficulty: DifficultyId) => void;
    oncustom: (width: number, height: number) => void;
    /** Shows the result of a solved puzzle again. */
    onresult: () => void;
    onstats: () => void;
    onhelp: () => void;
    onsettings: () => void;
  } = $props();

  let customButton = $state<HTMLButtonElement>();
  let menu = $state<MenuButton<DifficultyId>>();
  let custom = $state<Popover>();

  const difficulty = $derived(identity.kind === 'custom' ? null : identity.difficulty);
  const dailyDate = $derived(identity.kind === 'daily' ? formatDate(identity.date, 'short') : null);
  const selectedLabel = $derived(
    identity.kind === 'custom' ? t('customSize', { width: identity.width, height: identity.height }) : t(identity.difficulty),
  );

  function choose(id: DifficultyId) {
    if (id !== difficulty) onchoose(id);
  }
</script>

<header class="bar">
  <h1 class="title">{t('appName')}</h1>
  <span class="logo" aria-hidden="true"><i></i><i></i><i></i><i></i></span>
  {#if solved}
    <button class="timer solved" aria-label={t('showResult', { time })} onclick={onresult} {@attach tooltip()}>
      <Icon name="check" size={16} />{time}
    </button>
  {:else if showTimer}
    <span class="timer" role="timer" aria-label={t('time')}>{time}</span>
  {/if}
  {#if dailyDate}
    <span class="chip">{t('dailyOf', { date: dailyDate })}</span>
  {/if}

  <span class="spacer"></span>

  <button
    class="btn daily"
    class:selected={dailyDate !== null}
    aria-label={dailyDate ? t('dailyButton', { date: dailyDate }) : t('daily')}
    onclick={ondaily}
    {@attach tooltip()}
  >
    <Icon name="calendar" /><span class="label">{t('daily')}</span>
  </button>

  <div class="segmented" role="group" aria-label={t('difficulty')}>
    {#each difficulties as d (d.id)}
      <button class="segment" class:selected={d.id === difficulty} aria-pressed={d.id === difficulty} onclick={() => choose(d.id)}>
        {t(d.id)}
      </button>
    {/each}
  </div>
  <button
    class="btn custom"
    class:selected={identity.kind === 'custom'}
    bind:this={customButton}
    popovertarget="custom-popover"
    aria-label={identity.kind === 'custom' ? `${t('custom')}: ${selectedLabel}` : t('custom')}
  >
    {identity.kind === 'custom' ? selectedLabel : t('custom')}
  </button>
  <MenuButton
    id="difficulty-menu"
    class="menu"
    label={t('difficulty')}
    text={selectedLabel}
    options={difficulties.map((d) => ({ value: d.id, label: t(d.id) }))}
    selected={difficulty}
    onpick={choose}
    bind:this={menu}
  >
    <button
      class="menu-item"
      class:selected={identity.kind === 'custom'}
      onclick={() => {
        menu?.hide();
        custom?.show();
      }}
    >
      {t('customMenu')}
    </button>
  </MenuButton>
  <!-- Opened from the Custom button, or from the menu on narrow screens where that button is hidden. -->
  <Popover id="custom-popover" label={t('custom')} anchor={() => (customButton?.offsetParent ? customButton : menu?.anchor())} bind:this={custom}>
    <!-- Started again from the offered size whenever that size changes. -->
    {#key customSize}
      <CustomForm
        size={customSize}
        onplay={(width, height) => {
          custom?.hide();
          oncustom(width, height);
        }}
      />
    {/key}
  </Popover>

  <button class="btn icon" aria-label={t('stats')} onclick={onstats} {@attach tooltip()}><Icon name="stats" /></button>
  <button class="btn icon" aria-label={t('howToPlay')} onclick={onhelp} {@attach tooltip()}><Icon name="help" /></button>
  <button class="btn icon" aria-label={t('settings')} onclick={onsettings} {@attach tooltip()}><Icon name="settings" /></button>
</header>

<style>
  .bar {
    flex: none;
    display: flex;
    align-items: center;
    gap: 10px;
    min-height: var(--bar-height);
    padding: env(safe-area-inset-top) max(16px, env(safe-area-inset-right)) 0 max(16px, env(safe-area-inset-left));
    background: var(--bar);
  }

  .title {
    margin: 0;
    font-size: 22px;
    font-weight: 700;
    letter-spacing: 0.5px;
  }

  .logo {
    display: none;
    grid-template-columns: 1fr 1fr;
    gap: 2px;
    width: 30px;
    height: 30px;
    padding: 4px;
    border-radius: 8px;
    background: var(--accent);
    box-shadow: 0 3px 0 var(--accent-lip);
  }
  .logo i {
    border-radius: 3px;
  }
  .logo i:nth-child(1) { background: var(--piece-0); }
  .logo i:nth-child(2) { background: var(--piece-2); }
  .logo i:nth-child(3) { background: var(--piece-3); }
  .logo i:nth-child(4) { background: var(--piece-6); }

  .timer {
    padding: 5px 12px;
    border-radius: 999px;
    background: var(--btn);
    color: var(--muted);
    font-weight: 700;
    font-size: 15px;
    font-variant-numeric: tabular-nums;
  }
  .timer.solved {
    display: inline-flex;
    align-items: center;
    gap: 4px;
    border: 0;
    background: var(--accent);
    color: var(--accent-ink);
    cursor: pointer;
  }

  .chip {
    padding: 3px 10px;
    border: 2px solid var(--line);
    border-radius: 999px;
    font-size: 13px;
    font-weight: 700;
    white-space: nowrap;
  }

  .spacer {
    flex: 1;
  }

  .bar :global(.menu) {
    display: none;
    padding: 0 8px 0 12px;
  }

  @media (max-width: 1023px) {
    .segmented,
    .custom {
      display: none;
    }
    .bar :global(.menu) {
      display: inline-flex;
    }
  }

  @media (max-width: 639px) {
    .bar {
      gap: 6px;
      padding-left: max(10px, env(safe-area-inset-left));
      padding-right: max(10px, env(safe-area-inset-right));
    }
    .title {
      position: absolute;
      width: 1px;
      height: 1px;
      overflow: hidden;
      clip: rect(0 0 0 0);
      white-space: nowrap;
    }
    .logo {
      display: grid;
    }
    /* The accent Daily button tells a daily puzzle; its date is in the Daily dialog and the result. */
    .chip {
      display: none;
    }
    .timer {
      padding: 4px 9px;
    }
    .bar :global(.btn) {
      height: 36px;
    }
    .bar :global(.btn.icon),
    .daily {
      width: 36px;
      padding: 0;
    }
    .daily .label {
      display: none;
    }
    .bar :global(.menu) {
      padding: 0 6px 0 10px;
      font-size: 15px;
    }
  }
</style>
