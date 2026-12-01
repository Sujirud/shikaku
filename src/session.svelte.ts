import { type GameAction, newGame, play } from './core/game';
import type { Generated } from './core/generator';
import { boardSize, type Identity, puzzleFor, randomSeed, withSeed } from './core/identity';
import { type Clock, newClock, pause, tick } from './core/timer';

/** Boards larger than this take long enough to generate that the player should see it happening. */
const SLOW_CELLS = 400;

/** The puzzle being played: what names it, the generated puzzle, the player's pieces and the play time. */
export class Session {
  identity = $state.raw<Identity>({ kind: 'std', difficulty: 'easy', seed: '' });
  /** Null while generating, or if generation failed. */
  generated = $state.raw<Generated | null>(null);
  generating = $state(false);
  game = $state.raw(newGame());
  clock = $state.raw<Clock>(newClock());
  #opening = 0;

  constructor(identity: Identity) {
    this.open(identity);
  }

  open(identity: Identity) {
    this.identity = identity;
    this.game = newGame();
    const { width, height } = boardSize(identity);
    if (width * height <= SLOW_CELLS) return this.#show(puzzleFor(identity));
    // The generator holds the main thread for a moment: let "Generating…" reach the screen first.
    // A puzzle opened meanwhile wins.
    const opening = ++this.#opening;
    this.generated = null;
    this.generating = true;
    requestAnimationFrame(() =>
      requestAnimationFrame(() => {
        if (opening === this.#opening) this.#show(puzzleFor(identity));
      }),
    );
  }

  #show(generated: Generated | null) {
    this.#opening++;
    this.generated = generated;
    this.generating = false;
    this.#restartClock();
  }

  /** A fresh seed for the same kind of puzzle. */
  newPuzzle() {
    this.open(withSeed(this.identity, randomSeed()));
  }

  /** The same puzzle from the start: no pieces, no history, no time. */
  replay() {
    this.game = newGame();
    this.#restartClock();
  }

  /** Applies an action and tells whether it solved the puzzle. */
  play(action: GameAction): boolean {
    if (!this.generated) return false;
    const wasSolved = this.game.solved;
    this.game = play(this.generated.puzzle, this.game, action);
    if (wasSolved || !this.game.solved) return false;
    // Count up to the move that finished it; the clock stops from here.
    this.tick(performance.now());
    return true;
  }

  // The time counts from the moment the puzzle appears, not from the next tick.
  #restartClock() {
    this.clock = tick(newClock(), performance.now());
  }

  tick(now: number) {
    this.clock = tick(this.clock, now);
  }

  pause() {
    this.clock = pause(this.clock);
  }
}
