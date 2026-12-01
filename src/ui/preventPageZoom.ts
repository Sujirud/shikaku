// The board has its own zoom, so the page itself must never zoom. iOS Safari ignores
// user-scalable=no and touch-action for its own pinch and double-tap gestures.

const DOUBLE_TAP_MS = 350;
// Enabled controls already suppress double-tap zoom, and cancelling their touchend would
// swallow the click of a fast second tap (Undo twice, for example).
const CONTROLS = 'button:not(:disabled), a[href], input, select, textarea, label';

export function preventPageZoom() {
  // While the page is already zoomed (from an earlier gesture or accessibility zoom), let
  // pinch through so the player can always zoom back out.
  document.addEventListener('gesturestart', (e) => {
    if ((window.visualViewport?.scale ?? 1) <= 1) e.preventDefault();
  });

  // A second tap shortly after the first zooms in on anything that is not a control.
  // Cancelling that touchend stops the zoom; the board reads pointer events, which still arrive.
  let lastTouchEnd = -Infinity;
  document.addEventListener(
    'touchend',
    (e) => {
      const onControl = e.target instanceof Element && e.target.closest(CONTROLS);
      // Chrome makes some touchends uncancelable and reports an attempt to cancel one.
      if (e.cancelable && !onControl && e.timeStamp - lastTouchEnd < DOUBLE_TAP_MS) e.preventDefault();
      lastTouchEnd = e.timeStamp;
    },
    { passive: false },
  );
}
