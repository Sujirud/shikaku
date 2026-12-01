<script lang="ts" generics="T extends string | number">
  import type { Snippet } from 'svelte';
  import type { HTMLButtonAttributes } from 'svelte/elements';
  import Icon from './Icon.svelte';
  import Menu from './Menu.svelte';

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
    selected: T | null;
    onpick: (value: T) => void;
    numeric?: boolean;
    /** Items after the choices, such as one that opens something else. */
    children?: Snippet;
  } & Omit<HTMLButtonAttributes, 'id' | 'children'> = $props();

  let element = $state<HTMLButtonElement>();
  let menu = $state<Menu<T>>();

  export function hide() {
    menu?.hide();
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
<Menu {id} {label} anchor={() => element} {above} {options} {selected} {onpick} {numeric} bind:this={menu}>
  {@render children?.()}
</Menu>
