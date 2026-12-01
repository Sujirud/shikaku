<script lang="ts">
  import { t } from '../i18n/index.svelte';

  let { link }: { link: string } = $props();
</script>

<!-- Shown when copying is refused everywhere: the player copies the link by hand. -->
<label class="field">
  <span>{t('copyThisLink')}</span>
  <input class="input" readonly value={link} onfocus={(e) => e.currentTarget.select()} />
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
    font-size: 14px;
  }
</style>
