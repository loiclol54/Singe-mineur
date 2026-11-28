// Entrées : clavier + manette (DualSense via l'API Gamepad).
const Input = (() => {
  const keys = new Set();
  window.addEventListener('keydown', e => {
    if (['Space', 'ArrowLeft', 'ArrowRight', 'ArrowUp', 'ArrowDown'].includes(e.code)) e.preventDefault();
    keys.add(e.code);
  });
  window.addEventListener('keyup', e => keys.delete(e.code));
  window.addEventListener('blur', () => keys.clear());

  const state = { x: 0, jumpHeld: false, jumpPressed: false, gamepad: false };
  let jumpWas = false;

  function update() {
    let x = 0, jump = false;
    if (keys.has('ArrowLeft') || keys.has('KeyA') || keys.has('KeyQ')) x -= 1;
    if (keys.has('ArrowRight') || keys.has('KeyD')) x += 1;
    if (keys.has('Space') || keys.has('ArrowUp') || keys.has('KeyW') || keys.has('KeyZ')) jump = true;

    const pads = navigator.getGamepads ? navigator.getGamepads() : [];
    const pad = Array.from(pads).find(p => p && p.connected);
    state.gamepad = !!pad;
    if (pad) {
      let ax = pad.axes[0] || 0;
      if (Math.abs(ax) < CONFIG.DEADZONE) ax = 0;
      if (pad.buttons[14] && pad.buttons[14].pressed) ax = -1; // croix gauche
      if (pad.buttons[15] && pad.buttons[15].pressed) ax = 1;  // croix droite
      if (ax !== 0 && x === 0) x = ax;
      if (pad.buttons[0] && pad.buttons[0].pressed) jump = true; // ✕
    }
    state.x = x;
    state.jumpHeld = jump;
    state.jumpPressed = jump && !jumpWas;
    jumpWas = jump;
  }
  return { state, update };
})();
