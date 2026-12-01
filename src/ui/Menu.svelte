<script lang="ts" generics="T extends string | number">
  import type { Snippet } from 'svelte';
  import Popover from './Popover.svelte';

  let {
    id,
    label,
    anchor,
    above = false,
    options,
    selected,
    onpick,
    numeric = false,
    children,
  }: {
    id: string;
    label: string;
    /** The button the menu opens from; it names the menu with `popovertarget={id}`. */
    anchor: () => HTMLElement | undefined;
    above?: boolean;
    options: readonly { value: T; label: string }[];
    /** The choice shown as chosen, if any. */
    selected: T | null;
    /** Called after the menu closes. */
    onpick: (value: T) => void;
    /** Right-aligned figures, for numbers that should line up. */
    numeric?: boolean;
    /** Items after the choices, such as one that opens something else. */
    children?: Snippet;
  } = $props();

  let popover = $state<Popover>();

  export function hide() {
    popover?.hide();
  }
</script>

<Popover {id} {label} {anchor} {above} bind:this={popover}>
  {#each options as option (option.value)}
    <button
      class="menu-item"
      class:numeric
      class:selected={option.value === selected}
      aria-pressed={option.value === selected}
      onclick={() => {
        popover?.hide();
        onpick(option.value);
      }}
    >
      {option.label}
    </button>
  {/each}
  {@render children?.()}
</Popover>

<style>
  .numeric {
    text-align: right;
    font-variant-numeric: tabular-nums;
  }
</style>
