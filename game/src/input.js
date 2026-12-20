// Keyboard + mouse steering. Arrows/WASD fly, Shift/Ctrl work the
// throttle, Space drops the mail pod, dragging the mouse also steers.

export function createInput() {
  const keys = new Set();
  const input = { pitch: 0, roll: 0, throttleDelta: 0, dropPressed: false, confirmPressed: false, anyPressed: false };
  let drag = null;

  addEventListener('keydown', (e) => {
    if (['ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight', 'Space'].includes(e.code)) e.preventDefault();
    if (!keys.has(e.code)) {
      if (e.code === 'Space') input.dropPressed = true;
      if (e.code === 'Enter' || e.code === 'Space') input.confirmPressed = true;
      input.anyPressed = true;
    }
    keys.add(e.code);
  });
  addEventListener('keyup', (e) => keys.delete(e.code));

  addEventListener('pointerdown', (e) => { drag = { x: e.clientX, y: e.clientY }; input.anyPressed = true; });
  addEventListener('pointermove', (e) => { if (drag) { drag.dx = e.clientX - drag.x; drag.dy = e.clientY - drag.y; } });
  addEventListener('pointerup', () => { drag = null; });

  input.poll = () => {
    let roll = 0, pitch = 0, thr = 0;
    if (keys.has('ArrowLeft') || keys.has('KeyA')) roll -= 1;
    if (keys.has('ArrowRight') || keys.has('KeyD')) roll += 1;
    if (keys.has('ArrowUp') || keys.has('KeyW')) pitch += 1;
    if (keys.has('ArrowDown') || keys.has('KeyS')) pitch -= 1;
    if (keys.has('ShiftLeft') || keys.has('ShiftRight')) thr += 1;
    if (keys.has('ControlLeft') || keys.has('ControlRight')) thr -= 1;
    if (drag && drag.dx !== undefined) {
      roll += Math.max(-1, Math.min(1, drag.dx / 130));
      pitch += Math.max(-1, Math.min(1, -drag.dy / 130));
    }
    input.roll = Math.max(-1, Math.min(1, roll));
    input.pitch = Math.max(-1, Math.min(1, pitch));
    input.throttleDelta = thr;
    return input;
  };

  input.consume = () => {
    const out = { drop: input.dropPressed, confirm: input.confirmPressed, any: input.anyPressed,
      digit: [1, 2, 3].find((n) => keys.has('Digit' + n)) || 0 };
    input.dropPressed = false; input.confirmPressed = false; input.anyPressed = false;
    return out;
  };
  return input;
}
