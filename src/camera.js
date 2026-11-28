// Caméra qui suit le joueur en douceur, bornée à la salle.
function createCamera() { return { x: 0, y: 0 }; }

function updateCamera(cam, p, room, snap) {
  const tx = p.x + p.w / 2 - CONFIG.W / 2 + p.facing * CONFIG.CAM_LOOKAHEAD;
  const ty = p.y + p.h / 2 - CONFIG.H / 2;
  const k = snap ? 1 : 1 - Math.exp(-CONFIG.CAM_SMOOTH * CONFIG.DT);
  cam.x += (tx - cam.x) * k;
  cam.y += (ty - cam.y) * k;
  cam.x = Math.max(0, Math.min(room.width - CONFIG.W, cam.x));
  cam.y = Math.max(0, Math.min(room.height - CONFIG.H, cam.y));
}
