<script lang="ts">
  import CustomForm from './CustomForm.svelte';
  import Icon from './Icon.svelte';
  import Popover from './Popover.svelte';
  import { t } from '../i18n/index.svelte';
  import { difficulties, type DifficultyId } from '../core/difficulty';
  import type { Identity } from '../core/identity';

  let {
    identity,
    time,
    solved,
    customSize,
    onchoose,
    oncustom,
    onresult,
  }: {
    identity: Identity;
    time: string;
    solved: boolean;
    /** The size the Custom popover offers. */
    customSize: { width: number; height: number };
    onchoose: (difficulty: DifficultyId) => void;
    oncustom: (width: number, height: number) => void;
    /** Shows the result of a solved puzzle again. */
    onresult: () => void;
  } = $props();

  let menuButton = $state<HTMLButtonElement>();
  let customButton = $state<HTMLButtonElement>();
  let menu = $state<Popover>();
  let custom = $state<Popover>();

  const difficulty = $derived(identity.kind === 'custom' ? null : identity.difficulty);
  const selectedLabel = $derived(
    identity.kind === 'custom' ? t('customSize', { width: identity.width, height: identity.height }) : t(identity.difficulty),
  );

  function choose(id: DifficultyId) {
    menu?.hide();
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
  <button
    class="btn custom"
    class:selected={identity.kind === 'custom'}
    bind:this={customButton}
    popovertarget="custom-popover"
    aria-label={identity.kind === 'custom' ? `${t('custom')}: ${selectedLabel}` : t('custom')}
  >
    {identity.kind === 'custom' ? selectedLabel : t('custom')}
  </button>
  <button class="btn menu" bind:this={menuButton} popovertarget="difficulty-menu" aria-label="{t('difficulty')}: {selectedLabel}">
    {selectedLabel}<Icon name="chevronDown" size={18} />
  </button>

  <Popover id="difficulty-menu" label={t('difficulty')} anchor={() => menuButton} bind:this={menu}>
    {#each difficulties as d (d.id)}
      <button class="item" class:selected={d.id === difficulty} aria-pressed={d.id === difficulty} onclick={() => choose(d.id)}>
        {t(d.id)}
      </button>
    {/each}
    <button
      class="item"
      class:selected={identity.kind === 'custom'}
      onclick={() => {
        menu?.hide();
        custom?.show();
      }}
    >
      {t('customMenu')}
    </button>
  </Popover>
  <!-- Opened from the Custom button, or from the menu on narrow screens where that button is hidden. -->
  <Popover id="custom-popover" label={t('custom')} anchor={() => (customButton?.offsetParent ? customButton : menuButton)} bind:this={custom}>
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
