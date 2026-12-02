# Shikaku

A Shikaku logic-puzzle game that ships as a single self-contained HTML file. Divide the grid into rectangles so that each rectangle holds exactly one number, and that number equals its area.

## Play

Online at **https://sujirud.github.io/shikaku/**, on desktop and mobile.

- Choose Easy (5×5), Medium (8×8), Hard (12×12), Expert (16×16) or a custom size up to 36×36.
- Drag across the cells to draw a rectangle. A tap on an empty cell draws a 1×1 piece; a tap or a right-click on a piece removes it. Drawing over pieces replaces them.
- Every puzzle has exactly one solution. Undo, Redo, Clear and Replay are in the bottom bar.
- Each puzzle opens with the whole board in view (100%). Zoom with Ctrl/⌘ + scroll, a trackpad pinch or the zoom menu in the bottom bar; move the board by scrolling, or by dragging the empty space around it, with the middle mouse button, or with Space held. While you draw near the edge of the screen, the board moves to bring in the part that is out of view.
- With the keyboard, Tab to the board and move the cursor with the arrow keys. Space or Enter starts a rectangle at the cursor, the arrows stretch it and Space or Enter places it; ending on the cell where it started works like a tap. Delete removes the piece under the cursor and Esc cancels. Ctrl/⌘+Z undoes, Ctrl/⌘+Shift+Z or Ctrl+Y redoes, + and - zoom, and 0 shows the whole board.
- Two-click select, in Settings, draws by tapping two corners instead of dragging: tap one cell, then another, and the rectangle between them is placed (tap the same cell twice for a 1×1 piece, or to remove a piece). Dragging on the board then moves it; Esc or a tap outside the board drops the first corner. With a mouse, the rectangle follows the pointer until the second click.
- On a touch screen, draw with one finger; the size of the rectangle shows above your finger. Pinch with two fingers to zoom and move the board together, or drag the empty space around the board with one finger. A second finger while drawing cancels the drawing.
- Placing, removing, undoing and solving each have a short, quiet synthesised sound, and placed pieces pop into place. On a solved puzzle the pieces brighten and pop in a wave from the top-left corner to the bottom-right, also when a solved game comes back after a reload. Highlight errors (on unless you turn it off in Settings) fades pieces that break a rule behind a dashed outline (a wrong size shows as area/clue, such as 1/6), and a wrong placement sounds low and shakes; with it off, every placement looks, sounds and feels the same, so the game gives no hints.
- Daily (the calendar) has four puzzles a day, one per difficulty, the same for everyone whose device shows the same date, from 1 December 2026 on. Its calendar marks each day with four dots, filled for each difficulty you have solved; choose a day, then a difficulty card to play it. While you play a daily puzzle the Daily button is highlighted, the date shows beside the timer on wider screens, and the difficulty choice switches between that day's puzzles; Custom and New Puzzle leave the daily puzzles. A link to a day still to come opens today's puzzle of the same difficulty.
- Stats (the bar chart) counts the puzzles you have solved, with the best and average time, for each difficulty and each custom size you have solved, and for daily puzzles on their own tab, with each difficulty's current and longest streak: days in a row whose daily puzzle you solved on its own date. Only the first solve of a puzzle counts: solving it again, after Replay or from a link, says "Already solved — not recorded". A time faster than your best for that kind of puzzle is marked "New best", with confetti unless motion is reduced. Reset stats, after a question, deletes every recorded solve and nothing else.
- How to play (the ?) shows the rule with a small example and the controls for mouse, touch and keyboard. It opens by itself the first time the game is opened in a browser.
- Settings (the gear) chooses the language, a light or dark theme, reduced motion (short fades instead of movement), Highlight errors, whether the timer shows while you play, sound, vibration on phones that have it, and whether to ask before leaving a puzzle in progress; System follows the browser and the device. Every choice applies at once and is remembered.
- Every window that opens over the game (How to play, Settings, Stats, Daily, the result and the questions) closes with the × in its top-right corner, with Esc, or with a click or tap outside it; closing a question that way answers Cancel.
- Changing puzzle (New Puzzle, a seed, Replay, another difficulty, Custom or a daily puzzle) while one is in progress asks before throwing the pieces away. "Don't ask again" turns that off; Settings turns it back on.
- The address bar always names the puzzle being played, and Share copies a link that opens the same puzzle for anyone. The ^ next to New Puzzle shows the puzzle's seed and plays any seed you type.

It runs in current Chrome, Edge, Firefox and Safari on a desktop computer, and in Safari (iOS 17 and later) and Chrome on phones.

To play offline on a desktop computer, save the page from the website with Save Page As (Ctrl+S, or ⌘S on a Mac) and choose the format that saves the HTML alone: “Webpage, HTML Only” in Chrome and Edge, “Web Page, HTML only” in Firefox, “Page Source” in Safari. The game is one self-contained HTML file, so that saved file is the whole game; double-click it to play. `npm run build` makes the same file as `dist/index.html`. Mobile browsers handle saved pages poorly, so on a phone play on the website.

The game keeps its data (your settings, the game in progress, the puzzles you have solved with their times, the last difficulty and custom size, and whether How to play has been seen) in the browser only, and sends nothing anywhere: no cookies, no analytics, and no requests beyond loading the page itself. A reload or a later visit carries on with the game where it was left, time included; a link to another puzzle asks first if leaving would lose progress. The website and a copy opened from disk each keep their own, so they do not see each other's data.

## Develop

Requires Node.js 22.12 or later on an even-numbered release line (22, 24, 26…); CI uses Node 24.

```bash
npm install
npm run dev        # local dev server with hot reload
npm run check      # type-check TypeScript and Svelte
npm test           # unit tests (Vitest)
npm run test:generator  # unit tests with the full generator seed set, plus generation times
npm run build      # build dist/index.html and verify it is self-contained
npm run test:e2e   # open dist/index.html over file:// in Chromium, Firefox and WebKit
```

Before the first `npm run test:e2e`, install the browsers with `npx playwright install chromium firefox webkit`.

`VITE_SITE_URL` in `.env` is the public address of the hosted game.

## Deploy

Every push to `main` runs the checks and tests in GitHub Actions and publishes `dist/` to GitHub Pages (repository Settings → Pages → Source: GitHub Actions).
