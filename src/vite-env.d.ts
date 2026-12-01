/// <reference types="svelte" />
/// <reference types="vite/client" />

interface ImportMetaEnv {
  /** Public address of the hosted game; links are shared with it even from a copy opened from disk. */
  readonly VITE_SITE_URL?: string;
}
