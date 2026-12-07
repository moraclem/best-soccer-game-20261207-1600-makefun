// Keyboard + mouse input, read once per frame by the game loop.
// One clear job: turn raw events into a small, testable input state.

export function createInput(canvas) {
  const keys = new Set();
  const state = {
    moveX: 0, moveY: 0,
    sprint: false,
    passPressed: false,   // edge-triggered: true for one frame
    shootPressed: false,  // edge-triggered: true for one frame
    shootAt: null,        // {x, y} in canvas coords when the mouse shoots
    restartPressed: false,
    anyKey: false,
  };

  const KEYMAP = {
    ArrowUp: 'up', KeyW: 'up',
    ArrowDown: 'down', KeyS: 'down',
    ArrowLeft: 'left', KeyA: 'left',
    ArrowRight: 'right', KeyD: 'right',
    ShiftLeft: 'sprint', ShiftRight: 'sprint',
  };

  function recompute() {
    state.moveX = (keys.has('right') ? 1 : 0) - (keys.has('left') ? 1 : 0);
    state.moveY = (keys.has('down') ? 1 : 0) - (keys.has('up') ? 1 : 0);
    state.sprint = keys.has('sprint');
  }

  window.addEventListener('keydown', (e) => {
    if (['ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight', 'Space'].includes(e.code)) {
      e.preventDefault();
    }
    state.anyKey = true;
    if (e.repeat) return;
    if (e.code === 'Space') state.passPressed = true;
    if (e.code === 'KeyK') state.shootPressed = true;
    if (e.code === 'KeyR') state.restartPressed = true;
    const mapped = KEYMAP[e.code];
    if (mapped) { keys.add(mapped); recompute(); }
  });
  window.addEventListener('keyup', (e) => {
    const mapped = KEYMAP[e.code];
    if (mapped) { keys.delete(mapped); recompute(); }
  });

  function canvasPoint(e) {
    const r = canvas.getBoundingClientRect();
    return {
      x: (e.clientX - r.left) * (canvas.width / r.width),
      y: (e.clientY - r.top) * (canvas.height / r.height),
    };
  }

  canvas.addEventListener('mousedown', (e) => {
    state.anyKey = true;
    state.shootAt = canvasPoint(e);
    state.shootPressed = true;
  });
  // Clicking the canvas also counts as "start the match" on the title screen.
  canvas.addEventListener('click', () => { state.anyKey = true; });

  // The game loop calls this after reading the edges, so a press lasts one frame.
  state.consumeEdges = () => {
    state.passPressed = false;
    state.shootPressed = false;
    state.shootAt = null;
    state.restartPressed = false;
  };

  return state;
}
