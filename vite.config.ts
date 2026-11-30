import { defineConfig } from 'vitest/config';
import { svelte } from '@sveltejs/vite-plugin-svelte';
import { viteSingleFile } from 'vite-plugin-singlefile';

// The build must be one self-contained index.html so it can be opened straight from disk (file://),
// where browsers refuse to load separate module scripts.
export default defineConfig({
  plugins: [svelte(), viteSingleFile()],
  build: { target: 'es2022' },
  test: { include: ['src/**/*.test.ts'] },
});
