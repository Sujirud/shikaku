<script lang="ts">
  import type { Piece, PieceAction } from '../core/game';
  import { contains, type Puzzle } from '../core/puzzle';
  import { t } from '../i18n/index.svelte';
  import { GAP, PADDING } from './geometry';

  let {
    puzzle,
    pieces,
    pending,
    cell,
    element = $bindable(),
  }: {
    puzzle: Puzzle;
    pieces: Piece[];
    /** What releasing the pointer would do, shown as a preview. */
    pending: PieceAction | null;
    cell: number;
    element?: HTMLElement;
  } = $props();

  const aim = $derived(pending?.type === 'place' ? pending.piece : null);
  // A piece about to be removed fades over the empty cells it will leave behind.
  const removing = $derived(pending?.type === 'remove' ? pieces.find((p) => contains(p, pending.x, pending.y)) : undefined);

  const covered = $derived.by(() => {
    const grid = new Uint8Array(puzzle.width * puzzle.height);
    for (const p of pieces) {
      if (p === removing) continue;
      for (let y = p.y; y < p.y + p.h; y++) for (let x = p.x; x < p.x + p.w; x++) grid[y * puzzle.width + x] = 1;
    }
    return grid;
  });

  // A side of 1 makes the product say nothing the area does not: 1×5 reads as just 5.
  const sizeLabel = (w: number, h: number) => (w === 1 || h === 1 ? String(w * h) : t('aimSize', { width: w, height: h, area: w * h }));
</script>

<!-- Cells are a grid underneath; pieces, the aim, clues and the aim's size tag are absolutely
     positioned layers on top, all measured in cells so zooming only changes --c. -->
<div
  class="board"
  bind:this={element}
  role="group"
  aria-label={t('board', { width: puzzle.width, height: puzzle.height })}
  style:--c="{cell}px"
  style:--cols={puzzle.width}
  style:--gap={GAP}
  style:--pad={PADDING}
>
  {#each covered as isCovered, i (i)}
    <div class="cell" class:covered={isCovered}></div>
  {/each}

  {#each pieces as p (`${p.x},${p.y}`)}
    <div
      class="piece"
      class:removing={p === removing}
      style:--x={p.x}
      style:--y={p.y}
      style:--w={p.w}
      style:--h={p.h}
      style:--color="var(--piece-{p.color})"
    ></div>
  {/each}

  {#if aim}
    <div class="aim" style:--x={aim.x} style:--y={aim.y} style:--w={aim.w} style:--h={aim.h} style:--color="var(--piece-{aim.color})"></div>
  {/if}

  {#each puzzle.clues as c (`${c.x},${c.y}`)}
    <div
      class="clue"
      class:on-piece={covered[c.y * puzzle.width + c.x]}
      class:aimed={aim && contains(aim, c.x, c.y)}
      style:--x={c.x}
      style:--y={c.y}
      style:--w="1"
      style:--h="1"
    >
      {c.n}
    </div>
  {/each}

  {#if aim}
    <div class="tag" style:--x={aim.x} style:--y={aim.y} style:--w={aim.w} style:--h={aim.h} style:--color="var(--piece-{aim.color})">
      <span>{sizeLabel(aim.w, aim.h)}</span>
    </div>
  {/if}
</div>

<style>
  .board {
    --pitch: calc(var(--c) * (1 + var(--gap)));
    --radius: calc(var(--c) * 0.18);
    --lip: max(3px, calc(var(--c) * 0.05));
    position: relative;
    display: grid;
    grid-template-columns: repeat(var(--cols), var(--c));
    grid-auto-rows: var(--c);
    gap: calc(var(--c) * var(--gap));
    padding: calc(var(--c) * var(--pad));
    border-radius: calc(var(--c) * 0.3);
    background: var(--panel);
  }

  .cell {
    border-radius: var(--radius);
    background: var(--cell);
    box-shadow: 0 var(--lip) 0 var(--cell-lip);
  }
  /* A piece hides the cells it covers, or their lips would show below it. */
  .cell.covered {
    visibility: hidden;
  }

  /* Placed in cells: --x, --y is the top-left cell, --w × --h the size. */
  .piece,
  .aim,
  .clue,
  .tag {
    position: absolute;
    left: calc(var(--c) * var(--pad) + var(--x) * var(--pitch));
    top: calc(var(--c) * var(--pad) + var(--y) * var(--pitch));
    width: calc(var(--w) * var(--pitch) - var(--c) * var(--gap));
    height: calc(var(--h) * var(--pitch) - var(--c) * var(--gap));
  }

  /* One block across its cells, with the seams between them barely showing. */
  .piece {
    --seam: rgb(43 39 69 / 0.05);
    border-radius: calc(var(--radius) + 2px);
    background-color: var(--color);
    background-image:
      repeating-linear-gradient(to right, transparent 0 var(--c), var(--seam) var(--c) var(--pitch)),
      repeating-linear-gradient(to bottom, transparent 0 var(--c), var(--seam) var(--c) var(--pitch));
    box-shadow: 0 var(--lip) 0 rgb(0 0 0 / 0.22);
  }
  .piece.removing {
    opacity: 0.45;
  }

  /* A thick outline just outside the rectangle, over a see-through fill. */
  .aim {
    margin: -6px;
    width: calc(var(--w) * var(--pitch) - var(--c) * var(--gap) + 12px);
    height: calc(var(--h) * var(--pitch) - var(--c) * var(--gap) + 12px);
    border: 5px solid var(--color);
    border-radius: calc(var(--radius) + 8px);
    background: color-mix(in srgb, var(--color) 45%, transparent) padding-box;
  }

  .clue {
    display: grid;
    place-items: center;
    color: var(--clue);
    font-weight: 700;
    font-size: calc(var(--c) * 0.46);
    line-height: 1;
    font-variant-numeric: tabular-nums;
    pointer-events: none;
  }
  .clue.aimed {
    color: var(--clue-aim);
  }
  /* Under the aim a placed piece still shows through light, so its clue keeps the dark ink. */
  .clue.on-piece {
    color: var(--clue-on-piece);
  }

  .tag {
    display: grid;
    place-items: center;
    pointer-events: none;
  }
  .tag span {
    padding: 2px 10px;
    border: 3px solid var(--color);
    border-radius: 12px;
    background: rgb(70 72 60 / 0.85);
    color: #fff;
    font-weight: 700;
    font-size: max(13px, calc(var(--c) * 0.32));
    line-height: 1.2;
    font-variant-numeric: tabular-nums;
    white-space: nowrap;
  }
</style>
