<script lang="ts">
  import { on } from 'svelte/events';
  import Board from './Board.svelte';
  import SizeTag from './SizeTag.svelte';
  import { type Aim, outcome, type PointerInput, rectBetween, step } from './drawing';
  import { cellAt } from './geometry';
  import { type Spread, type View, wheelZoom } from './view';
  import type { Viewport } from './viewport.svelte';
  import { chooseColor, colorChoices } from '../core/colors';
  import type { GameAction, Piece } from '../core/game';
  import type { Puzzle } from '../core/puzzle';
  import type { Snippet } from 'svelte';

  let {
    viewport,
    puzzle,
    pieces,
    locked,
    onaction,
    children,
  }: {
    /** Where the board sits in this area; the area measures itself into it. */
    viewport: Viewport;
    /** Null while there is no board to show; the children explain why. */
    puzzle: Puzzle | null;
    pieces: Piece[];
    /** A solved board takes no drawing. */
    locked: boolean;
    onaction: (action: GameAction) => void;
    children?: Snippet;
  } = $props();

  type Point = { x: number; y: number };
  /** Safari's trackpad pinch: `scale` is relative to the start of the gesture. */
  type GestureEvent = UIEvent & { scale: number; clientX: number; clientY: number };

  /** How far above a finger its aim's size floats, clear of the fingertip. */
  const FINGER_GAP = 48;

  let stage = $state<HTMLElement>();
  let aim = $state<Aim | null>(null);
  /** The colour the aimed piece will get. */
  let color = $state(0);
  /** A press that moves the board, and where its pointer was last seen. */
  let moving = $state.raw<{ pointerId: number; x: number; y: number } | null>(null);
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

  // Whole pixels keep the board's edges and text sharp. Hit-testing reads this box rather than the
  // DOM, which catches up only after the board moves, while the aim must follow at once.
  const box = $derived(
    viewport.layout && { ...viewport.layout, x: Math.round(viewport.layout.x), y: Math.round(viewport.layout.y) },
  );
  const pending = $derived(aim && outcome(aim, color, pieces));
  const aiming = $derived(aim !== null && !aim.lifted);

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
    // Fingers beyond the two that pinch take no part.
    if (!puzzle || !box || pinch) return;
    // One press moves the board at a time, but a second finger turns it into a pinch. The same
    // pointer pressing again was released unseen.
    if (moving && moving.pointerId !== e.pointerId && touches.size < 2) return;
    moving = null;
    const p = stagePoint(e);
    const onBoard = p.x >= box.x && p.x < box.x + box.width && p.y >= box.y && p.y < box.y + box.height;
    // Space turns any press into moving the board, and a solved board takes no changes.
    const edits = onBoard && !spaceHeld && !locked;
    const before = aim;
    // A second pointer drops the drawing of the first.
    handle({ type: 'down', pointerId: e.pointerId, cell: cellUnder(p), edits, button: e.button, isPrimary: e.isPrimary });
    if (touches.size === 2) {
      const ids = [...touches.keys()] as [number, number];
      pinch = { ids, start: viewport.view, from: spread(ids) };
    } else if (aim && aim !== before) {
      pointer = { clientX: e.clientX, clientY: e.clientY };
      fingerAim = e.pointerType === 'touch';
      stage!.setPointerCapture(e.pointerId);
    } else if (e.isPrimary && (e.button === 1 || (e.button === 0 && !edits))) {
      moving = { pointerId: e.pointerId, x: e.clientX, y: e.clientY };
      stage!.setPointerCapture(e.pointerId);
    }
  }

  function onpointermove(e: PointerEvent) {
    if (touches.has(e.pointerId)) touches.set(e.pointerId, { x: e.clientX, y: e.clientY });
    if (pinch?.ids.includes(e.pointerId)) {
      viewport.pinch(pinch.start, pinch.from, spread(pinch.ids));
    } else if (moving?.pointerId === e.pointerId) {
      // No button held: a release the page did not hear, or one Chrome reports before its pointerup.
      if (e.buttons === 0) moving = null;
      else {
        viewport.pan(e.clientX - moving.x, e.clientY - moving.y);
        moving = { ...moving, x: e.clientX, y: e.clientY };
      }
    } else if (aim?.pointerId === e.pointerId && box) {
      pointer = { clientX: e.clientX, clientY: e.clientY };
      handle({ type: 'move', pointerId: e.pointerId, cell: cellUnder(stagePoint(e)), pressed: (e.buttons & 1) === 1 });
    }
  }

  /** A pointer left the screen: true if it was pinching or moving the board, which ends with it. */
  function lift(pointerId: number): boolean {
    touches.delete(pointerId);
    if (pinch?.ids.includes(pointerId)) {
      // The finger still down carries on moving the board from where it is.
      const rest = pinch.ids.find((id) => id !== pointerId)!;
      const at = touches.get(rest);
      pinch = null;
      moving = at ? { pointerId: rest, ...at } : null;
      return true;
    }
    if (moving?.pointerId !== pointerId) return false;
    moving = null;
    return true;
  }

  function onpointerup(e: PointerEvent) {
    if (!lift(e.pointerId) && aim && box) handle({ type: 'up', pointerId: e.pointerId, cell: cellUnder(stagePoint(e)) });
  }

  function onpointercancel(e: PointerEvent) {
    if (!lift(e.pointerId) && aim) handle({ type: 'cancel', pointerId: e.pointerId });
  }

  function onlostpointercapture(e: PointerEvent) {
    if (aim) handle({ type: 'captureLost', pointerId: e.pointerId });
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

  const typing = (target: EventTarget | null) => target instanceof HTMLInputElement || target instanceof HTMLTextAreaElement;
</script>

<svelte:window
  onkeydown={(e) => {
    if (e.key === 'Escape' && aim) handle({ type: 'escape' });
    if (e.key === ' ' && !typing(e.target)) spaceHeld = true;
  }}
  onkeyup={(e) => {
    if (e.key === ' ') spaceHeld = false;
  }}
  onblur={() => (spaceHeld = false)}
/>

<main
  class="stage"
  class:grab={spaceHeld}
  class:grabbing={moving !== null}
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
        <Board {puzzle} {pieces} {pending} sizeTag={!fingerAim} cell={viewport.drawnCell} />
      </div>
      {#if fingerAim && pending?.type === 'place'}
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

  /* Centred above the point it is placed at. Placed on the screen rather than in the stage, so a
     finger near the top of the board can still have it above, over the top bar. */
  .finger-tag {
    position: fixed;
    transform: translate(-50%, -100%);
    display: flex;
    pointer-events: none;
  }
</style>
