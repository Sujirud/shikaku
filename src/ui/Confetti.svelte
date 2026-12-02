<script lang="ts">
  import { PIECE_COLORS } from '../core/colors';

  let { onend }: { onend: () => void } = $props();

  const COUNT = 60;
  const between = (min: number, max: number) => min + Math.random() * (max - min);
  // Paper in the piece colours, each falling with its own drift, spin and speed.
  const papers = Array.from({ length: COUNT }, (_, i) => ({
    left: between(0, 100),
    color: i % PIECE_COLORS,
    drift: between(-90, 90),
    spin: between(-540, 540),
    flip: between(360, 1080),
    duration: between(1800, 2800),
    delay: between(0, 500),
  }));

  // A frame after mounting, so it goes into the top layer after the result dialog that opens with
  // it and falls over that dialog too. It never takes a click.
  function fall(layer: HTMLElement) {
    let ended = false;
    const frame = requestAnimationFrame(() => {
      layer.showPopover();
      const distance = layer.clientHeight + 40;
      const falls = [...layer.children].map((paper, i) => {
        const { drift, spin, flip, duration, delay } = papers[i];
        return paper.animate(
          [{ transform: 'none' }, { transform: `translate(${drift}px, ${distance}px) rotate(${spin}deg) rotateY(${flip}deg)` }],
          { duration, delay, easing: 'cubic-bezier(0.3, 0.1, 0.7, 1)' },
        ).finished;
      });
      Promise.all(falls).then(() => !ended && onend(), () => {});
    });
    return () => {
      ended = true;
      cancelAnimationFrame(frame);
    };
  }
</script>

<div class="confetti" popover="manual" aria-hidden="true" {@attach fall}>
  {#each papers as paper, i (i)}
    <i style:left="{paper.left}%" style:background="var(--piece-{paper.color})"></i>
  {/each}
</div>

<style>
  .confetti {
    inset: 0;
    width: 100%;
    height: 100%;
    max-width: none;
    max-height: none;
    margin: 0;
    padding: 0;
    border: 0;
    background: none;
    overflow: hidden;
    pointer-events: none;
  }
  /* Starts just above the screen. */
  i {
    position: absolute;
    top: -20px;
    width: 8px;
    height: 14px;
    border-radius: 2px;
  }
</style>
