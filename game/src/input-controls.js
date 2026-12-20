// Keyboard and mouse, merged into one gentle input vector each frame.
// Dragging the mouse banks and pitches; the wheel works the throttle.
export function makeInput(canvas, hooks) {
  const keys = new Set();
  const mouse = { down: false, x: 0, y: 0, roll: 0, pitch: 0, wheel: 0 };

  addEventListener('keydown', (e) => {
    if (['ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight', 'Space'].includes(e.code)) e.preventDefault();
    if (e.repeat) return;
    keys.add(e.code);
    if (e.code === 'Space') hooks.drop();
    if (e.code === 'KeyC') hooks.camera();
    if (e.code === 'KeyR') hooks.restart();
    if (e.code === 'KeyP') hooks.pause();
    if (e.code === 'KeyM') hooks.mute();
    if (e.code === 'Enter') hooks.start();
  });
  addEventListener('keyup', (e) => keys.delete(e.code));
  addEventListener('blur', () => keys.clear());

  canvas.addEventListener('pointerdown', (e) => {
    mouse.down = true; mouse.x = e.clientX; mouse.y = e.clientY;
    canvas.setPointerCapture(e.pointerId);
    hooks.start();
  });
  canvas.addEventListener('pointermove', (e) => {
    if (!mouse.down) return;
    mouse.roll = Math.max(-1, Math.min(1, (e.clientX - mouse.x) / 150));
    mouse.pitch = Math.max(-1, Math.min(1, (mouse.y - e.clientY) / 130));
  });
  const release = () => { mouse.down = false; mouse.roll = 0; mouse.pitch = 0; };
  canvas.addEventListener('pointerup', release);
  canvas.addEventListener('pointercancel', release);
  canvas.addEventListener('wheel', (e) => {
    e.preventDefault();
    mouse.wheel += e.deltaY < 0 ? 0.5 : -0.5;
  }, { passive: false });

  const held = (...codes) => codes.some((c) => keys.has(c)) ? 1 : 0;
  return {
    read() {
      const out = {
        roll: held('KeyD', 'ArrowRight') - held('KeyA', 'ArrowLeft') + mouse.roll,
        pitch: held('KeyW', 'ArrowUp') - held('KeyS', 'ArrowDown') + mouse.pitch,
        throttle: held('ShiftLeft', 'ShiftRight', 'Equal') -
          held('ControlLeft', 'ControlRight', 'Minus') + mouse.wheel,
      };
      mouse.wheel = 0;
      return out;
    },
    // Test hooks drive the same vector the keys do.
    press(code) { keys.add(code); },
    release(code) { keys.delete(code); },
    clear() { keys.clear(); release(); },
  };
}
