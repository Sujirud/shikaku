<script lang="ts">
  import Icon from './Icon.svelte';
  import LinkField from './LinkField.svelte';
  import Popover from './Popover.svelte';
  import SeedForm from './SeedForm.svelte';
  import type { IconName } from './icons';
  import { formatPercent, t } from '../i18n/index.svelte';
  import type { MessageKey } from '../i18n/index.svelte';

  let {
    zoom,
    zoomSteps,
    seed,
    link,
    canUndo,
    canRedo,
    canClear,
    onnew,
    onseed,
    onreplay,
    onshare,
    onundo,
    onredo,
    onclear,
    onzoom,
  }: {
    /** 1 is the fitted size. */
    zoom: number;
    /** The zoom menu's choices; none while there is no board. */
    zoomSteps: number[];
    /** The seed being played; null for a daily puzzle. */
    seed: string | null;
    /** The link Share copies; null when there is no address to share from. */
    link: string | null;
    canUndo: boolean;
    canRedo: boolean;
    canClear: boolean;
    onnew: () => void;
    onseed: (seed: string) => void;
    onreplay: () => void;
    /** Copies the link; false when copying was refused. */
    onshare: () => Promise<boolean>;
    onundo: () => void;
    onredo: () => void;
    onclear: () => void;
    onzoom: (zoom: number) => void;
  } = $props();

  let moreButton = $state<HTMLButtonElement>();
  let shareButton = $state<HTMLButtonElement>();
  let seedPopover = $state<Popover>();
  let linkPopover = $state<Popover>();
  let zoomButton = $state<HTMLButtonElement>();
  let zoomMenu = $state<Popover>();

  async function share() {
    if (!(await onshare())) linkPopover?.show();
  }
</script>

<footer class="bar">
  <span class="split">
    <button class="btn primary new" title={t('newPuzzle')} onclick={onnew}>
      <Icon name="plus" /><span class="long">{t('newPuzzle')}</span><span class="short">{t('newPuzzleShort')}</span>
    </button>
    <button class="btn primary more" title={t('chooseSeed')} aria-label={t('chooseSeed')} bind:this={moreButton} popovertarget="seed-popover">
      <Icon name="chevronUp" />
    </button>
  </span>
  <Popover id="seed-popover" label={t('chooseSeed')} anchor={() => moreButton} above bind:this={seedPopover}>
    <SeedForm
      current={seed}
      onplay={(chosen) => {
        seedPopover?.hide();
        onseed(chosen);
      }}
    />
  </Popover>

  {#snippet tool(icon: IconName, label: MessageKey, enabled: boolean, run: () => void)}
    <button class="btn tool" title={t(label)} disabled={!enabled} onclick={run}>
      <Icon name={icon} /><span class="label">{t(label)}</span>
    </button>
  {/snippet}

  {@render tool('replay', 'replay', true, onreplay)}
  <span class="separator" aria-hidden="true"></span>
  <button class="btn tool" title={t('share')} disabled={link === null} onclick={share} bind:this={shareButton}>
    <Icon name="share" /><span class="label">{t('share')}</span>
  </button>
  <span class="separator" aria-hidden="true"></span>
  {@render tool('undo', 'undo', canUndo, onundo)}
  {@render tool('redo', 'redo', canRedo, onredo)}
  {@render tool('clear', 'clear', canClear, onclear)}
  {#if link}
    <Popover id="link-popover" label={t('share')} anchor={() => shareButton} above bind:this={linkPopover}>
      <LinkField {link} />
    </Popover>
  {/if}

  <span class="separator" aria-hidden="true"></span>
  <button
    class="btn zoom"
    title={t('zoom')}
    aria-label="{t('zoom')}: {formatPercent(zoom)}"
    disabled={zoomSteps.length === 0}
    bind:this={zoomButton}
    popovertarget="zoom-menu"
  >
    {formatPercent(zoom)}<Icon name="chevronDown" size={18} />
  </button>
  <Popover id="zoom-menu" label={t('zoom')} anchor={() => zoomButton} above bind:this={zoomMenu}>
    {#each zoomSteps as step (step)}
      <!-- The zoom can sit between steps after a pinch; the step it rounds to counts as chosen. -->
      {@const chosen = Math.round(zoom * 100) === step * 100}
      <button
        class="menu-item step"
        class:selected={chosen}
        aria-pressed={chosen}
        onclick={() => {
          zoomMenu?.hide();
          onzoom(step);
        }}
      >
        {formatPercent(step)}
      </button>
    {/each}
  </Popover>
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
    font-variant-numeric: tabular-nums;
  }
  .step {
    text-align: right;
    font-variant-numeric: tabular-nums;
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
