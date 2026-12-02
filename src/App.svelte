<script lang="ts">
  import { untrack } from 'svelte';
  import TopBar from './ui/TopBar.svelte';
  import BottomBar from './ui/BottomBar.svelte';
  import Confetti from './ui/Confetti.svelte';
  import DailyDialog from './ui/DailyDialog.svelte';
  import HowToPlayDialog from './ui/HowToPlayDialog.svelte';
  import LeaveDialog from './ui/LeaveDialog.svelte';
  import SettingsDialog from './ui/SettingsDialog.svelte';
  import SolvedDialog from './ui/SolvedDialog.svelte';
  import StatsDialog from './ui/StatsDialog.svelte';
  import Toast from './ui/Toast.svelte';
  import type { Landing } from './board/Board.svelte';
  import Stage from './board/Stage.svelte';
  import { Viewport } from './board/viewport.svelte';
  import { copyText } from './ui/clipboard';
  import { vibrate } from './ui/haptics';
  import { modals } from './ui/modals.svelte';
  import { applyPageSettings, reducedMotion } from './ui/pageSettings';
  import { playSound, setSound } from './ui/sound';
  import { localDate } from './core/calendar';
  import type { DifficultyId } from './core/difficulty';
  import { feedbackFor } from './core/feedback';
  import { canClear, canRedo, canUndo, type GameAction, hasProgress } from './core/game';
  import { GENERATOR_VERSION } from './core/generator';
  import { streakFor } from './core/daily';
  import { type Identity, identityKey, randomSeed, withDifficulty, withSeed } from './core/identity';
  import { recordSolve, type SolveResult } from './core/solveLog';
  import { formatTime, t } from './i18n/index.svelte';
  import { canShare, linkedPuzzle, shareLink, showInAddressBar } from './link';
  import { flags, savedGame, type Settings, settings as storedSettings, solveLog } from './persist';
  import { Session } from './session.svelte';
  import { today } from './today.svelte';

  /** How often the time played is saved while the clock runs; every other change is saved at once. */
  const SAVE_EVERY = 5000;

  const link = linkedPuzzle(today.date);
  const saved = savedGame.read();
  // The saved game comes back where it was left. A link to another puzzle then changes puzzle like
  // any other way (at the end of this script), so it asks first when progress would be lost.
  const session = saved
    ? new Session(saved.identity, saved)
    : new Session(link?.identity ?? { kind: 'std', difficulty: flags.read().difficulty, seed: randomSeed() });
  const viewport = new Viewport(() => session.generated?.puzzle ?? null);
  let hidden = $state(document.visibilityState === 'hidden');
  let resultOpen = $state(false);
  let settingsOpen = $state(false);
  let statsOpen = $state(false);
  let dailyOpen = $state(false);
  // How to play opens by itself until it has been closed once; like any dialog, it holds the clock.
  let helpOpen = $state(!flags.read().seenHowToPlay);
  let settings = $state.raw(storedSettings.read());
  let customSize = $state(flags.read().customSize ?? { width: 10, height: 10 });
  let landing = $state.raw<Landing | null>(null);
  let solves = $state.raw(solveLog.read());
  /** What solving this puzzle did to the stats, shown in its result. */
  let solveResult = $state.raw<SolveResult | null>(null);
  let celebrating = $state(false);
  /** A change of puzzle waiting for the player to confirm leaving the one in progress. */
  let leaving = $state.raw<(() => void) | null>(null);
  let toast = $state<string | null>(null);
  let toastTimer: ReturnType<typeof setTimeout> | undefined;

  const game = $derived(session.game);
  const time = $derived(formatTime(session.clock.elapsed));
  const sharedLink = $derived(canShare ? shareLink(session.identity) : null);
  const streak = $derived(streakFor(solves, session.identity, today.date));
  // The clock runs while the puzzle is on screen and no dialog covers it.
  const running = $derived(session.generated !== null && !game.solved && !hidden && modals.open === 0);

  // Stopping and saving happen here, not in the cleanup: a cleanup sees the state from before the
  // change that stopped the clock, so it would put back the time before the solving move and save
  // the board without its last piece.
  $effect(() => {
    if (!running) {
      // Also covers a puzzle that appears while the clock is stopped, such as in a hidden tab.
      // Stopping covers the page being hidden, which may be the last chance to save.
      untrack(() => {
        session.pause();
        save();
      });
      return;
    }
    untrack(() => session.tick(performance.now()));
    const timer = setInterval(() => session.tick(performance.now()), 250);
    const saving = setInterval(save, SAVE_EVERY);
    return () => {
      clearInterval(timer);
      clearInterval(saving);
    };
  });

  // Every change of puzzle or pieces is saved at once.
  $effect(() => {
    void session.identity;
    void session.game;
    untrack(save);
  });

  // While the player decides whether to leave for a link, the address bar keeps that link; staying
  // puts the puzzle being played back.
  $effect(() => {
    if (!leaving) showInAddressBar(session.identity);
  });

  // The Custom popover offers the size last played, and a fresh visit with no game to go back to
  // takes the difficulty last played, however the board was opened.
  $effect(() => {
    const { identity } = session;
    if (identity.kind === 'custom') {
      customSize = { width: identity.width, height: identity.height };
      untrack(() => flags.write({ ...flags.read(), customSize }));
    } else {
      const { difficulty } = identity;
      untrack(() => flags.write({ ...flags.read(), difficulty }));
    }
  });

  if (link && link.version !== GENERATOR_VERSION) notify(t('otherVersion'));

  function save() {
    savedGame.write({ identity: session.identity, game: session.game, elapsed: session.clock.elapsed });
  }

  function notify(message: string) {
    clearTimeout(toastTimer);
    toast = message;
    toastTimer = setTimeout(() => (toast = null), 3500);
  }

  function changeSettings(next: Settings) {
    settings = next;
    storedSettings.write(next);
    applyPageSettings(next);
    setSound(next.sound);
  }

  function onaction(action: GameAction) {
    const before = session.game;
    const solved = session.play(action);
    const feedback = session.generated && feedbackFor(session.generated.puzzle, before, session.game, action, settings.highlightErrors);
    if (feedback) {
      playSound(feedback.cue);
      if (settings.haptics) vibrate(feedback.cue);
      // Pieces brought back by undo or redo do not land again.
      landing = feedback.placed && { piece: feedback.placed, motion: feedback.cue === 'wrong' ? 'shake' : 'pop' };
    }
    if (solved) {
      // Only the solving move gets here, so a finished game brought back by a reload is not counted again.
      const recorded = recordSolve(solves, session.identity, session.clock.elapsed, localDate(new Date()));
      solves = recorded.log;
      solveLog.write(solves);
      solveResult = recorded.result;
      celebrating = recorded.result === 'newBest' && !reducedMotion();
      resultOpen = true;
    }
  }

  /** Every way to change puzzle, Replay included, comes here; progress that would be lost asks first. */
  function changePuzzle(start: () => void) {
    if (settings.confirmLeave && hasProgress(game)) leaving = start;
    else begin(start);
  }

  // Nothing from the last game stays on screen.
  function begin(start: () => void) {
    start();
    resultOpen = false;
    solveResult = null;
    celebrating = false;
    landing = null;
  }

  function leave(askAgain: boolean) {
    const start = leaving;
    leaving = null;
    if (!askAgain) changeSettings({ ...settings, confirmLeave: false });
    if (start) begin(start);
  }

  // The note in the result of the puzzle on screen describes a solve that a reset deletes.
  function resetStats() {
    solves = [];
    solveLog.write(solves);
    solveResult = null;
  }

  function closeHelp() {
    helpOpen = false;
    flags.write({ ...flags.read(), seenHowToPlay: true });
  }

  const open = (identity: Identity) => changePuzzle(() => session.open(identity));
  const newPuzzle = () => changePuzzle(() => session.newPuzzle());
  const replay = () => changePuzzle(() => session.replay());

  // The puzzle being played stays as it is when its card is chosen again.
  function playDaily(identity: Identity) {
    dailyOpen = false;
    if (identityKey(identity) !== identityKey(session.identity)) open(identity);
  }

  async function share(): Promise<boolean> {
    if (!sharedLink) return false;
    const copied = await copyText(sharedLink);
    if (copied) notify(t('linkCopied'));
    return copied;
  }

  if (saved && link && identityKey(link.identity) !== identityKey(saved.identity)) open(link.identity);
