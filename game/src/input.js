// Keyboard and pointer input. Held keys give a steering direction for the
// watering-can cursor; one-shot presses (confirm, end day, pause, tool keys)
// are queued as bit flags and taken once by the loop, so a press between two
// frames is never lost and never counted twice.
import { FIELD } from './config.js';

export const ACTION_CONFIRM = 1;
export const ACTION_END_DAY = 2;
export const ACTION_PAUSE = 4;
export const ACTION_SELL = 8;
export const ACTION_CYCLE_SEED = 16;
export const ACTION_RESTART = 32;

const CONFIRM = new Set(['Space', 'Enter']);
const END_DAY = new Set(['KeyE']);
const PAUSE = new Set(['KeyP', 'Escape']);
const SELL = new Set(['KeyS']);
const CYCLE_SEED = new Set(['KeyQ', 'Tab']);
const RESTART = new Set(['KeyR']);
const MUTE = new Set(['KeyM']);
const TOOL_KEYS = { Digit1: 'seed', Digit2: 'water', Digit3: 'harvest' };

export function createInput(canvas) {
  let left = false;
  let right = false;
  let up = false;
  let down = false;
  let actions = 0;
  const mouse = { x: FIELD.width / 2, y: FIELD.height / 2, down: false, clicked: false };
  let toolKey = null;
  let mutePressed = false;

  function toLogical(event) {
    const rect = canvas.getBoundingClientRect();
    return {
      x: ((event.clientX - rect.left) / rect.width) * FIELD.width,
      y: ((event.clientY - rect.top) / rect.height) * FIELD.height,
    };
  }

  window.addEventListener('keydown', (event) => {
    if (event.code === 'ArrowLeft' || event.code === 'KeyA') left = true;
    else if (event.code === 'ArrowRight' || event.code === 'KeyD') right = true;
    else if (event.code === 'ArrowUp' || event.code === 'KeyW') up = true;
    else if (event.code === 'ArrowDown') down = true;
    else if (CONFIRM.has(event.code)) {
      if (!event.repeat) actions |= ACTION_CONFIRM;
    } else if (END_DAY.has(event.code)) {
      if (!event.repeat) actions |= ACTION_END_DAY;
    } else if (PAUSE.has(event.code)) {
      if (!event.repeat) actions |= ACTION_PAUSE;
    } else if (SELL.has(event.code)) {
      if (!event.repeat) actions |= ACTION_SELL;
    } else if (CYCLE_SEED.has(event.code)) {
      if (!event.repeat) actions |= ACTION_CYCLE_SEED;
    } else if (RESTART.has(event.code)) {
      if (!event.repeat) actions |= ACTION_RESTART;
    } else if (MUTE.has(event.code)) {
      if (!event.repeat) mutePressed = true;
    } else if (TOOL_KEYS[event.code]) {
      toolKey = TOOL_KEYS[event.code];
    } else return;
    event.preventDefault();
  });
  window.addEventListener('keyup', (event) => {
    if (event.code === 'ArrowLeft' || event.code === 'KeyA') left = false;
    else if (event.code === 'ArrowRight' || event.code === 'KeyD') right = false;
    else if (event.code === 'ArrowUp' || event.code === 'KeyW') up = false;
    else if (event.code === 'ArrowDown') down = false;
  });
  window.addEventListener('blur', () => {
    left = false;
    right = false;
    up = false;
    down = false;
    mouse.down = false;
  });

  canvas.addEventListener('pointermove', (event) => {
    const point = toLogical(event);
    mouse.x = point.x;
    mouse.y = point.y;
  });
  canvas.addEventListener('pointerdown', (event) => {
    const point = toLogical(event);
    mouse.x = point.x;
    mouse.y = point.y;
    mouse.down = true;
    mouse.clicked = true;
  });
  window.addEventListener('pointerup', () => {
    mouse.down = false;
  });

  return {
    mouse,
    /** Arrow-key direction for the watering-can cursor, as {x, y} of -1, 0 or 1. */
    direction() {
      return { x: (right ? 1 : 0) - (left ? 1 : 0), y: (down ? 1 : 0) - (up ? 1 : 0) };
    },
    /** The one-shot presses since the last call, as ACTION_* flags. */
    takeActions() {
      const taken = actions;
      actions = 0;
      return taken;
    },
    /** A tool key (1/2/3) pressed since the last call, or null. */
    takeToolKey() {
      const taken = toolKey;
      toolKey = null;
      return taken;
    },
    takeMute() {
      const taken = mutePressed;
      mutePressed = false;
      return taken;
    },
    /** A mouse click since the last call, as logical coordinates, or null. */
    takeClick() {
      if (!mouse.clicked) return null;
      mouse.clicked = false;
      return { x: mouse.x, y: mouse.y };
    },
  };
}
