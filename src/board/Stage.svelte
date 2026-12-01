<script lang="ts">
  import Board from './Board.svelte';
  import { type Aim, outcome, type PointerInput, rectBetween, step } from './drawing';
  import { cellAt, fitCellSize } from './geometry';
  import { chooseColor, colorChoices } from '../core/colors';
  import type { GameAction, Piece } from '../core/game';
  import type { Puzzle } from '../core/puzzle';
  import type { Snippet } from 'svelte';

  let {
    puzzle,
    pieces,
    locked,
    onaction,
    children,
  }: {
    /** Null while there is no board to show; the children explain why. */
    puzzle: Puzzle | null;
    pieces: Piece[];
    /** A solved board takes no drawing. */
    locked: boolean;
    onaction: (action: GameAction) => void;
    children?: Snippet;
  } = $props();

  let stageWidth = $state(0);
  let stageHeight = $state(0);
  let boardElement = $state<HTMLElement>();
  let aim = $state<Aim | null>(null);
  /** The colour the aimed piece will get. */
  let color = $state(0);

  const cell = $derived(puzzle ? fitCellSize(puzzle.width, puzzle.height, stageWidth, stageHeight) : 0);
  const pending = $derived(aim && outcome(aim, color, pieces));

  const randomInt = (n: number) => Math.floor(Math.random() * n);

  function handle(input: PointerInput) {
    const next = step(aim, input);
    if (next.released) {
      recolor(next.released);
      onaction(outcome(next.released, color, pieces));
    }
    if (next.erase) onaction({ type: 'remove', ...next.erase });
    if (next.aim) recolor(next.aim);
    aim = next.aim;
  }

  // Re-checked whenever the rectangle changes, but the colour only changes when the rule rules it
  // out, so the outline does not flicker; a new press draws afresh.
  function recolor(next: Aim) {
    if (next === aim) return;
    const keep = aim !== null && next.start === aim.start;
    color = chooseColor(colorChoices(pieces, rectBetween(next.start, next.end)), keep ? color : null, randomInt);
  }

  function cellUnder(e: PointerEvent, box = boardElement!.getBoundingClientRect()) {
    return cellAt(e.clientX - box.left, e.clientY - box.top, box.width, box.height, puzzle!.width, puzzle!.height);
  }

  function onpointerdown(e: PointerEvent) {
    if (locked || !puzzle || !boardElement) return;
    const box = boardElement.getBoundingClientRect();
    const onBoard = e.clientX >= box.left && e.clientX < box.right && e.clientY >= box.top && e.clientY < box.bottom;
    const before = aim;
    handle({ type: 'down', pointerId: e.pointerId, cell: cellUnder(e, box), onBoard, button: e.button, isPrimary: e.isPrimary });
    if (aim && aim !== before) (e.currentTarget as HTMLElement).setPointerCapture(e.pointerId);
  }

  function onpointermove(e: PointerEvent) {
    if (aim) handle({ type: 'move', pointerId: e.pointerId, cell: cellUnder(e), pressed: (e.buttons & 1) === 1 });
  }

  function onpointerup(e: PointerEvent) {
    if (aim) handle({ type: 'up', pointerId: e.pointerId, cell: cellUnder(e) });
  }

  function onpointercancel(e: PointerEvent) {
    if (aim) handle({ type: 'cancel', pointerId: e.pointerId });
  }

  function onlostpointercapture(e: PointerEvent) {
    if (aim) handle({ type: 'captureLost', pointerId: e.pointerId });
  }
</script>

<svelte:window
  onkeydown={(e) => {
    if (e.key === 'Escape' && aim) handle({ type: 'escape' });
  }}
/>

<main
  class="stage"
  bind:clientWidth={stageWidth}
  bind:clientHeight={stageHeight}
  {onpointerdown}
  {onpointermove}
  {onpointerup}
  {onpointercancel}
  {onlostpointercapture}
  oncontextmenu={(e) => e.preventDefault()}
>
  {#if puzzle}
    {#if cell > 0}
      <Board {puzzle} {pieces} {pending} {cell} bind:element={boardElement} />
    {/if}
  {:else}
    {@render children?.()}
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
