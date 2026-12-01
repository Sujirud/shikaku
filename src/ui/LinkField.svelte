<script lang="ts">
  import { t } from '../i18n/index.svelte';

  let { link }: { link: string } = $props();
</script>

<!-- Shown when copying is refused everywhere: the player copies the link by hand. -->
<label class="field">
  <span>{t('copyThisLink')}</span>
  <input readonly value={link} onfocus={(e) => e.currentTarget.select()} />
</label>

<style>
  .field {
    display: grid;
    gap: 6px;
    font-size: 14px;
    color: var(--muted);
  }
  input {
    width: min(320px, 70vw);
    height: 36px;
    padding: 0 8px;
    border: 2px solid var(--line);
    border-radius: 8px;
    background: var(--cell);
    color: var(--text);
    font: inherit;
    font-size: 14px;
  }
</style>
