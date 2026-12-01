// The settings that reach beyond the game: the page's language, colours and motion.
import { setLanguage } from '../i18n/index.svelte';
import type { Settings } from '../persist';

const root = document.documentElement;
const reducedBySystem = matchMedia('(prefers-reduced-motion: reduce)');
let motion: Settings['motion'] = 'system';

// Styles and scripts ask one question, `data-motion="reduced"`, however the choice was made.
function showMotion() {
  const reduced = motion === 'reduced' || (motion === 'system' && reducedBySystem.matches);
  root.dataset.motion = reduced ? 'reduced' : 'full';
}
reducedBySystem.addEventListener('change', showMotion);

/** Whether to play short fades instead of movement. */
export const reducedMotion = () => root.dataset.motion === 'reduced';

export function applyPageSettings({ language, theme, motion: chosen }: Pick<Settings, 'language' | 'theme' | 'motion'>) {
  setLanguage(language);
  // Without data-theme the stylesheet follows the system's light or dark preference.
  if (theme === 'system') delete root.dataset.theme;
  else root.dataset.theme = theme;
  motion = chosen;
  showMotion();
}
