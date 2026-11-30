<script lang="ts">
  import type { Puzzle } from '../core/puzzle';
  import { t } from '../i18n/index.svelte';
  import { GAP, PADDING } from './geometry';

  let { puzzle, cell }: { puzzle: Puzzle; cell: number } = $props();

  const values = $derived.by(() => {
    const grid: (number | null)[] = new Array(puzzle.width * puzzle.height).fill(null);
    for (const c of puzzle.clues) grid[c.y * puzzle.width + c.x] = c.n;
    return grid;
  });
</script>

<div
  class="board"
  role="group"
  aria-label={t('board', { width: puzzle.width, height: puzzle.height })}
  style:--c="{cell}px"
  style:--cols={puzzle.width}
  style:--gap={GAP}
  style:--pad={PADDING}
>
  {#each values as n, i (i)}
    <div class="cell">{n ?? ''}</div>
  {/each}
</div>

<style>
  .board {
    display: grid;
    grid-template-columns: repeat(var(--cols), var(--c));
    grid-auto-rows: var(--c);
    gap: calc(var(--c) * var(--gap));
    padding: calc(var(--c) * var(--pad));
    border-radius: calc(var(--c) * 0.3);
    background: var(--panel);
  }

  .cell {
    display: grid;
    place-items: center;
    border-radius: calc(var(--c) * 0.18);
    background: var(--cell);
    box-shadow: 0 max(3px, calc(var(--c) * 0.05)) 0 var(--cell-lip);
    color: var(--clue);
    font-weight: 700;
    font-size: calc(var(--c) * 0.46);
    line-height: 1;
    font-variant-numeric: tabular-nums;
  }
</style>
