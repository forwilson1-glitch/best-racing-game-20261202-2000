// Input: keyboard plus mouse. Arrows/WASD drive, Space drifts, P pauses,
// Enter/Space confirms on menus. Clicking (or tapping) the left half of the
// screen steers left, the right half steers right, and holding the pointer
// down is the throttle — so the game is fully playable with a mouse alone.

export const ACTION_CONFIRM = 1;
export const ACTION_PAUSE = 2;

const KEYMAP = {
  ArrowUp: 'throttle', KeyW: 'throttle',
  ArrowDown: 'brake', KeyS: 'brake',
  ArrowLeft: 'left', KeyA: 'left',
  ArrowRight: 'right', KeyD: 'right',
  Space: 'drift',
};

export function createInput(canvas) {
  const keys = new Set();
  const actions = { value: 0 };
  let pointer = null;

  function onKeyDown(event) {
    if (KEYMAP[event.code]) {
      keys.add(event.code);
      event.preventDefault();
    }
    if (event.code === 'Enter' || event.code === 'Space') actions.value |= ACTION_CONFIRM;
    if (event.code === 'KeyP' || event.code === 'Escape') actions.value |= ACTION_PAUSE;
  }
  function onKeyUp(event) {
    keys.delete(event.code);
  }
  function onPointerDown(event) {
    const rect = canvas.getBoundingClientRect();
    pointer = { x: (event.clientX - rect.left) / rect.width, y: (event.clientY - rect.top) / rect.height, down: true };
    actions.value |= ACTION_CONFIRM;
  }
  function onPointerMove(event) {
    if (!pointer) return;
    const rect = canvas.getBoundingClientRect();
    pointer.x = (event.clientX - rect.left) / rect.width;
    pointer.y = (event.clientY - rect.top) / rect.height;
  }
  function onPointerUp() {
    pointer = null;
  }

  window.addEventListener('keydown', onKeyDown);
  window.addEventListener('keyup', onKeyUp);
  canvas.addEventListener('pointerdown', onPointerDown);
  window.addEventListener('pointermove', onPointerMove);
  window.addEventListener('pointerup', onPointerUp);

  function held(...codes) {
    return codes.some((code) => keys.has(code));
  }

  return {
    /** Driving input for this frame. */
    drive() {
      let steer = 0;
      if (held('ArrowLeft', 'KeyA')) steer -= 1;
      if (held('ArrowRight', 'KeyD')) steer += 1;
      let throttle = held('ArrowUp', 'KeyW');
      if (pointer) {
        throttle = true;
        // Steer by pointer position with a dead zone in the middle so a
        // finger resting near the centre holds the car straight.
        steer = pointer.x < 0.4 ? -1 : pointer.x > 0.6 ? 1 : (pointer.x - 0.5) * 5;
      }
      return {
        throttle,
        brake: held('ArrowDown', 'KeyS'),
        steer,
        drift: held('Space'),
      };
    },
    /** One-shot actions since the last call (confirm / pause). */
    takeActions() {
      const taken = actions.value;
      actions.value = 0;
      return taken;
    },
  };
}
