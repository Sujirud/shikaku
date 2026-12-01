<script lang="ts">
  import { untrack } from 'svelte';
  import TopBar from './ui/TopBar.svelte';
  import BottomBar from './ui/BottomBar.svelte';
  import SolvedDialog from './ui/SolvedDialog.svelte';
  import Stage from './board/Stage.svelte';
  import type { DifficultyId } from './core/difficulty';
  import type { GameAction } from './core/game';
  import { randomSeed } from './core/identity';
  import { formatTime } from './i18n/index.svelte';
  import { Session } from './session.svelte';

  const session = new Session({ kind: 'std', difficulty: 'easy', seed: randomSeed() });
  let hidden = $state(document.visibilityState === 'hidden');
  let resultOpen = $state(false);

  const game = $derived(session.game);
  const difficulty = $derived(session.identity.kind === 'custom' ? 'custom' : session.identity.difficulty);
  const time = $derived(formatTime(session.clock.elapsed));
  // The clock runs while the puzzle is on screen and nothing covers it.
  const running = $derived(session.generated !== null && !game.solved && !hidden && !resultOpen);

  $effect(() => {
    // Also covers a puzzle that appears while the clock is stopped, such as in a hidden tab.
    if (!running) return untrack(() => session.pause());
    untrack(() => session.tick(performance.now()));
    const timer = setInterval(() => session.tick(performance.now()), 250);
    return () => {
      clearInterval(timer);
      session.pause();
    };
  });

  function onaction(action: GameAction) {
    if (session.play(action)) resultOpen = true;
  }

  function start(change: () => void) {
    change();
    resultOpen = false;
  }
</script>

<svelte:document onvisibilitychange={() => (hidden = document.visibilityState === 'hidden')} />

<div class="app">
  <TopBar
    {difficulty}
    {time}
    solved={game.solved}
    onchoose={(d: DifficultyId) => start(() => session.open({ kind: 'std', difficulty: d, seed: randomSeed() }))}
    onresult={() => (resultOpen = true)}
  />
  {#if session.generated}
    <Stage puzzle={session.generated.puzzle} pieces={game.pieces} locked={game.solved} {onaction} />
  {/if}
  <BottomBar
    zoom={100}
    canUndo={!game.solved && game.undo.length > 0}
    canRedo={!game.solved && game.redo.length > 0}
    canClear={!game.solved && game.pieces.length > 0}
    onnew={() => start(() => session.newPuzzle())}
    onreplay={() => start(() => session.replay())}
    onundo={() => onaction({ type: 'undo' })}
    onredo={() => onaction({ type: 'redo' })}
    onclear={() => onaction({ type: 'clear' })}
  />
</div>

<SolvedDialog
  open={resultOpen}
  {time}
  identity={session.identity}
  onclose={() => (resultOpen = false)}
  onnew={() => start(() => session.newPuzzle())}
  onreplay={() => start(() => session.replay())}
/>

<style>
  .app {
    display: flex;
    flex-direction: column;
    height: 100vh;
    height: 100dvh;
  }
</style>
