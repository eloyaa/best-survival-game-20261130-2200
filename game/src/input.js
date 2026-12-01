// Ember Isle — keyboard and mouse input. Tracks held keys and the pointer in canvas
// coordinates, and hands the game one-shot "pressed" events for action keys.
export function createInput(canvas) {
  const keys = new Set();
  const pressed = new Set();
  const mouse = { x: 0, y: 0, down: false, clicked: false };

  const KEYMAP = {
    ArrowUp: 'up', KeyW: 'up',
    ArrowDown: 'down', KeyS: 'down',
    ArrowLeft: 'left', KeyA: 'left',
    ArrowRight: 'right', KeyD: 'right',
    Space: 'swing',
    KeyE: 'interact',
    KeyB: 'build',
    KeyF: 'eat',
    KeyP: 'pause',
    KeyM: 'mute',
    KeyR: 'restart',
    Enter: 'confirm',
  };

  function onKeyDown(event) {
    const action = KEYMAP[event.code];
    if (!action) return;
    if (event.code === 'Space' || event.code.startsWith('Arrow')) event.preventDefault();
    if (!keys.has(action)) pressed.add(action);
    keys.add(action);
  }

  function onKeyUp(event) {
    const action = KEYMAP[event.code];
    if (action) keys.delete(action);
  }

  function onMouseMove(event) {
    const rect = canvas.getBoundingClientRect();
    mouse.x = ((event.clientX - rect.left) / rect.width) * canvas.width;
    mouse.y = ((event.clientY - rect.top) / rect.height) * canvas.height;
  }

  function onMouseDown(event) {
    onMouseMove(event);
    mouse.down = true;
    mouse.clicked = true;
  }

  function onMouseUp() {
    mouse.down = false;
  }

  window.addEventListener('keydown', onKeyDown);
  window.addEventListener('keyup', onKeyUp);
  canvas.addEventListener('mousemove', onMouseMove);
  canvas.addEventListener('mousedown', onMouseDown);
  window.addEventListener('mouseup', onMouseUp);

  return {
    /** True while the movement action is held. */
    held(action) {
      return keys.has(action);
    },
    /** True once for the frame the action key went down. */
    wasPressed(action) {
      return pressed.has(action);
    },
    /** True once for the frame the mouse was clicked. */
    mouseClicked() {
      return mouse.clicked;
    },
    mouseX() {
      return mouse.x;
    },
    mouseY() {
      return mouse.y;
    },
    /** Movement vector from the held keys, normalised. */
    moveVector() {
      let x = 0;
      let y = 0;
      if (keys.has('left')) x -= 1;
      if (keys.has('right')) x += 1;
      if (keys.has('up')) y -= 1;
      if (keys.has('down')) y += 1;
      if (x !== 0 && y !== 0) {
        x *= Math.SQRT1_2;
        y *= Math.SQRT1_2;
      }
      return { x, y };
    },
    /** Clear the one-shot presses after the frame consumed them. */
    endFrame() {
      pressed.clear();
      mouse.clicked = false;
    },
  };
}
