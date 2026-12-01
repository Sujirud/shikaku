<script lang="ts">
  import { untrack } from 'svelte';
  import TopBar from './ui/TopBar.svelte';
  import BottomBar from './ui/BottomBar.svelte';
  import SettingsDialog from './ui/SettingsDialog.svelte';
  import SolvedDialog from './ui/SolvedDialog.svelte';
  import Toast from './ui/Toast.svelte';
  import Stage from './board/Stage.svelte';
  import { Viewport } from './board/viewport.svelte';
  import { copyText } from './ui/clipboard';
  import { applyPageSettings } from './ui/pageSettings';
  import type { DifficultyId } from './core/difficulty';
  import type { GameAction } from './core/game';
  import { GENERATOR_VERSION } from './core/generator';
  import { type Identity, randomSeed, withSeed } from './core/identity';
  import { formatTime, t } from './i18n/index.svelte';
  import { canShare, linkedPuzzle, shareLink, showInAddressBar } from './link';
  import { flags, type Settings, settings as storedSettings } from './persist';
  import { Session } from './session.svelte';

  const link = linkedPuzzle();
  const session = new Session(link?.identity ?? { kind: 'std', difficulty: 'easy', seed: randomSeed() });
  const viewport = new Viewport(() => session.generated?.puzzle ?? null);
  let hidden = $state(document.visibilityState === 'hidden');
  let resultOpen = $state(false);
  let settingsOpen = $state(false);
  let settings = $state.raw(storedSettings.read());
  let customSize = $state(flags.read().customSize ?? { width: 10, height: 10 });
  let toast = $state<string | null>(null);
  let toastTimer: ReturnType<typeof setTimeout> | undefined;

  const game = $derived(session.game);
  const time = $derived(formatTime(session.clock.elapsed));
  const sharedLink = $derived(canShare ? shareLink(session.identity) : null);
  // The clock runs while the puzzle is on screen and nothing covers it.
  const running = $derived(session.generated !== null && !game.solved && !hidden && !resultOpen && !settingsOpen);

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

  $effect(() => showInAddressBar(session.identity));

  // The Custom popover offers the size last played, however the board was opened.
  $effect(() => {
    const { identity } = session;
    if (identity.kind !== 'custom') return;
    customSize = { width: identity.width, height: identity.height };
    untrack(() => flags.write({ ...flags.read(), customSize }));
  });

  if (link && link.version !== GENERATOR_VERSION) notify(t('otherVersion'));

  function notify(message: string) {
    clearTimeout(toastTimer);
    toast = message;
    toastTimer = setTimeout(() => (toast = null), 3500);
  }

  function changeSettings(next: Settings) {
    settings = next;
    storedSettings.write(next);
    applyPageSettings(next);
  }

  function onaction(action: GameAction) {
    if (session.play(action)) resultOpen = true;
  }

  function open(identity: Identity) {
    session.open(identity);
    resultOpen = false;
  }

  function newPuzzle() {
    session.newPuzzle();
    resultOpen = false;
  }

  function replay() {
    session.replay();
    resultOpen = false;
  }

  async function share(): Promise<boolean> {
    if (!sharedLink) return false;
    const copied = await copyText(sharedLink);
    if (copied) notify(t('linkCopied'));
    return copied;
  }
</script>

<svelte:document onvisibilitychange={() => (hidden = document.visibilityState === 'hidden')} />

<div class="app">
  <TopBar
    identity={session.identity}
    {time}
    showTimer={settings.showTimer}
    solved={game.solved}
    {customSize}
    onchoose={(d: DifficultyId) => open({ kind: 'std', difficulty: d, seed: randomSeed() })}
    oncustom={(width, height) => open({ kind: 'custom', width, height, seed: randomSeed() })}
    onresult={() => (resultOpen = true)}
    onsettings={() => (settingsOpen = true)}
  />
  <Stage
    {viewport}
    puzzle={session.generated?.puzzle ?? null}
    pieces={game.pieces}
    locked={game.solved}
    twoClick={settings.twoClick}
    {onaction}
  >
    {#if session.generating}
      <p class="message">{t('generating')}</p>
    {:else}
      <div class="message">
        <p>{t('cantCreate')}</p>
        <button class="btn primary" onclick={newPuzzle}>{t('newPuzzle')}</button>
      </div>
    {/if}
  </Stage>
  <BottomBar
    zoom={viewport.zoom}
    zoomSteps={viewport.steps}
    seed={session.identity.kind === 'daily' ? null : session.identity.seed}
    link={sharedLink}
    canUndo={!game.solved && game.undo.length > 0}
    canRedo={!game.solved && game.redo.length > 0}
    canClear={!game.solved && game.pieces.length > 0}
    onnew={newPuzzle}
    onseed={(seed) => open(withSeed(session.identity, seed))}
    onreplay={replay}
    onshare={share}
    onundo={() => onaction({ type: 'undo' })}
    onredo={() => onaction({ type: 'redo' })}
    onclear={() => onaction({ type: 'clear' })}
    onzoom={(zoom) => viewport.zoomTo(zoom)}
  />
</div>

<SolvedDialog
  open={resultOpen}
  {time}
  identity={session.identity}
  link={sharedLink}
  onclose={() => (resultOpen = false)}
  onnew={newPuzzle}
  onreplay={replay}
  onshare={share}
/>
<SettingsDialog open={settingsOpen} {settings} onchange={changeSettings} onclose={() => (settingsOpen = false)} />
<Toast message={toast} />

<style>
  .app {
    display: flex;
    flex-direction: column;
    height: 100vh;
    height: 100dvh;
  }

  .message {
    display: grid;
    justify-items: center;
    gap: 12px;
    margin: 0;
    color: var(--muted);
    font-size: 18px;
    font-weight: 700;
  }
  .message p {
    margin: 0;
  }
</style>
