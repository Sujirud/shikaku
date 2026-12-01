<script lang="ts">
  import Icon from './Icon.svelte';
  import { t } from '../i18n/index.svelte';
  import { difficulties, type DifficultyId } from '../core/difficulty';

  let {
    difficulty,
    time,
    solved,
    onchoose,
    onresult,
  }: {
    difficulty: DifficultyId | 'custom';
    time: string;
    solved: boolean;
    onchoose: (difficulty: DifficultyId) => void;
    /** Shows the result of a solved puzzle again. */
    onresult: () => void;
  } = $props();

  let menuButton = $state<HTMLButtonElement>();
  let menu = $state<HTMLElement>();

  // Popovers open in the middle of the screen; this one belongs under its button, inside the window.
  function placeMenu(e: ToggleEvent) {
    if (e.newState !== 'open' || !menu || !menuButton) return;
    const anchor = menuButton.getBoundingClientRect();
    menu.style.top = `${anchor.bottom + 8}px`;
    menu.style.left = `${Math.max(8, Math.min(anchor.left, innerWidth - menu.offsetWidth - 8))}px`;
  }

  function choose(id: DifficultyId) {
    menu?.hidePopover();
    if (id !== difficulty) onchoose(id);
  }
</script>

<header class="bar">
  <h1 class="title">{t('appName')}</h1>
  <span class="logo" aria-hidden="true"><i></i><i></i><i></i><i></i></span>
  {#if solved}
    <button class="timer solved" title={t('showResult', { time })} aria-label={t('showResult', { time })} onclick={onresult}>
      <Icon name="check" size={16} />{time}
    </button>
  {:else}
    <span class="timer" role="timer" aria-label={t('time')}>{time}</span>
  {/if}

  <span class="spacer"></span>

  <button class="btn daily" title={t('daily')}><Icon name="calendar" /><span class="label">{t('daily')}</span></button>

  <div class="segmented" role="group" aria-label={t('difficulty')}>
    {#each difficulties as d (d.id)}
      <button class="segment" class:selected={d.id === difficulty} aria-pressed={d.id === difficulty} onclick={() => choose(d.id)}>
        {t(d.id)}
      </button>
    {/each}
  </div>
  <button class="btn custom" class:selected={difficulty === 'custom'} aria-pressed={difficulty === 'custom'}>{t('custom')}</button>
  <button class="btn menu" bind:this={menuButton} popovertarget="difficulty-menu" aria-label="{t('difficulty')}: {t(difficulty)}">
    {t(difficulty)}<Icon name="chevronDown" size={18} />
  </button>
  <div id="difficulty-menu" class="popover" popover bind:this={menu} ontoggle={placeMenu}>
    {#each difficulties as d (d.id)}
      <button class="item" class:selected={d.id === difficulty} aria-pressed={d.id === difficulty} onclick={() => choose(d.id)}>
        {t(d.id)}
      </button>
    {/each}
  </div>

  <button class="btn icon" title={t('stats')} aria-label={t('stats')}><Icon name="stats" /></button>
  <button class="btn icon" title={t('howToPlay')} aria-label={t('howToPlay')}><Icon name="help" /></button>
  <button class="btn icon" title={t('settings')} aria-label={t('settings')}><Icon name="settings" /></button>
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

  .spacer {
    flex: 1;
  }

  .segmented {
    display: inline-flex;
    padding: 3px;
    border-radius: var(--radius-button);
    background: var(--btn);
    box-shadow: 0 3px 0 var(--btn-lip);
  }
  .segment {
    padding: 6px 12px;
    border: 0;
    border-radius: 8px;
    background: none;
    color: var(--muted);
    font-weight: 700;
    font-size: 16px;
    cursor: pointer;
  }
  .segment.selected {
    background: var(--accent);
    color: var(--accent-ink);
    box-shadow: 0 2px 0 var(--accent-lip);
  }

  .menu {
    display: none;
    padding: 0 8px 0 12px;
  }

  .popover {
    inset: auto;
    margin: 0;
    min-width: 140px;
    padding: 6px;
    border: 1px solid var(--line);
    border-radius: 12px;
    background: var(--bar);
    color: var(--text);
    box-shadow: 0 12px 32px rgb(0 0 0 / 0.3);
  }
  .item {
    display: block;
    width: 100%;
    padding: 8px 12px;
    border: 0;
    border-radius: 8px;
    background: none;
    text-align: left;
    font-weight: 700;
    font-size: 16px;
    cursor: pointer;
  }
  .item:hover {
    background: var(--btn);
  }
  .item.selected {
    background: var(--accent);
    color: var(--accent-ink);
  }

  @media (max-width: 1023px) {
    .segmented,
    .custom {
      display: none;
    }
    .menu {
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
    .menu {
      padding: 0 6px 0 10px;
      font-size: 15px;
    }
  }
</style>
