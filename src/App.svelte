<script lang="ts">
  import TopBar from './ui/TopBar.svelte';
  import BottomBar from './ui/BottomBar.svelte';
  import Board from './board/Board.svelte';
  import { fitCellSize } from './board/geometry';
  import type { Puzzle } from './core/puzzle';

  const puzzle: Puzzle = {
    width: 5,
    height: 5,
    clues: [
      { x: 2, y: 1, n: 1 }, { x: 3, y: 1, n: 2 }, { x: 1, y: 0, n: 2 }, { x: 4, y: 3, n: 6 },
      { x: 0, y: 1, n: 4 }, { x: 1, y: 4, n: 3 }, { x: 1, y: 2, n: 4 }, { x: 4, y: 0, n: 3 },
    ],
  };

  let stageWidth = $state(0);
  let stageHeight = $state(0);
  const cell = $derived(fitCellSize(puzzle.width, puzzle.height, stageWidth, stageHeight));
</script>

<div class="app">
  <TopBar difficulty="easy" time="0:00" />
  <main class="stage" bind:clientWidth={stageWidth} bind:clientHeight={stageHeight}>
    {#if cell > 0}
      <Board {puzzle} {cell} />
    {/if}
  </main>
  <BottomBar zoom={100} />
</div>

<style>
  .app {
    display: flex;
    flex-direction: column;
    height: 100vh;
    height: 100dvh;
  }

  .stage {
    position: relative;
    flex: 1;
    min-height: 0;
    display: grid;
    place-items: center;
    overflow: hidden;
  }
</style>