</script>

<svelte:window onpagehide={save} />
<svelte:document onvisibilitychange={() => (hidden = document.visibilityState === 'hidden')} />

<div class="app">
  <TopBar
    identity={session.identity}
    {time}
    showTimer={settings.showTimer}
    solved={game.solved}
    {customSize}
    ondaily={() => (dailyOpen = true)}
    onchoose={(d: DifficultyId) => open(withDifficulty(session.identity, d, randomSeed()))}
    oncustom={(width, height) => open({ kind: 'custom', width, height, seed: randomSeed() })}
    onresult={() => (resultOpen = true)}
    onstats={() => (statsOpen = true)}
    onhelp={() => (helpOpen = true)}
    onsettings={() => (settingsOpen = true)}
  />
  <Stage
    {viewport}
    puzzle={session.generated?.puzzle ?? null}
    pieces={game.pieces}
    highlightErrors={settings.highlightErrors}
    {landing}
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
    canUndo={canUndo(game)}
    canRedo={canRedo(game)}
    canClear={canClear(game)}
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
  result={solveResult}
  {streak}
  link={sharedLink}
  onclose={() => (resultOpen = false)}
  onnew={newPuzzle}
  onreplay={replay}
  onshare={share}
/>
{#if celebrating}
  <Confetti onend={() => (celebrating = false)} />
{/if}
<StatsDialog open={statsOpen} log={solves} today={today.date} onreset={resetStats} onclose={() => (statsOpen = false)} />
<DailyDialog open={dailyOpen} today={today.date} log={solves} onplay={playDaily} onclose={() => (dailyOpen = false)} />
<HowToPlayDialog open={helpOpen} twoClick={settings.twoClick} onclose={closeHelp} />
<LeaveDialog open={leaving !== null} onleave={leave} onstay={() => (leaving = null)} />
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
