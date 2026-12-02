<script lang="ts">
  import Dialog from './Dialog.svelte';
  import Icon from './Icon.svelte';
  import Board from '../board/Board.svelte';
  import { spanX } from '../board/geometry';
  import type { Piece } from '../core/game';
  import type { Puzzle } from '../core/puzzle';
  import { t } from '../i18n/index.svelte';

  let {
    open,
    twoClick,
    onclose,
  }: {
    open: boolean;
    /** Mouse and touch controls are described as they work with this setting. */
    twoClick: boolean;
    onclose: () => void;
  } = $props();

  // A puzzle with exactly one solution, small enough to read at a glance.
  const example: Puzzle = {
    width: 4,
    height: 4,
    clues: [
      { x: 1, y: 0, n: 3 },
      { x: 1, y: 1, n: 4 },
      { x: 2, y: 2, n: 3 },
      { x: 3, y: 2, n: 4 },
      { x: 0, y: 3, n: 2 },
    ],
  };
  const solution: Piece[] = [
    { x: 0, y: 0, w: 3, h: 1, color: 0 },
    { x: 3, y: 0, w: 1, h: 4, color: 4 },
    { x: 0, y: 1, w: 2, h: 2, color: 3 },
    { x: 2, y: 1, w: 1, h: 3, color: 6 },
    { x: 0, y: 3, w: 2, h: 1, color: 2 },
  ];
  /** Small enough that the whole dialog fits a phone screen without scrolling. */
  const MAX_CELL = 24;

  const id = $props.id();
  /** The width one example board has room for. */
  let room = $state(0);
  const cell = $derived(Math.min(MAX_CELL, room / spanX(example.width)));

  const inputs = ['mouse', 'touch', 'keyboard'] as const;
  type Input = (typeof inputs)[number];
  // Opens on the way this device is most likely played.
  let input = $state<Input>(matchMedia('(pointer: coarse)').matches ? 'touch' : 'mouse');
  let tabs = $state<HTMLButtonElement[]>([]);

  /** What each control does, then how: in words, or as the keys to press. */
  type Row = { what: string; how: string | string[] };
  // Apple keyboards say ⌘ where others say Ctrl; the game takes either.
  const mod = /Mac|iPhone|iPad/.test(navigator.userAgent) ? '⌘' : null;
  const rows = $derived.by((): Record<Input, Row[]> => {
    const modKey = mod ?? t('keyCtrl');
    return {
      mouse: [
        { what: t('drawRectangle'), how: t(twoClick ? 'clickCorners' : 'dragAcross') },
        { what: t('removePiece'), how: t(twoClick ? 'clickPieceTwice' : 'clickPiece') },
        { what: t('moveBoard'), how: t(twoClick ? 'dragOrScroll' : 'scrollOrDragBeside') },
        { what: t('zoom'), how: t('modScroll', { mod: modKey }) },
      ],
      touch: [
        { what: t('drawRectangle'), how: t(twoClick ? 'tapCorners' : 'dragAcross') },
        { what: t('removePiece'), how: t(twoClick ? 'tapPieceTwice' : 'tapPiece') },
        { what: t('moveBoard'), how: t(twoClick ? 'drag' : 'dragBeside') },
        { what: t('zoom'), how: t('pinch') },
      ],
      keyboard: [
        { what: t('moveCursor'), how: ['←', '↑', '↓', '→'] },
        { what: t('startThenPlace'), how: [t('keySpace'), t('keyEnter')] },
        { what: t('removePiece'), how: [t('keyDelete')] },
        { what: t('cancel'), how: [t('keyEsc')] },
        { what: t('undo'), how: [modKey, 'Z'] },
      ],
    };
  });

  // Tabs: the arrow keys, Home and End move between them, and the one chosen is the one Tab reaches.
  function onkeydown(e: KeyboardEvent) {
    const at = inputs.indexOf(input);
    const next = { ArrowLeft: at - 1, ArrowRight: at + 1, Home: 0, End: inputs.length - 1 }[e.key];
    if (next === undefined) return;
    e.preventDefault();
    const index = (next + inputs.length) % inputs.length;
    input = inputs[index];
    tabs[index]?.focus();
  }
