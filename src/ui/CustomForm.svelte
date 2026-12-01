<script lang="ts">
  import { untrack } from 'svelte';
  import Icon from './Icon.svelte';
  import { tooltip } from './tooltip';
  import { MAX_SIDE } from '../core/identity';
  import { t, type MessageKey } from '../i18n/index.svelte';

  let { size, onplay }: { /** The size the form starts from. */ size: { width: number; height: number }; onplay: (width: number, height: number) => void } = $props();

  // The fields start from the given size and then follow what the player types.
  let width = $state(untrack(() => size.width));
  let height = $state(untrack(() => size.height));
  const valid = (n: number | null) => Number.isInteger(n) && n! >= 1 && n! <= MAX_SIDE;
  const sides: { label: MessageKey; get: () => number; set: (n: number) => void }[] = [
    { label: 'width', get: () => width, set: (n) => (width = n) },
    { label: 'height', get: () => height, set: (n) => (height = n) },
  ];
</script>

<!-- The game checks the sizes itself (Play stays off until both fit), so the browser never shows its own messages. -->
<form
  novalidate
  onsubmit={(e) => {
    e.preventDefault();
    if (valid(width) && valid(height)) onplay(width, height);
  }}
>
  {#each sides as side (side.label)}
    {@const name = t(side.label)}
    <div class="side">
      <span class="name">{name}</span>
      <button type="button" class="btn icon" aria-label={t('decrease', { name })} {@attach tooltip()} disabled={side.get() <= 1} onclick={() => side.set(Math.max(1, side.get() - 1))}>
        <Icon name="minus" />
      </button>
      <input
        class="input"
        type="number"
        inputmode="numeric"
        autocomplete="off"
        min="1"
        max={MAX_SIDE}
        aria-label={name}
        value={side.get()}
        oninput={(e) => side.set(e.currentTarget.valueAsNumber)}
      />
      <button type="button" class="btn icon" aria-label={t('increase', { name })} {@attach tooltip()} disabled={side.get() >= MAX_SIDE} onclick={() => side.set(Math.min(MAX_SIDE, side.get() + 1))}>
        <Icon name="plus" />
      </button>
    </div>
  {/each}
  <button class="btn primary play" disabled={!valid(width) || !valid(height)}>{t('play')}</button>
</form>

<style>
  form {
    display: grid;
    gap: 10px;
    padding: 6px;
  }
  .side {
    display: flex;
    align-items: center;
    gap: 8px;
  }
  .name {
    width: 56px;
    font-weight: 700;
  }
  input {
    width: 56px;
    padding: 0;
    font-size: 17px;
    font-weight: 700;
    text-align: center;
    font-variant-numeric: tabular-nums;
    -moz-appearance: textfield;
    appearance: textfield;
  }
  input::-webkit-inner-spin-button,
  input::-webkit-outer-spin-button {
    -webkit-appearance: none;
    margin: 0;
  }
  .play {
    margin-top: 4px;
  }
</style>
