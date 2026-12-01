<script lang="ts" generics="T extends string | number">
  import type { Snippet } from 'svelte';
  import type { HTMLButtonAttributes } from 'svelte/elements';
  import Icon from './Icon.svelte';
  import Popover from './Popover.svelte';

  let {
    id,
    label,
    text,
    above = false,
    options,
    selected,
    onpick,
    numeric = false,
    children,
    ...button
  }: {
    id: string;
    /** Names the menu, and with the value shown names the button: "Zoom: 100%". */
    label: string;
    /** What the button shows: usually the current choice. */
    text: string;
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
  } & Omit<HTMLButtonAttributes, 'id' | 'children'> = $props();

  let element = $state<HTMLButtonElement>();
  let popover = $state<Popover>();

  export function hide() {
    popover?.hide();
  }

  /** The button, for anything else that opens next to it. */
  export function anchor() {
    return element;
  }
</script>

<!-- Extra attributes (class, disabled, attachments) go to the button, so each bar styles its own. -->
<button {...button} class={['btn', button.class]} aria-label="{label}: {text}" popovertarget={id} bind:this={element}>
  {text}<Icon name="chevronDown" size={18} />
</button>
<Popover {id} {label} anchor={() => element} {above} bind:this={popover}>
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
