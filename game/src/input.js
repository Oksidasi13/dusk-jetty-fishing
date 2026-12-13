// input.js — keyboard and mouse, translated into game intentions.
// Hold (Space or mouse) is the one verb: charge the cast, set the hook,
// reel. Taps and keys handle spots, the shop, and muting.

import { VIEW_W, VIEW_H } from './sky-water.js';

// handlers: { press(), release(), key(name), click(x, y) }
export function attachInput(canvas, handlers) {
  let holding = false;

  function toGameCoords(event) {
    const rect = canvas.getBoundingClientRect();
    return {
      x: (event.clientX - rect.left) / rect.width * VIEW_W,
      y: (event.clientY - rect.top) / rect.height * VIEW_H,
    };
  }

  canvas.addEventListener('contextmenu', (event) => event.preventDefault());
  canvas.addEventListener('mousedown', (event) => {
    const { x, y } = toGameCoords(event);
    handlers.click(x, y);
    if (!holding) { holding = true; handlers.press(); }
  });
  window.addEventListener('mouseup', () => {
    if (holding) { holding = false; handlers.release(); }
  });
  canvas.addEventListener('touchstart', (event) => {
    event.preventDefault();
    const t = event.touches[0];
    const { x, y } = toGameCoords(t);
    handlers.click(x, y);
    if (!holding) { holding = true; handlers.press(); }
  }, { passive: false });
  window.addEventListener('touchend', () => {
    if (holding) { holding = false; handlers.release(); }
  });

  window.addEventListener('keydown', (event) => {
    if (event.repeat) return;
    if (event.code === 'Space') {
      event.preventDefault();
      if (!holding) { holding = true; handlers.press(); }
      return;
    }
    if (event.code === 'Tab') event.preventDefault();
    handlers.key(event.code);
  });
  window.addEventListener('keyup', (event) => {
    if (event.code === 'Space' && holding) {
      holding = false;
      handlers.release();
    }
  });
}

export function pointInRect(x, y, rect) {
  return x >= rect.x && x <= rect.x + rect.w && y >= rect.y && y <= rect.y + rect.h;
}
