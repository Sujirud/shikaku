<script lang="ts">
  import TopBar from './ui/TopBar.svelte';
  import BottomBar from './ui/BottomBar.svelte';
  import Stage from './board/Stage.svelte';
  import { type GameAction, newGame, play } from './core/game';
  import { type Identity, puzzleFor, randomSeed } from './core/identity';

  const identity = { kind: 'std', difficulty: 'easy', seed: randomSeed() } as const satisfies Identity;
  const generated = puzzleFor(identity);
  let game = $state.raw(newGame());

  function onaction(action: GameAction) {
    if (generated) game = play(generated.puzzle, game, action);
  }
</script>

<div class="app">
  <TopBar difficulty={identity.difficulty} time="0:00" />
  {#if generated}
    <Stage puzzle={generated.puzzle} pieces={game.pieces} locked={game.solved} {onaction} />
  {/if}
  <BottomBar zoom={100} />
</div>

<style>
  .app {
    display: flex;
    flex-direction: column;
    height: 100vh;
    height: 100dvh;
  }
</style>
