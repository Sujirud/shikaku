<script lang="ts">
  import Dialog from './Dialog.svelte';
  import type { Settings } from '../persist';
  import { t } from '../i18n/index.svelte';

  let {
    open,
    settings,
    onchange,
    onclose,
  }: {
    open: boolean;
    settings: Settings;
    /** Every change takes effect at once. */
    onchange: (settings: Settings) => void;
    onclose: () => void;
  } = $props();

  const id = $props.id();
</script>

<Dialog {open} title={t('settings')} {onclose}>
  <!-- The whole row toggles; the switch is named by the setting and described by its hint. -->
  <label class="setting">
    <span class="text">
      <span class="name" id="{id}-two-click">{t('twoClick')}</span>
      <span class="hint" id="{id}-two-click-hint">{t('twoClickHint')}</span>
    </span>
    <input
      class="switch"
      type="checkbox"
      role="switch"
      checked={settings.twoClick}
      aria-labelledby="{id}-two-click"
      aria-describedby="{id}-two-click-hint"
      onchange={(e) => onchange({ ...settings, twoClick: e.currentTarget.checked })}
    />
  </label>
  <button class="btn primary done" onclick={onclose}>{t('done')}</button>
</Dialog>

<style>
  .setting {
    display: flex;
    align-items: center;
    gap: 16px;
    padding: 12px 0;
    border-bottom: 1px solid var(--line);
    cursor: pointer;
  }
  .text {
    flex: 1;
    display: grid;
    gap: 2px;
  }
  .name {
    font-weight: 700;
    font-size: 17px;
  }
  .hint {
    color: var(--muted);
    font-size: 14px;
  }

  /* A track with a round thumb that slides to the end and takes the accent colour when on. */
  .switch {
    flex: none;
    position: relative;
    width: 46px;
    height: 26px;
    margin: 0;
    border-radius: 999px;
    background: var(--btn-lip);
    appearance: none;
    cursor: pointer;
    transition: background 120ms ease;
  }
  .switch::before {
    content: '';
    position: absolute;
    top: 3px;
    left: 3px;
    width: 20px;
    height: 20px;
    border-radius: 50%;
    background: #fff;
    box-shadow: 0 1px 3px rgb(0 0 0 / 0.35);
    transition: transform 120ms ease;
  }
  .switch:checked {
    background: var(--accent);
  }
  .switch:checked::before {
    transform: translateX(20px);
  }

  .done {
    width: 100%;
    margin-top: 20px;
  }

  @media (prefers-reduced-motion: reduce) {
    .switch,
    .switch::before {
      transition: none;
    }
  }
</style>
