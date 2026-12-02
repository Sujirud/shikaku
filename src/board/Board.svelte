<script lang="ts" module>
  import type { Rect } from '../core/puzzle';

  /** The piece just placed and how it moves to show it landed: a pop, or a shake when it is wrong. */
  export type Landing = { piece: Rect; motion: 'pop' | 'shake' };
</script>

<script lang="ts">
  import { untrack } from 'svelte';
  import type { Attachment } from 'svelte/attachments';
  import type { HTMLAttributes } from 'svelte/elements';
  import type { Piece, PieceAction } from '../core/game';
  import { contains, type Puzzle, sameRect } from '../core/puzzle';
  import { pieceStatus } from '../core/rules';
  import { t } from '../i18n/index.svelte';
  import { reducedMotion } from '../ui/pageSettings';
  import type { Cell } from './drawing';
  import { GAP, LIP, PADDING } from './geometry';
  import SizeTag from './SizeTag.svelte';

  let {
    puzzle,
    pieces,
    highlightErrors = false,
    landing = null,
    solved = false,
    pending = null,
    sizeTag = true,
    cursor = null,
    cell,
    ...attributes
  }: {
    puzzle: Puzzle;
    pieces: Piece[];
    /** Fades the pieces that break a rule, and shows a wrong size as `area/clue`. */
    highlightErrors?: boolean;
    /** Plays on the piece and its clues whenever a new one is given. */
    landing?: Landing | null;
    /** The puzzle is solved: as it becomes solved, or shows up solved, a wave runs over its pieces. */
    solved?: boolean;
    /** What releasing the pointer would do, shown as a preview. */
    pending?: PieceAction | null;
    /** Shows the aim's size in the middle of its rectangle; off while a finger covers that spot. */
    sizeTag?: boolean;
    /** The keyboard's cell, shown while the board is used from the keyboard. */
    cursor?: Cell | null;
    cell: number;
  } & HTMLAttributes<HTMLDivElement> = $props();

  const aim = $derived(pending?.type === 'place' ? pending.piece : null);
  // A piece about to be removed fades over the empty cells it will leave behind.
  const removing = $derived(pending?.type === 'remove' ? pieces.find((p) => contains(p, pending.x, pending.y)) : undefined);

  /** Which piece covers each cell, by index into `pieces`, or -1; a piece about to be removed covers nothing. */
  const owners = $derived.by(() => {
    const grid = new Int32Array(puzzle.width * puzzle.height).fill(-1);
    pieces.forEach((p, i) => {
      if (p === removing) return;
      for (let y = p.y; y < p.y + p.h; y++) for (let x = p.x; x < p.x + p.w; x++) grid[y * puzzle.width + x] = i;
    });
    return grid;
  });
  const statuses = $derived(highlightErrors ? pieces.map((p) => pieceStatus(puzzle.clues, p)) : null);

  /**
   * The transform origin that makes an element whose top-left cell is `at` scale with `piece`: the
   * piece's centre, so a clue moves with its piece instead of growing in place.
   */
  function centreOf(piece: Rect, at: Cell, size: number) {
    const pitchX = size * (1 + GAP);
    const pitchY = size * (1 + GAP + LIP);
    const x = (piece.x - at.x) * pitchX + (piece.w * pitchX - size * GAP) / 2;
    const y = (piece.y - at.y) * pitchY + (piece.h * pitchY - size * (GAP + LIP)) / 2;
    return `${x}px ${y}px`;
  }

  /**
   * Moves an element of the piece that just landed, the piece itself or one of its clues, as
   * `landing` says. `at` is the element's top-left cell.
   */
  function landed(at: Cell, within: (placed: Rect) => boolean): Attachment<HTMLElement> {
    return (element) => {
      if (!landing || !within(landing.piece)) return;
      const { piece, motion } = landing;
      // Only a new landing plays: zooming afterwards must not play it again.
      const size = untrack(() => cell);
      if (reducedMotion()) {
        element.animate([{ opacity: 0 }, { opacity: getComputedStyle(element).opacity }], { duration: 150, easing: 'ease-out' });
      } else if (motion === 'pop') {
        // From a little small to a little past full size, then back: by about the same distance in
        // cells whatever the piece's size, so big pieces do not balloon.
        const longest = Math.max(piece.w, piece.h);
        const transformOrigin = centreOf(piece, at, size);
        element.animate(
          [
            { transform: `scale(${1 - 0.2 / longest})`, transformOrigin, easing: 'ease-out' },
            { transform: `scale(${1 + 0.1 / longest})`, transformOrigin, offset: 0.55, easing: 'ease-in-out' },
            { transform: 'scale(1)', transformOrigin },
          ],
          { duration: 300 },
        );
      } else {
        const shifts = [0, -0.08, 0.08, -0.06, 0.06, -0.03, 0];
        element.animate(
          shifts.map((x) => ({ transform: `translateX(${x * size}px)` })),
          { duration: 360, easing: 'ease-in-out' },
        );
      }
    };
  }

  /**
   * The wave over a solved board: each piece brightens and pops a little less than a landing, one
   * after another from the top-left corner to the bottom-right, and a clue moves with its piece
   * (`clue` is its cell). With reduced motion only the light moves. It starts once the last
   * piece's landing is over, and crosses any board in the same time.
   */
  function waved(piece: Rect | undefined, clue?: Cell): Attachment<HTMLElement> {
    return (element) => {
      if (!solved || !piece) return;
      // Only becoming solved plays it: zooming or moving afterwards must not.
      untrack(() => {
        const reduced = reducedMotion();
        if (clue && reduced) return;
        const along = (piece.x + piece.w / 2 + piece.y + piece.h / 2) / (puzzle.width + puzzle.height);
        const transformOrigin = centreOf(piece, clue ?? piece, cell);
        const pop = (scale: number) => (reduced ? {} : { transform: `scale(${scale})`, transformOrigin });
        const light = (brightness: number) => (clue ? {} : { filter: `brightness(${brightness})` });
        element.animate(
          [
            { ...pop(1), ...light(1) },
            { ...pop(1 + 0.07 / Math.max(piece.w, piece.h)), ...light(1.3), offset: 0.4 },
            { ...pop(1), ...light(1) },
          ],
          { duration: 500, delay: 300 + 600 * along, easing: 'ease-in-out' },
        );
      });
    };
  }
