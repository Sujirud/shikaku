<script lang="ts">
  import { on } from 'svelte/events';
  import Board, { type Landing } from './Board.svelte';
  import SizeTag from './SizeTag.svelte';
  import { type Aim, type Cell, KEYBOARD, keyboardAim, outcome, type PointerInput, rectBetween, step, twoClickTap } from './drawing';
  import { cellAt } from './geometry';
  import { boardKey, shortcut } from './keyboard';
  import { type Spread, type View, wheelZoom } from './view';
  import type { Viewport } from './viewport.svelte';
  import { chooseColor, colorChoices } from '../core/colors';
  import type { GameAction, Piece, PieceAction } from '../core/game';
  import { contains, type Puzzle } from '../core/puzzle';
  import { t } from '../i18n/index.svelte';
  import type { Snippet } from 'svelte';

  let {
    viewport,
    puzzle,
    pieces,
    highlightErrors,
    landing,
    solved,
    twoClick,
    onaction,
    children,
  }: {
    /** Where the board sits in this area; the area measures itself into it. */
    viewport: Viewport;
    /** Null while there is no board to show; the children explain why. */
    puzzle: Puzzle | null;
    pieces: Piece[];
    highlightErrors: boolean;
    landing: Landing | null;
    /** A solved board takes no drawing, and its pieces celebrate. */
    solved: boolean;
    /** Two-click select: taps choose two corners, and dragging on the board moves it. */
    twoClick: boolean;
    onaction: (action: GameAction) => void;
    children?: Snippet;
  } = $props();

  type Point = { x: number; y: number };
  /** Safari's trackpad pinch: `scale` is relative to the start of the gesture. */
  type GestureEvent = UIEvent & { scale: number; clientX: number; clientY: number };

  /** How far above a finger its aim's size floats, clear of the fingertip. */
  const FINGER_GAP = 48;
  /** How far a press that may move the board travels before it is a drag rather than a tap. */
  const SLOP = 8;

  let stage = $state<HTMLElement>();
  let aim = $state<Aim | null>(null);
  /** The colour the aimed piece will get. */
  let color = $state(0);
  /**
   * A press that moves the board, and where its pointer was last seen. It moves the board once it
   * has travelled past SLOP from where it started; until then it may be a tap, which with two-click
   * select chooses `cell`, or drops the corner when it is off the board (`cell` null).
   */
  let moving = $state.raw<{ pointerId: number; x: number; y: number; startX: number; startY: number; dragged: boolean; cell: Cell | null } | null>(
    null,
  );
  /** While Space is held, a press anywhere moves the board instead of drawing. */
  let spaceHeld = $state(false);
  /** Where the aiming pointer was last seen on the screen: the aim follows the board moving under it. */
  let pointer = $state.raw({ clientX: 0, clientY: 0 });
  /** The aim comes from a finger, which hides the middle of the rectangle: its size floats above the finger. */
  let fingerAim = $state(false);
  /** The floating size tag's measured size, to keep it on the screen. */
  let tagWidth = $state(0);
  let tagHeight = $state(0);
  /** The zoom a Safari trackpad pinch started from. */
  let pinchFrom: number | null = null;
  /** Fingers on the stage and where they are, in client coordinates. */
  const touches = new Map<number, Point>();
  /** Two fingers zooming and moving the board together: which, and the view and their spread when they came down. */
  let pinch: { ids: [number, number]; start: View; from: Spread } | null = null;
  /** The keyboard's cell; every new puzzle starts it in the top-left corner. */
  let cursor = $derived.by((): Cell => {
    void puzzle;
    return { x: 0, y: 0 };
  });
  /** The cursor shows while the board is used from the keyboard. */
  let showCursor = $state(false);
  /** Space went down on the board and no press has moved the board since, so its release draws. */
  let spaceTap = false;
  /** Two-click select's first corner; a new puzzle, or turning the setting off, drops it. */
  let corner = $derived.by((): Cell | null => {
    void puzzle;
    void twoClick;
    return null;
  });
  /** The cell under the mouse while a corner is chosen, where the rectangle reaches. Touch has no hover. */
  let hover = $state<Cell | null>(null);

  // Whole pixels keep the board's edges and text sharp. Hit-testing reads this box rather than the
  // DOM, which catches up only after the board moves, while the aim must follow at once.
  const box = $derived(
    viewport.layout && { ...viewport.layout, x: Math.round(viewport.layout.x), y: Math.round(viewport.layout.y) },
  );
  // What the next release, or with two-click select the next tap, would do.
  const pending = $derived.by((): PieceAction | null => {
    if (aim) return outcome(aim, color, pieces);
    return corner && { type: 'place', piece: { ...rectBetween(corner, hover ?? corner), color } };
  });
  /** A finger is drawing a rectangle, so its size floats above the finger rather than in the middle. */
  const fingerTag = $derived(fingerAim && aim !== null && pending?.type === 'place');
  /** A pointer is aiming: the aim follows it as the board moves, and near an edge the board moves. */
  const aiming = $derived(aim !== null && !aim.lifted && aim.pointerId !== KEYBOARD);
  // What a screen reader hears about the cursor's cell while the board is used from the keyboard.
  const announcement = $derived.by(() => {
    if (!showCursor || !puzzle) return '';
    const { x, y } = cursor;
    let text = t('cellPosition', { row: y + 1, column: x + 1 });
    const clue = puzzle.clues.find((c) => c.x === x && c.y === y);
    if (clue) text += t('cellClue', { n: clue.n });
    const piece = pieces.find((p) => contains(p, x, y));
    if (pending?.type === 'place') text += t('cellAim', { width: pending.piece.w, height: pending.piece.h });
    else if (piece) text += t('cellPiece', { width: piece.w, height: piece.h });
    return text;
  });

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

  function stagePoint(e: { clientX: number; clientY: number }): Point {
    const area = stage!.getBoundingClientRect();
    return { x: e.clientX - area.left, y: e.clientY - area.top };
  }

  function cellUnder(p: Point) {
    const b = box!;
    return cellAt(p.x - b.x, p.y - b.y, b.width, b.height, puzzle!.width, puzzle!.height);
  }

  function spread([a, b]: [number, number]): Spread {
    const area = stage!.getBoundingClientRect();
    const [p, q] = [touches.get(a)!, touches.get(b)!];
    return { x: (p.x + q.x) / 2 - area.left, y: (p.y + q.y) / 2 - area.top, distance: Math.hypot(p.x - q.x, p.y - q.y) };
  }

  /** The board moved under an aiming pointer that stayed put: the aim follows to the cell now under it. */
  function follow() {
    if (aiming && box) handle({ type: 'move', pointerId: aim!.pointerId, cell: cellUnder(stagePoint(pointer)), pressed: true });
  }

  function onpointerdown(e: PointerEvent) {
    // Every finger that lands here is followed to its release, even past the stage's edge.
    if (e.pointerType === 'touch') {
      touches.set(e.pointerId, { x: e.clientX, y: e.clientY });
      stage!.setPointerCapture(e.pointerId);
    }
    // A press while Space is down moves the board, so the release of Space draws nothing.
    spaceTap = false;
    showCursor = false;
    // Fingers beyond the two that pinch take no part.
    if (!puzzle || !box || pinch) return;
    // A pointer takes over from a rectangle the keyboard left unfinished.
    if (aim?.pointerId === KEYBOARD) aim = null;
    // One press moves the board at a time, but a second finger turns it into a pinch. The same
    // pointer pressing again was released unseen.
    if (moving && moving.pointerId !== e.pointerId && touches.size < 2) return;
    moving = null;
    const p = stagePoint(e);
    const onBoard = p.x >= box.x && p.x < box.x + box.width && p.y >= box.y && p.y < box.y + box.height;
    // Space turns any press into moving the board, and a solved board takes no changes.
    const edits = onBoard && !spaceHeld && !solved;
    // The keyboard carries on from the last cell pressed.
    if (onBoard && !spaceHeld) cursor = cellUnder(p);
    // With two-click select, a press on the board is a tap or moves the board: it never drags out a rectangle.
    const taps = twoClick && edits && e.button === 0;
    const before = aim;
    // A second pointer drops the drawing of the first.
    handle({ type: 'down', pointerId: e.pointerId, cell: cellUnder(p), edits: edits && !taps, button: e.button, isPrimary: e.isPrimary });
    if (touches.size === 2) {
      const ids = [...touches.keys()] as [number, number];
      pinch = { ids, start: viewport.view, from: spread(ids) };
    } else if (aim && aim !== before) {
      pointer = { clientX: e.clientX, clientY: e.clientY };
      fingerAim = e.pointerType === 'touch';
      stage!.setPointerCapture(e.pointerId);
    } else if (e.isPrimary && (e.button === 1 || (e.button === 0 && !edits) || taps)) {
      const [x, y] = [e.clientX, e.clientY];
      moving = { pointerId: e.pointerId, x, y, startX: x, startY: y, dragged: false, cell: taps ? cellUnder(p) : null };
      stage!.setPointerCapture(e.pointerId);
    }
  }

  function onpointermove(e: PointerEvent) {
    if (touches.has(e.pointerId)) touches.set(e.pointerId, { x: e.clientX, y: e.clientY });
    if (pinch?.ids.includes(e.pointerId)) {
      viewport.pinch(pinch.start, pinch.from, spread(pinch.ids));
    } else if (moving?.pointerId === e.pointerId) {
      // No button held: a release the page did not hear, or one Chrome reports before its pointerup.
      if (e.buttons === 0) lift(e.pointerId, true);
      else if (moving.dragged || Math.hypot(e.clientX - moving.startX, e.clientY - moving.startY) >= SLOP) {
        // The first move past the slop catches the board up with the pointer.
        viewport.pan(e.clientX - moving.x, e.clientY - moving.y);
        moving = { ...moving, x: e.clientX, y: e.clientY, dragged: true };
      }
    } else if (aim?.pointerId === e.pointerId && box) {
      pointer = { clientX: e.clientX, clientY: e.clientY };
      handle({ type: 'move', pointerId: e.pointerId, cell: cellUnder(stagePoint(e)), pressed: (e.buttons & 1) === 1 });
    } else if (corner && e.pointerType !== 'touch' && e.buttons === 0 && box) {
      const at = cellUnder(stagePoint(e));
      if (hover && at.x === hover.x && at.y === hover.y) return;
      hover = at;
      // The colour only changes when the rule rules it out, so the outline does not flicker.
      color = chooseColor(colorChoices(pieces, rectBetween(corner, at)), color, randomInt);
    }
  }

  /** A two-click tap: on a cell it chooses the first corner or finishes the rectangle; off the board it drops the corner. */
  function tap(cell: Cell | null) {
    hover = null;
    if (!cell) {
      corner = null;
      return;
    }
    color = chooseColor(colorChoices(pieces, rectBetween(corner ?? cell, cell)), corner ? color : null, randomInt);
    const next = twoClickTap(corner, cell, color, pieces);
    corner = next.corner;
    if (next.action) onaction(next.action);
  }

  /**
   * A pointer left the screen, `released` rather than taken over by the browser: true if it was
   * pinching or moving the board, which ends with it. A release that never became a drag is a tap.
   */
  function lift(pointerId: number, released: boolean): boolean {
    touches.delete(pointerId);
    if (pinch?.ids.includes(pointerId)) {
      // The finger still down carries on moving the board from where it is.
      const rest = pinch.ids.find((id) => id !== pointerId)!;
      const at = touches.get(rest);
      pinch = null;
      moving = at ? { pointerId: rest, ...at, startX: at.x, startY: at.y, dragged: true, cell: null } : null;
      return true;
    }
    if (moving?.pointerId !== pointerId) return false;
    const press = moving;
    moving = null;
    if (released && !press.dragged && twoClick) tap(press.cell);
    return true;
  }

  function onpointerup(e: PointerEvent) {
    if (!lift(e.pointerId, true) && aim && box) handle({ type: 'up', pointerId: e.pointerId, cell: cellUnder(stagePoint(e)) });
  }

  function onpointercancel(e: PointerEvent) {
    if (!lift(e.pointerId, false) && aim) handle({ type: 'cancel', pointerId: e.pointerId });
  }

  function onlostpointercapture(e: PointerEvent) {
    if (aim) handle({ type: 'captureLost', pointerId: e.pointerId });
  }

  /** Moves the cursor, stretching a rectangle drawn from the keyboard with it, and keeps it in view. */
  function moveCursor(dx: number, dy: number) {
    cursor = { x: Math.min(puzzle!.width - 1, Math.max(0, cursor.x + dx)), y: Math.min(puzzle!.height - 1, Math.max(0, cursor.y + dy)) };
    if (aim?.pointerId === KEYBOARD) setAim(keyboardAim(aim.start, cursor));
    viewport.reveal(cursor.x, cursor.y);
  }

  /** Space or Enter: starts a rectangle at the cursor, or places the one started. */
  function confirm() {
    if (solved) return;
    if (!aim) {
      fingerAim = false;
      corner = null;
      setAim(keyboardAim(cursor, cursor));
    } else if (aim.pointerId === KEYBOARD) {
      const done = aim;
      aim = null;
      onaction(outcome(done, color, pieces));
    }
  }

  function setAim(next: Aim) {
    recolor(next);
    aim = next;
  }

  function onkeydown(e: KeyboardEvent) {
    // Space draws on release, once it is clear it is not held to move the board with the mouse.
    if (e.key === ' ') {
      e.preventDefault();
      if (!e.repeat) spaceTap = true;
      return;
    }
    const key = boardKey(e);
    if (!key) return;
    e.preventDefault();
    showCursor = true;
    if (key.type === 'move') moveCursor(key.dx, key.dy);
    else if (key.type === 'confirm') confirm();
    else onaction({ type: 'remove', ...cursor });
  }

  function onkeyup(e: KeyboardEvent) {
    if (e.key !== ' ' || !spaceTap) return;
    spaceTap = false;
    showCursor = true;
    confirm();
  }

  /** Undo, redo and zoom from anywhere outside text fields and dialogs. */
  function onShortcut(e: KeyboardEvent) {
    const command = shortcut(e);
    if (!command) return;
    e.preventDefault();
    if (command === 'undo' || command === 'redo') return onaction({ type: command });
    const zoom = command === 'zoomFit' ? 1 : viewport.nextStep(command === 'zoomIn' ? 1 : -1);
    if (zoom === null) return;
    viewport.zoomTo(zoom);
    if (showCursor) viewport.reveal(cursor.x, cursor.y);
  }

  // Scrolling moves the board; with Ctrl or ⌘, which is also how Chrome and Firefox report a
  // trackpad pinch, it zooms around the pointer.
  function onwheel(e: WheelEvent) {
    if (!box) return;
    e.preventDefault();
    const unit = e.deltaMode === WheelEvent.DOM_DELTA_LINE ? 16 : e.deltaMode === WheelEvent.DOM_DELTA_PAGE ? viewport.height : 1;
    if (e.ctrlKey || e.metaKey) {
      const p = stagePoint(e);
      // A pinch Safari reports as gesture events is already zooming.
      if (pinchFrom === null) viewport.gestureZoom(wheelZoom(viewport.zoom, e.deltaY * unit), p.x, p.y);
    } else {
      viewport.pan(-e.deltaX * unit, -e.deltaY * unit);
    }
    follow();
  }

  // Safari reports a trackpad pinch only as gesture events, with the scale since the pinch began.
  function safariPinch(node: HTMLElement) {
    const off = [
      on(node, 'gesturestart', (e) => {
        e.preventDefault();
        if (touches.size === 0) pinchFrom = viewport.zoom;
      }),
      on(node, 'gesturechange', (e) => {
        e.preventDefault();
        if (pinchFrom === null) return;
        const g = e as GestureEvent;
        const p = stagePoint(g);
        viewport.gestureZoom(pinchFrom * g.scale, p.x, p.y);
        follow();
      }),
      on(node, 'gestureend', () => (pinchFrom = null)),
    ];
    return () => off.forEach((remove) => remove());
  }

  // While aiming near an edge, the part of the board beyond it comes into view.
  $effect(() => {
    if (!aiming) return;
    let last = performance.now();
    let frame = requestAnimationFrame(function tick(now) {
      // A long gap (a hidden tab) must not move the board in one jump.
      const ms = Math.min(50, Math.max(0, now - last));
      last = now;
      const at = stagePoint(pointer);
      if (viewport.edgePan(at.x, at.y, ms)) follow();
      frame = requestAnimationFrame(tick);
    });
    return () => cancelAnimationFrame(frame);
  });

  // Keys typed into a field, or pressed in a dialog over the board, are not meant for the board.
  const elsewhere = (target: EventTarget | null) =>
    target instanceof HTMLInputElement || target instanceof HTMLTextAreaElement || (target instanceof Element && target.closest('dialog') !== null);
