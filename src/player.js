// Le singe : déplacement, gravité, saut, collisions.
function createPlayer(spawn) {
  return {
    x: spawn.x, y: spawn.y, w: CONFIG.PLAYER_W, h: CONFIG.PLAYER_H,
    vx: 0, vy: 0, facing: 1, onGround: false,
    coyote: 0, buffer: 0
  };
}

function overlaps(a, b) {
  return a.x < b.x + b.w && a.x + a.w > b.x && a.y < b.y + b.h && a.y + a.h > b.y;
}

function updatePlayer(p, input, room) {
  const dt = CONFIG.DT;
  const control = p.onGround ? 1 : CONFIG.AIR_CONTROL;

  // Horizontal
  if (input.x !== 0) {
    p.vx += input.x * CONFIG.ACCEL * control * dt;
    p.vx = Math.max(-CONFIG.SPEED, Math.min(CONFIG.SPEED, p.vx));
    p.facing = input.x > 0 ? 1 : -1;
  } else if (p.onGround) {
    const f = CONFIG.FRICTION * dt;
    p.vx = Math.abs(p.vx) <= f ? 0 : p.vx - Math.sign(p.vx) * f;
  }

  // Saut (avec coyote time et buffer)
  p.coyote = p.onGround ? CONFIG.COYOTE : p.coyote - dt;
  p.buffer = input.jumpPressed ? CONFIG.BUFFER : p.buffer - dt;
  if (p.buffer > 0 && p.coyote > 0) {
    p.vy = -CONFIG.JUMP_V;
    p.buffer = 0; p.coyote = 0; p.onGround = false;
  }
  if (!input.jumpHeld && p.vy < 0) p.vy += CONFIG.GRAVITY * CONFIG.JUMP_CUT * 2 * dt; // saut plus court
  p.vy = Math.min(p.vy + CONFIG.GRAVITY * dt, CONFIG.MAX_FALL);

  // Déplacement + collisions : axe X puis axe Y
  p.x += p.vx * dt;
  for (const s of room.solids) {
    if (overlaps(p, s)) {
      // petite marche au sol : on monte dessus au lieu d'être bloqué
      const marche = p.y + p.h - s.y;
      if (p.onGround && marche > 0 && marche <= CONFIG.STEP_UP) { p.y = s.y - p.h; continue; }
      if (p.vx > 0) p.x = s.x - p.w; else if (p.vx < 0) p.x = s.x + s.w;
      p.vx = 0;
    }
  }
  p.y += p.vy * dt;
  p.onGround = false;
  for (const s of room.solids) {
    if (overlaps(p, s)) {
      if (p.vy > 0) { p.y = s.y - p.h; p.onGround = true; }
      else if (p.vy < 0) p.y = s.y + s.h;
      p.vy = 0;
    }
  }
}

// Mode test : le singe vole dans toute la salle (avec collisions) pour la visiter.
function updatePlayerFly(p, input, room) {
  const dt = CONFIG.DT;
  p.vx = input.x * CONFIG.FLY_SPEED; p.vy = input.y * CONFIG.FLY_SPEED;
  if (input.x !== 0) p.facing = input.x > 0 ? 1 : -1;
  p.onGround = false;
  p.x += p.vx * dt;
  for (const s of room.solids) if (overlaps(p, s)) p.x = p.vx > 0 ? s.x - p.w : s.x + s.w;
  p.y += p.vy * dt;
  for (const s of room.solids) if (overlaps(p, s)) p.y = p.vy > 0 ? s.y - p.h : s.y + s.h;
}

function drawPlayer(ctx, p) {
  // Forme provisoire : un rectangle orange avec un œil.
  ctx.fillStyle = '#d98a2b';
  ctx.fillRect(p.x, p.y, p.w, p.h);
  ctx.strokeStyle = '#6b3d0f'; ctx.lineWidth = 3;
  ctx.strokeRect(p.x, p.y, p.w, p.h);
  ctx.fillStyle = '#fff';
  ctx.fillRect(p.x + (p.facing > 0 ? 20 : 6), p.y + 10, 10, 10);
}
