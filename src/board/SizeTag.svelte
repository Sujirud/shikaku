<script lang="ts">
  import { t } from '../i18n/index.svelte';

  let { width, height, color }: { width: number; height: number; color: number } = $props();

  // A side of 1 makes the product say nothing the area does not: 1×5 reads as just 5.
  const label = $derived(width === 1 || height === 1 ? String(width * height) : t('aimSize', { width, height, area: width * height }));
</script>

<span class="size-tag" style:--color="var(--piece-{color})">{label}</span>

<style>
  /* Sized in em of a font that follows the cell size --c, so the label keeps its look at every board size. */
  .size-tag {
    padding: 0.06em 0.3em;
    border: 0.09em solid var(--color);
    border-radius: 0.35em;
    background: rgb(70 72 60 / 0.85);
    color: #fff;
    font-weight: 700;
    font-size: calc(var(--c) * 0.32);
    line-height: 1.2;
    font-variant-numeric: tabular-nums;
    white-space: nowrap;
  }
</style>
