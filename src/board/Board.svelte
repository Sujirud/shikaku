<script lang="ts">
  import type { HTMLAttributes } from 'svelte/elements';
  import type { Piece, PieceAction } from '../core/game';
  import { contains, type Puzzle } from '../core/puzzle';
  import { t } from '../i18n/index.svelte';
  import type { Cell } from './drawing';
  import { GAP, LIP, PADDING } from './geometry';
  import SizeTag from './SizeTag.svelte';

  let {
    puzzle,
    pieces,
    pending,
    sizeTag,
    cursor,
    cell,
    ...keys
  }: {
    puzzle: Puzzle;
    pieces: Piece[];
    /** What releasing the pointer would do, shown as a preview. */
    pending: PieceAction | null;
    /** Shows the aim's size in the middle of its rectangle; off while a finger covers that spot. */
    sizeTag: boolean;
    /** The keyboard's cell, shown while the board is used from the keyboard. */
    cursor: Cell | null;
    cell: number;
  } & Pick<HTMLAttributes<HTMLDivElement>, 'onkeydown' | 'onkeyup' | 'onfocus' | 'onblur'> = $props();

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
</script>

<!-- Cells are a grid underneath; pieces, the aim, the cursor, clues and the aim's size tag are
     absolutely positioned layers on top, all measured in cells so zooming only changes --c. The
     board is one focusable control and the stage handles its keys; ARIA's application role tells
     screen readers to pass the keys on, though Svelte does not count it as interactive. -->
<!-- svelte-ignore a11y_no_noninteractive_tabindex, a11y_no_noninteractive_element_interactions -->
<div
  class="board"
  role="application"
  tabindex="0"
  aria-label={t('board', { width: puzzle.width, height: puzzle.height })}
  aria-describedby="board-help"
  {...keys}
  style:--c="{cell}px"
  style:--cols={puzzle.width}
  style:--gap={GAP}
  style:--lip-ratio={LIP}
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

  {#if cursor}
    <div class="cursor" style:--x={cursor.x} style:--y={cursor.y} style:--w="1" style:--h="1"></div>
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

  {#if aim && sizeTag}
    <div class="tag" style:--x={aim.x} style:--y={aim.y} style:--w={aim.w} style:--h={aim.h}>
      <SizeTag width={aim.w} height={aim.h} color={aim.color} />
    </div>
  {/if}
</div>
<p id="board-help" hidden>{t('boardHelp')}</p>

<style>
  /* Every length is a share of the cell size --c, so the board keeps its look at any size. Rows are
     spaced by the gap plus the lip under each cell, so the space that shows is the same both ways. */
  .board {
    --lip: calc(var(--c) * var(--lip-ratio));
    --pitch-x: calc(var(--c) * (1 + var(--gap)));
    --pitch-y: calc(var(--c) * (1 + var(--gap)) + var(--lip));
    --radius: calc(var(--c) * 0.18);
    --piece-radius: calc(var(--c) * 0.2);
    position: relative;
    display: grid;
    grid-template-columns: repeat(var(--cols), var(--c));
    grid-auto-rows: var(--c);
    column-gap: calc(var(--c) * var(--gap));
    row-gap: calc(var(--c) * var(--gap) + var(--lip));
    padding: calc(var(--c) * var(--pad));
    padding-bottom: calc(var(--c) * var(--pad) + var(--lip));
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
  .cursor,
  .clue,
  .tag {
    position: absolute;
    left: calc(var(--c) * var(--pad) + var(--x) * var(--pitch-x));
    top: calc(var(--c) * var(--pad) + var(--y) * var(--pitch-y));
    width: calc(var(--w) * var(--pitch-x) - var(--c) * var(--gap));
    height: calc(var(--h) * var(--pitch-y) - var(--c) * var(--gap) - var(--lip));
  }

  /* One solid block across its cells, with a lip like the cells' in a darker shade of its colour. */
  .piece {
    border-radius: var(--piece-radius);
    background: var(--color);
    box-shadow: 0 var(--lip) 0 color-mix(in srgb, var(--color) 82%, black);
  }
  .piece.removing {
    opacity: 0.45;
  }

  /* A thick outline just outside the cells it surrounds, --out beyond their edges. It keeps a
     minimum thickness so it still shows on the smallest cells. */
  .aim,
  .cursor {
    margin: calc(-1 * var(--out));
    width: calc(var(--w) * var(--pitch-x) - var(--c) * var(--gap) + 2 * var(--out));
    height: calc(var(--h) * var(--pitch-y) - var(--c) * var(--gap) - var(--lip) + 2 * var(--out));
    border: var(--border) solid var(--color);
    border-radius: calc(var(--piece-radius) + var(--out));
  }
  /* The aim's outline is in the colour it will draw, over a see-through fill. */
  .aim {
    --border: max(1.5px, calc(var(--c) * 0.05));
    --out: calc(var(--border) + var(--c) * 0.01);
    background: color-mix(in srgb, var(--color) 45%, transparent) padding-box;
  }

  /* A focus-coloured ring a little further out than the aim's, so it shows on the aim's edge too.
     It is the board's focus indicator, so the board itself draws no outline. */
  .cursor {
    --border: max(2px, calc(var(--c) * 0.06));
    --out: calc(var(--border) + var(--c) * 0.05);
    --color: var(--focus);
    pointer-events: none;
  }
  .board:focus-visible {
    outline: none;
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
</style>
