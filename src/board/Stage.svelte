<script lang="ts">
  import Board from './Board.svelte';
  import { cellAt, fitCellSize } from './geometry';
  import { chooseColor, colorChoices } from '../core/colors';
  import type { GameAction, Piece } from '../core/game';
  import { contains, type Puzzle, type Rect } from '../core/puzzle';

  let {
    puzzle,
    pieces,
    locked,
    onaction,
  }: {
    puzzle: Puzzle;
    pieces: Piece[];
    /** A solved board takes no drawing. */
    locked: boolean;
    onaction: (action: GameAction) => void;
  } = $props();

  type Cell = { x: number; y: number };
  type Aim = {
    pointerId: number;
    start: Cell;
    end: Cell;
    /** The pointer has entered a cell other than the start: releasing places a rectangle, not a tap. */
    dragged: boolean;
    color: number;
  };

  let stageWidth = $state(0);
  let stageHeight = $state(0);
  let boardElement = $state<HTMLElement>();
  let aim = $state<Aim | null>(null);

  const cell = $derived(fitCellSize(puzzle.width, puzzle.height, stageWidth, stageHeight));
  // A press shows nothing until it becomes a drag: a tap removes a piece, so outlining it first would mislead.
  const shownAim = $derived(aim?.dragged ? { rect: between(aim.start, aim.end), color: aim.color } : null);

  const randomInt = (n: number) => Math.floor(Math.random() * n);

  function between(a: Cell, b: Cell): Rect {
    const x = Math.min(a.x, b.x);
    const y = Math.min(a.y, b.y);
    return { x, y, w: Math.abs(a.x - b.x) + 1, h: Math.abs(a.y - b.y) + 1 };
  }

  function boardBox() {
    return boardElement!.getBoundingClientRect();
  }

  function cellUnder(e: PointerEvent, box = boardBox()): Cell {
    return cellAt(e.clientX - box.left, e.clientY - box.top, box.width, box.height, puzzle.width, puzzle.height);
  }

  function follow(e: PointerEvent, current: Aim): Aim {
    const end = cellUnder(e);
    if (end.x === current.end.x && end.y === current.end.y) return current;
    const dragged = current.dragged || end.x !== current.start.x || end.y !== current.start.y;
    // Re-checked as the rectangle changes, but the colour only changes when the rule rules it out.
    const color = chooseColor(colorChoices(pieces, between(current.start, end)), current.color, randomInt);
    return { ...current, end, dragged, color };
  }

  function onpointerdown(e: PointerEvent) {
    if (aim) {
      // Another finger or button while drawing: drop the drawing rather than guess.
      if (e.pointerId !== aim.pointerId) aim = null;
      return;
    }
    if (locked || !boardElement) return;
    const box = boardBox();
    const onBoard = e.clientX >= box.left && e.clientX < box.right && e.clientY >= box.top && e.clientY < box.bottom;
    if (!onBoard) return;
    const start = cellUnder(e, box);
    if (e.button === 2) {
      onaction({ type: 'remove', ...start });
      return;
    }
    if (e.button !== 0 || !e.isPrimary) return;
    (e.currentTarget as HTMLElement).setPointerCapture(e.pointerId);
    const color = chooseColor(colorChoices(pieces, between(start, start)), null, randomInt);
    aim = { pointerId: e.pointerId, start, end: start, dragged: false, color };
  }

  function onpointermove(e: PointerEvent) {
    if (aim && e.pointerId === aim.pointerId) aim = follow(e, aim);
  }

  function onpointerup(e: PointerEvent) {
    if (!aim || e.pointerId !== aim.pointerId) return;
    const { start, end, dragged, color } = follow(e, aim);
    aim = null;
    const tappedPiece = !dragged && pieces.some((p) => contains(p, start.x, start.y));
    if (tappedPiece) onaction({ type: 'remove', ...start });
    else onaction({ type: 'place', piece: { ...between(start, end), color } });
  }

  function cancel(e: PointerEvent) {
    if (aim && e.pointerId === aim.pointerId) aim = null;
  }
</script>

<svelte:window
  onkeydown={(e) => {
    if (e.key === 'Escape' && aim) aim = null;
  }}
/>

<main
  class="stage"
  bind:clientWidth={stageWidth}
  bind:clientHeight={stageHeight}
  {onpointerdown}
  {onpointermove}
  {onpointerup}
  onpointercancel={cancel}
  onlostpointercapture={cancel}
  oncontextmenu={(e) => e.preventDefault()}
>
  {#if cell > 0}
    <Board {puzzle} {pieces} aim={shownAim} {cell} bind:element={boardElement} />
  {/if}
</main>

<style>
  .stage {
    position: relative;
    flex: 1;
    min-height: 0;
    display: grid;
    place-items: center;
    overflow: hidden;
  }
</style>
