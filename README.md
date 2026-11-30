# Shikaku

A Shikaku logic-puzzle game that ships as a single self-contained HTML file. Divide the grid into rectangles so that each rectangle holds exactly one number, and that number equals its area.

## Play offline

`npm run build` produces `dist/index.html`. It has no other files and makes no network requests, so you can copy it anywhere and double-click it to play in a desktop browser.

## Develop

Requires Node.js 22 or newer.

```bash
npm install
npm run dev        # local dev server with hot reload
npm run check      # type-check TypeScript and Svelte
npm test           # unit tests (Vitest)
npm run build      # build dist/index.html and verify it is self-contained
npm run test:e2e   # open dist/index.html over file:// in Chromium, Firefox and WebKit
```

Before the first `npm run test:e2e`, install the browsers with `npx playwright install chromium firefox webkit`.
