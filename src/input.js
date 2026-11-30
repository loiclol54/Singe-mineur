// Entrées : clavier + manette (DualSense via l'API Gamepad).
const Input = (() => {
  const keys = new Set();
  let testTap = false; // appui sur T, retenu même s'il est très bref
  window.addEventListener('keydown', e => {
    if (e.code === 'KeyT' && !e.repeat) testTap = true;
    if (['Space', 'ArrowLeft', 'ArrowRight', 'ArrowUp', 'ArrowDown'].includes(e.code)) e.preventDefault();
    keys.add(e.code);
  });
  window.addEventListener('keyup', e => keys.delete(e.code));
  window.addEventListener('blur', () => keys.clear());

  const state = { x: 0, y: 0, jumpHeld: false, jumpPressed: false, testPressed: false, gamepad: false };
  const tactile = { x: 0, y: 0, jump: false };   // commandes tactiles, remplies par src/tactile.js
  let jumpWas = false, testWas = false;

  function update() {
    let x = 0, y = 0, jump = false, test = false;
    if (keys.has('ArrowLeft') || keys.has('KeyA') || keys.has('KeyQ')) x -= 1;
    if (keys.has('ArrowRight') || keys.has('KeyD')) x += 1;
    if (keys.has('ArrowUp') || keys.has('KeyW') || keys.has('KeyZ')) y -= 1; // vol (mode test)
    if (keys.has('ArrowDown') || keys.has('KeyS')) y += 1;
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
      let ay = pad.axes[1] || 0;
      if (Math.abs(ay) < CONFIG.DEADZONE) ay = 0;
      if (pad.buttons[12] && pad.buttons[12].pressed) ay = -1; // croix haut
      if (pad.buttons[13] && pad.buttons[13].pressed) ay = 1;  // croix bas
      if (ay !== 0 && y === 0) y = ay;
      if (pad.buttons[9] && pad.buttons[9].pressed) test = true; // bouton Options
      if (pad.buttons[0] && pad.buttons[0].pressed) jump = true; // ✕
    }
    if (tactile.x !== 0 && x === 0) x = tactile.x;   // tactile : ajouté au clavier et à la manette
    if (tactile.y !== 0 && y === 0) y = tactile.y;
    if (tactile.jump) jump = true;
    state.x = x;
    state.y = y;
    state.testPressed = testTap || (test && !testWas);
    testWas = test; testTap = false;
    state.jumpHeld = jump;
    state.jumpPressed = jump && !jumpWas;
    jumpWas = jump;
  }
  // basculerTest : comme la touche T (retenu même si l'appui est très bref) ; utilisé par le bouton « Vol » tactile
  return { state, update, tactile, basculerTest: () => { testTap = true; } };
})();
