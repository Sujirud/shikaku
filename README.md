# Shikaku

A Shikaku logic-puzzle game that ships as a single self-contained HTML file. Divide the grid into rectangles so that each rectangle holds exactly one number, and that number equals its area.

## Play

Online at **https://sujirud.github.io/shikaku/**, on desktop and mobile.

To play offline on a desktop computer, save that page (it is a single self-contained HTML file) or build it yourself with `npm run build`, then double-click the `index.html`.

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

`VITE_SITE_URL` in `.env` is the public address of the hosted game.

## Deploy

Every push to `main` runs the checks and tests in GitHub Actions and publishes `dist/` to GitHub Pages (repository Settings → Pages → Source: GitHub Actions).
