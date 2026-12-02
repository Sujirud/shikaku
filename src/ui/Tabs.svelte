<script lang="ts" generics="T extends string">
  import type { Snippet } from 'svelte';

  let {
    label,
    tabs,
    selected = $bindable(),
    panel,
  }: {
    label: string;
    tabs: readonly { value: T; label: string }[];
    selected: T;
    /** The content of each tab's panel. */
    panel: Snippet<[T]>;
  } = $props();

  const id = $props.id();
  let buttons = $state<HTMLButtonElement[]>([]);

  // The arrow keys, Home and End move between tabs, and the one chosen is the one Tab reaches.
  function onkeydown(e: KeyboardEvent) {
    const at = tabs.findIndex((tab) => tab.value === selected);
    const next = { ArrowLeft: at - 1, ArrowRight: at + 1, Home: 0, End: tabs.length - 1 }[e.key];
    if (next === undefined) return;
    e.preventDefault();
    const index = (next + tabs.length) % tabs.length;
    selected = tabs[index].value;
    buttons[index]?.focus();
  }
</script>

<div class="segmented" role="tablist" aria-label={label}>
  {#each tabs as tab, i (tab.value)}
    <button
      id="{id}-{tab.value}-tab"
      class="segment"
      class:selected={tab.value === selected}
      role="tab"
      aria-selected={tab.value === selected}
      aria-controls="{id}-{tab.value}"
      tabindex={tab.value === selected ? 0 : -1}
      onclick={() => (selected = tab.value)}
      {onkeydown}
      bind:this={buttons[i]}
    >
      {tab.label}
    </button>
  {/each}
</div>

<!-- Every panel takes the same place, so the dialog keeps its height whichever is shown: a dialog
     that changed height would move the tabs from under the pointer. -->
<div class="panels">
  {#each tabs as tab (tab.value)}
    <div id="{id}-{tab.value}" class="panel" class:shown={tab.value === selected} role="tabpanel" aria-labelledby="{id}-{tab.value}-tab">
      {@render panel(tab.value)}
    </div>
  {/each}
</div>

<style>
  .segmented {
    display: flex;
  }
  .segment {
    flex: 1;
  }

  .panels {
    display: grid;
    margin-top: 12px;
  }
  .panel {
    grid-area: 1 / 1;
    visibility: hidden;
  }
  .panel.shown {
    visibility: visible;
  }
</style>
