<script lang="ts">
  import Icon from './Icon.svelte';
  import type { IconName } from './icons';
  import { t } from '../i18n/index.svelte';
  import type { MessageKey } from '../i18n/index.svelte';

  let {
    zoom,
    canUndo,
    canRedo,
    canClear,
    onnew,
    onreplay,
    onundo,
    onredo,
    onclear,
  }: {
    zoom: number;
    canUndo: boolean;
    canRedo: boolean;
    canClear: boolean;
    onnew: () => void;
    onreplay: () => void;
    onundo: () => void;
    onredo: () => void;
    onclear: () => void;
  } = $props();

  type Tool = { icon: IconName; label: MessageKey; enabled: boolean; run?: () => void };
  const groups: Tool[][] = $derived([
    [{ icon: 'replay', label: 'replay', enabled: true, run: onreplay }],
    [{ icon: 'share', label: 'share', enabled: true }],
    [
      { icon: 'undo', label: 'undo', enabled: canUndo, run: onundo },
      { icon: 'redo', label: 'redo', enabled: canRedo, run: onredo },
      { icon: 'clear', label: 'clear', enabled: canClear, run: onclear },
    ],
  ]);
</script>

<footer class="bar">
  <span class="split">
    <button class="btn primary new" title={t('newPuzzle')} onclick={onnew}>
      <Icon name="plus" /><span class="long">{t('newPuzzle')}</span><span class="short">{t('newPuzzleShort')}</span>
    </button>
    <button class="btn primary more" title={t('chooseSeed')} aria-label={t('chooseSeed')}><Icon name="chevronUp" /></button>
  </span>

  {#each groups as group, g (g)}
    {#if g > 0}<span class="separator" aria-hidden="true"></span>{/if}
    {#each group as tool (tool.label)}
      <button class="btn tool" title={t(tool.label)} disabled={!tool.enabled} onclick={tool.run}>
        <Icon name={tool.icon} /><span class="label">{t(tool.label)}</span>
      </button>
    {/each}
  {/each}

  <span class="separator" aria-hidden="true"></span>
  <button class="btn zoom" title={t('zoom')} aria-label="{t('zoom')} {zoom}%">{zoom}%<Icon name="chevronDown" size={18} /></button>
</footer>

<style>
  .bar {
    flex: none;
    display: flex;
    align-items: center;
    justify-content: center;
    gap: 10px;
    min-height: calc(var(--bottom-height) + env(safe-area-inset-bottom));
    padding: 0 max(16px, env(safe-area-inset-right)) env(safe-area-inset-bottom) max(16px, env(safe-area-inset-left));
    background: var(--bar);
  }

  .split {
    display: inline-flex;
    gap: 2px;
  }
  .new {
    border-radius: var(--radius-button) 0 0 var(--radius-button);
  }
  .more {
    width: 34px;
    padding: 0;
    border-radius: 0 var(--radius-button) var(--radius-button) 0;
  }

  .new :global(svg),
  .tool :global(svg),
  .short {
    display: none;
  }

  .separator {
    width: 2px;
    height: 28px;
    border-radius: 2px;
    background: var(--line);
  }

  .zoom {
    padding: 0 10px 0 14px;
  }

  @media (max-width: 799px) {
    .bar {
      gap: 6px;
      padding-left: max(8px, env(safe-area-inset-left));
      padding-right: max(8px, env(safe-area-inset-right));
    }
    .separator {
      display: none;
    }
    .new {
      padding: 0 10px;
    }
    .more {
      width: 28px;
    }
    .new :global(svg),
    .tool :global(svg),
    .short {
      display: block;
    }
    .long {
      display: none;
    }
    .tool {
      width: 38px;
      padding: 0;
    }
    .tool .label {
      position: absolute;
      width: 1px;
      height: 1px;
      overflow: hidden;
      clip: rect(0 0 0 0);
      white-space: nowrap;
    }
    .zoom {
      padding: 0 6px;
      font-size: 14px;
    }
    .zoom :global(svg) {
      display: none;
    }
  }
</style>
