<script lang="ts">
  import Dialog from './Dialog.svelte';
  import Icon from './Icon.svelte';
  import Menu from './Menu.svelte';
  import { canVibrate } from './haptics';
  import { motions, type Settings, themes } from '../persist';
  import { languages, t } from '../i18n/index.svelte';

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
  const change = (patch: Partial<Settings>) => onchange({ ...settings, ...patch });
</script>

<!-- Only the controls change settings. The words of a row name its control for screen readers but
     do nothing when tapped, so a stray tap on a row's text changes nothing. -->
{#snippet choice(key: string, name: string, value: string, options: { value: string; label: string }[], pick: (value: string) => void)}
  {@const current = options.find((o) => o.value === value)?.label}
  <div class="setting">
    <span class="name">{name}</span>
    <button class="btn choice" id="{id}-{key}" popovertarget="{id}-{key}-menu" aria-label="{name}: {current}">
      {current}<Icon name="chevronDown" size={18} />
    </button>
    <Menu
      id="{id}-{key}-menu"
      label={name}
      anchor={() => document.getElementById(`${id}-${key}`) ?? undefined}
      {options}
      selected={value}
      onpick={pick}
    />
  </div>
{/snippet}

{#snippet toggle(key: string, name: string, hint: string | null, checked: boolean, set: (on: boolean) => void)}
  <div class="setting">
    <span class="text">
      <span class="name" id="{id}-{key}">{name}</span>
      {#if hint}<span class="hint" id="{id}-{key}-hint">{hint}</span>{/if}
    </span>
    <input
      class="switch"
      type="checkbox"
      role="switch"
      {checked}
      aria-labelledby="{id}-{key}"
      aria-describedby={hint ? `${id}-${key}-hint` : undefined}
      onchange={(e) => set(e.currentTarget.checked)}
    />
  </div>
{/snippet}

<Dialog {open} title={t('settings')} focusTitle {onclose}>
  {@render choice(
    'language',
    t('language'),
    settings.language,
    [{ value: 'system', label: t('system') }, ...languages.map((l) => ({ value: l.code, label: l.name }))],
    (language) => change({ language }),
  )}
  {@render choice(
    'theme',
    t('theme'),
    settings.theme,
    themes.map((theme) => ({ value: theme, label: t(theme) })),
    (theme) => change({ theme: theme as Settings['theme'] }),
  )}
  {@render choice(
    'motion',
    t('motion'),
    settings.motion,
    motions.map((motion) => ({ value: motion, label: t(motion) })),
    (motion) => change({ motion: motion as Settings['motion'] }),
  )}
  {@render toggle('two-click', t('twoClick'), t('twoClickHint'), settings.twoClick, (twoClick) => change({ twoClick }))}
  {@render toggle('errors', t('highlightErrors'), t('highlightErrorsHint'), settings.highlightErrors, (highlightErrors) => change({ highlightErrors }))}
  {@render toggle('timer', t('showTimer'), null, settings.showTimer, (showTimer) => change({ showTimer }))}
  {@render toggle('sound', t('sound'), null, settings.sound, (sound) => change({ sound }))}
  {#if canVibrate}
    {@render toggle('haptics', t('haptics'), null, settings.haptics, (haptics) => change({ haptics }))}
  {/if}
  {@render toggle('confirm', t('confirmLeave'), null, settings.confirmLeave, (confirmLeave) => change({ confirmLeave }))}
  <button class="btn primary done" onclick={onclose}>{t('done')}</button>
</Dialog>

<style>
  .setting {
    display: flex;
    align-items: center;
    gap: 16px;
    min-height: 64px;
    padding: 12px 0;
    border-bottom: 1px solid var(--line);
  }
  .text {
    flex: 1;
    display: grid;
    gap: 2px;
  }
  .name {
    flex: 1;
    font-weight: 700;
    font-size: 17px;
  }
  .hint {
    color: var(--muted);
    font-size: 14px;
  }

  .choice {
    flex: none;
    padding: 0 8px 0 14px;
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

  :global(:root[data-motion='reduced']) .switch,
  :global(:root[data-motion='reduced']) .switch::before {
    transition: none;
  }
</style>