</script>

<svelte:window
  onkeydown={(e) => {
    if (e.key === 'Escape') {
      if (aim) handle({ type: 'escape' });
      corner = null;
    }
    if (elsewhere(e.target)) return;
    if (e.key === ' ') spaceHeld = true;
    onShortcut(e);
  }}
  onkeyup={(e) => {
    if (e.key === ' ') spaceHeld = false;
  }}
  onblur={() => (spaceHeld = false)}
/>

<main
  class="stage"
  class:grab={spaceHeld}
  class:grabbing={moving?.dragged}
  bind:this={stage}
  bind:clientWidth={viewport.width}
  bind:clientHeight={viewport.height}
  {onpointerdown}
  {onpointermove}
  {onpointerup}
  {onpointercancel}
  {onlostpointercapture}
  {onwheel}
  oncontextmenu={(e) => e.preventDefault()}
  {@attach safariPinch}
>
  {#if puzzle}
    {#if box && viewport.drawnCell}
      <div class="view" style:transform="translate({box.x}px, {box.y}px) scale({box.cell / viewport.drawnCell})">
        <!-- The board is one focusable control whose keys the stage handles; ARIA's application
             role tells screen readers to pass those keys on. -->
        <Board
          role="application"
          tabindex={0}
          aria-label={t('board', { width: puzzle.width, height: puzzle.height })}
          aria-describedby="board-help"
          {puzzle}
          {pieces}
          {highlightErrors}
          {landing}
          {solved}
          {pending}
          sizeTag={!fingerTag}
          cursor={showCursor ? cursor : null}
          cell={viewport.drawnCell}
          {onkeydown}
          {onkeyup}
          onfocus={(e) => (showCursor = e.currentTarget.matches(':focus-visible'))}
          onblur={() => {
            showCursor = false;
            spaceTap = false;
          }}
        />
      </div>
      {#if fingerTag && pending?.type === 'place'}
        <div
          class="finger-tag"
          style:--c="{box.cell}px"
          style:left="clamp({tagWidth / 2}px + env(safe-area-inset-left), {pointer.clientX}px, 100vw - {tagWidth / 2}px - env(safe-area-inset-right))"
          style:top="max({pointer.clientY - FINGER_GAP}px, {tagHeight}px + env(safe-area-inset-top))"
          bind:offsetWidth={tagWidth}
          bind:offsetHeight={tagHeight}
        >
          <SizeTag width={pending.piece.w} height={pending.piece.h} color={pending.piece.color} />
        </div>
      {/if}
    {/if}
    <p id="board-help" hidden>{t('boardHelp')}</p>
    <p class="announce" role="status">{announcement}</p>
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
    /* Clipped without being a scroll container, so focusing the board never scrolls it aside. */
    overflow: clip;
  }
  .stage.grab {
    cursor: grab;
  }
  .stage.grabbing {
    cursor: grabbing;
  }

  /* Placed by a translate and, during a zoom gesture, scaled from the top-left corner; a layer of
     its own keeps that to compositing. */
  .view {
    position: absolute;
    top: 0;
    left: 0;
    transform-origin: 0 0;
    will-change: transform;
  }

  .announce {
    position: absolute;
    width: 1px;
    height: 1px;
    margin: 0;
    overflow: hidden;
    clip-path: inset(50%);
    white-space: nowrap;
  }

  /* Centred above the point it is placed at. Placed on the screen rather than in the stage, so a
     finger near the top of the board can still have it above, over the top bar. */
  .finger-tag {
    position: fixed;
    transform: translate(-50%, -100%);
    display: flex;
    pointer-events: none;
  }
</style>
