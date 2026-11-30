<script lang="ts">
  import { icons, type IconName } from './icons';

  let { name, size = 20 }: { name: IconName; size?: number } = $props();
</script>

<svg width={size} height={size} viewBox="0 0 24 24" aria-hidden="true" focusable="false">{@html icons[name]}</svg>

<style>
  svg {
    flex: none;
    display: block;
  }
</style>