</script>

<Dialog {open} title={t('howToPlay')} focusTitle {onclose}>
  <p class="rule">{t('howToPlayRule')}</p>

  <div class="example" role="img" aria-label={t('howToPlayExample')}>
    <div class="side"><Board puzzle={example} pieces={[]} {cell} /></div>
    <span class="arrow"><Icon name="arrowRight" size={22} /></span>
    <div class="side"><Board puzzle={example} pieces={solution} {cell} /></div>
    <!-- Measured instead of a board's column: it has no height, so the boards growing to fit cannot
         resize it and set off another round of measuring in the same frame. -->
    <div class="room" bind:clientWidth={room}></div>
  </div>

  <div class="segmented" role="tablist" aria-label={t('controls')}>
    {#each inputs as each, i (each)}
      <button
        id="{id}-{each}-tab"
        class="segment"
        class:selected={each === input}
        role="tab"
        aria-selected={each === input}
        aria-controls="{id}-{each}"
        tabindex={each === input ? 0 : -1}
        onclick={() => (input = each)}
        {onkeydown}
        bind:this={tabs[i]}
      >
        {t(each)}
      </button>
    {/each}
  </div>

  <!-- Every panel takes the same place, so the dialog keeps its height whichever is shown. -->
  <div class="panels">
    {#each inputs as each (each)}
      <div id="{id}-{each}" class="panel" class:shown={each === input} role="tabpanel" aria-labelledby="{id}-{each}-tab">
        <dl>
          {#each rows[each] as row (row.what)}
            <div class="row">
              <dt>{row.what}</dt>
              <dd>
                {#if typeof row.how === 'string'}
                  {row.how}
                {:else}
                  {#each row.how as key (key)}<kbd>{key}</kbd>{/each}
                {/if}
              </dd>
            </div>
          {/each}
        </dl>
        {#if each !== 'keyboard' && !twoClick}
          <p class="tip">{t('twoClickTip')}</p>
        {/if}
      </div>
    {/each}
  </div>

  <button class="btn primary done" onclick={onclose}>{t('done')}</button>
</Dialog>

<style>
  .rule {
    margin: 0;
    text-align: center;
  }

  .example {
    display: grid;
    grid-template-columns: minmax(0, 1fr) auto minmax(0, 1fr);
    align-items: center;
    column-gap: 8px;
    margin: 14px 0 16px;
  }
  .side {
    display: grid;
    justify-items: center;
  }
  .arrow {
    color: var(--muted);
  }
  .room {
    grid-area: 2 / 1;
    height: 0;
  }

  .segmented {
    display: flex;
  }
  .segment {
    flex: 1;
  }

  .panels {
    display: grid;
    margin-top: 12px;
  }
  .panel {
    grid-area: 1 / 1;
    visibility: hidden;
  }
  .panel.shown {
    visibility: visible;
  }

  dl {
    margin: 0;
  }
  .row {
    display: grid;
    grid-template-columns: 1fr 1fr;
    gap: 12px;
    align-items: center;
    padding: 6px 0;
    border-bottom: 1px solid var(--line);
    font-size: 15px;
  }
  dt {
    font-weight: 700;
  }
  dd {
    display: flex;
    flex-wrap: wrap;
    gap: 4px;
    margin: 0;
    color: var(--muted);
  }

  /* A keycap, chunky like the game's buttons. */
  kbd {
    min-width: 26px;
    padding: 2px 7px;
    border-radius: 6px;
    background: var(--btn);
    box-shadow: 0 2px 0 var(--btn-lip);
    color: var(--text);
    font: inherit;
    font-weight: 700;
    font-size: 13px;
    text-align: center;
  }

  .tip {
    margin: 10px 0 0;
    color: var(--muted);
    font-size: 14px;
  }

  .done {
    width: 100%;
    margin-top: 16px;
  }
</style>
