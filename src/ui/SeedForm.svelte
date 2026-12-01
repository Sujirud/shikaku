<script lang="ts">
  import { normalizeSeed } from '../core/identity';
  import { t } from '../i18n/index.svelte';

  let { current, onplay }: { /** The seed being played; null for a daily puzzle, which has none to show. */ current: string | null; onplay: (seed: string) => void } = $props();

  let typed = $state('');
  const seed = $derived(normalizeSeed(typed));
</script>

<form
  onsubmit={(e) => {
    e.preventDefault();
    if (seed) onplay(seed);
  }}
>
  {#if current !== null}
    <p class="current">{t('seed')}: <span class="value">{current}</span></p>
  {/if}
  <div class="row">
    <input bind:value={typed} aria-label={t('seed')} placeholder={t('seedHint')} maxlength="64" autocomplete="off" spellcheck="false" />
    <button class="btn primary" disabled={!seed}>{t('play')}</button>
  </div>
</form>

<style>
  form {
    padding: 6px;
  }
  .current {
    margin: 0 0 8px;
    color: var(--muted);
    font-size: 14px;
  }
  /* Selectable, so the seed can be copied. */
  .value {
    color: var(--text);
    font-weight: 700;
    user-select: text;
    -webkit-user-select: text;
  }
  .row {
    display: flex;
    gap: 8px;
  }
  input {
    width: 180px;
    height: 40px;
    padding: 0 10px;
    border: 2px solid var(--line);
    border-radius: var(--radius-button);
    background: var(--cell);
    color: var(--text);
    font: inherit;
    font-size: 16px;
  }
</style>