</script>

<!-- Cells are a grid underneath; pieces, the aim, the cursor, clues and the aim's size tag are
     absolutely positioned layers on top, all measured in cells so zooming only changes --c. Whoever
     shows the board gives it its role and name: the game's board is a control, an example a picture. -->
<div
  class="board"
  {...attributes}
  style:--c="{cell}px"
  style:--cols={puzzle.width}
  style:--gap={GAP}
  style:--lip-ratio={LIP}
  style:--pad={PADDING}
>
  {#each owners as owner, i (i)}
    <div class="cell" class:covered={owner >= 0}></div>
  {/each}

  {#each pieces as p, i (`${p.x},${p.y}`)}
    <div
      class="piece"
      class:faded={statuses && statuses[i] !== 'correct'}
      class:removing={p === removing}
      style:--x={p.x}
      style:--y={p.y}
      style:--w={p.w}
      style:--h={p.h}
      style:--color="var(--piece-{p.color})"
      {@attach landed(p, (placed) => sameRect(placed, p))}
      {@attach waved(p)}
    ></div>
  {/each}

  {#if aim}
    <div class="aim" style:--x={aim.x} style:--y={aim.y} style:--w={aim.w} style:--h={aim.h} style:--color="var(--piece-{aim.color})"></div>
  {/if}

  {#if cursor}
    <div class="cursor" style:--x={cursor.x} style:--y={cursor.y} style:--w="1" style:--h="1"></div>
  {/if}

  {#each puzzle.clues as c (`${c.x},${c.y}`)}
    {@const owner = owners[c.y * puzzle.width + c.x]}
    {@const wrongSize = statuses?.[owner] === 'wrongSize'}
    <div
      class="clue"
      class:on-piece={owner >= 0}
      class:aimed={aim && contains(aim, c.x, c.y)}
      class:fraction={wrongSize}
      style:--x={c.x}
      style:--y={c.y}
      style:--w="1"
      style:--h="1"
      {@attach landed(c, (placed) => contains(placed, c.x, c.y))}
      {@attach waved(owner >= 0 ? pieces[owner] : undefined, c)}
    >
      {wrongSize ? t('wrongSize', { area: pieces[owner].w * pieces[owner].h, clue: c.n }) : c.n}
    </div>
  {/each}

  {#if aim && sizeTag}
    <div class="tag" style:--x={aim.x} style:--y={aim.y} style:--w={aim.w} style:--h={aim.h}>
      <SizeTag width={aim.w} height={aim.h} color={aim.color} />
    </div>
  {/if}
</div>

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
  /* With Highlight errors, a piece that breaks a rule fades and gets a dashed outline inside its edge. */
  .piece.faded {
    --dash-width: max(1.5px, calc(var(--c) * 0.05));
    opacity: 0.62;
    outline: var(--dash-width) dashed var(--dash);
    outline-offset: calc(-1 * var(--dash-width));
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
     It is the board's focus indicator, so the board itself draws no outline. The focus colour is
     close to some piece colours, so thin dark edges on both sides keep it visible over a piece. */
  .cursor {
    --border: max(2px, calc(var(--c) * 0.06));
    --out: calc(var(--border) + var(--c) * 0.05);
    --edge: max(1px, calc(var(--c) * 0.015));
    --color: var(--focus);
    box-shadow:
      0 0 0 var(--edge) var(--clue-on-piece),
      inset 0 0 0 var(--edge) var(--clue-on-piece);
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
  .clue.fraction {
    font-size: calc(var(--c) * 0.36);
  }
  .clue.aimed {
    color: var(--clue-aim);
  }
  /* Under the aim a placed piece still shows through light, so its clue keeps the dark ink. A faded
     piece keeps it too: over the panel its colours are mid-tones, which white does not stand out on. */
  .clue.on-piece {
    color: var(--clue-on-piece);
  }

  .tag {
    display: grid;
    place-items: center;
    pointer-events: none;
  }
</style>
