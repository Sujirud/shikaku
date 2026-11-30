<script lang="ts">
  import Icon from './Icon.svelte';
  import { t } from '../i18n/index.svelte';
  import { difficulties, type DifficultyId } from '../core/difficulty';

  let { difficulty, time }: { difficulty: DifficultyId | 'custom'; time: string } = $props();
</script>

<header class="bar">
  <h1 class="title">{t('appName')}</h1>
  <span class="logo" aria-hidden="true"><i></i><i></i><i></i><i></i></span>
  <span class="timer" role="timer" aria-label={t('time')}>{time}</span>

  <span class="spacer"></span>

  <button class="btn daily" title={t('daily')}><Icon name="calendar" /><span class="label">{t('daily')}</span></button>

  <div class="segmented" role="group" aria-label={t('difficulty')}>
    {#each difficulties as d (d.id)}
      <button class="segment" class:selected={d.id === difficulty} aria-pressed={d.id === difficulty}>{t(d.id)}</button>
    {/each}
  </div>
  <button class="btn custom" class:selected={difficulty === 'custom'} aria-pressed={difficulty === 'custom'}>{t('custom')}</button>
  <button class="btn menu" aria-label="{t('difficulty')}: {t(difficulty)}">{t(difficulty)}<Icon name="chevronDown" size={18} /></button>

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
