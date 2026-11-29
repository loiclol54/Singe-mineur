// Le singe : déplacement, gravité, saut, collisions.
function createPlayer(spawn) {
  return {
    x: spawn.x, y: spawn.y, w: CONFIG.PLAYER_W, h: CONFIG.PLAYER_H,
    vx: 0, vy: 0, facing: 1, onGround: false,
    coyote: 0, buffer: 0,
    animation: { time: 0, phase: 0, stride: 0, air: 0, lift: 0 }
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
  updatePlayerAnimation(p, false);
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
  updatePlayerAnimation(p, true);
}

// L’animation suit la physique au même pas de temps que les déplacements.
function updatePlayerAnimation(p, flying) {
  const a = p.animation;
  const speed = Math.min(1, Math.abs(p.vx) / CONFIG.SPEED);
  const walking = p.onGround && !flying;
  const blend = Math.min(1, 13 * CONFIG.DT);
  a.time += CONFIG.DT;
  a.stride += ((walking ? Math.min(1, speed * 1.45) : 0) - a.stride) * blend;
  a.air += ((walking ? 0 : 1) - a.air) * blend;
  const lift = Math.max(0, Math.min(1, -p.vy / CONFIG.JUMP_V));
  a.lift += (lift - a.lift) * blend;
  a.phase = (a.phase + a.stride * (1.2 + 2.4 * speed) * CONFIG.DT) % 1;
}

const drawPlayer = (() => {
  const ink = '#282020';
  const tau = 2 * Math.PI;
  const pt = (x, y) => ({ x, y });
  const mix = (a, b, amount) => a + (b - a) * amount;
  const polar = (point, angle, length) => pt(point.x + Math.sin(angle) * length, point.y + Math.cos(angle) * length);

  // Un motif fixe donne du grain au dessin sans scintiller entre les images.
  function createGrain(ctx) {
    const tile = document.createElement('canvas');
    tile.width = tile.height = 64;
    const brush = tile.getContext('2d');
    let seed = 23;
    function random() {
      seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0;
      return seed / 4294967296;
    }
    for (let i = 0; i < 980; i++) {
      const x = random() * 64;
      const y = random() * 64;
      brush.fillStyle = random() > 0.48 ? 'rgba(238,213,188,0.09)' : 'rgba(22,16,18,0.17)';
      brush.beginPath();
      brush.moveTo(x, y);
      brush.lineTo(x + 1 + random() * 3, y - random() * 2);
      brush.lineTo(x + random() * 3, y + 1 + random() * 2);
      brush.closePath();
      brush.fill();
    }
    return ctx.createPattern(tile, 'repeat');
  }
  const grains = new WeakMap();

  function shape(ctx, path, color, outline = ink, width = 1.55) {
    const p = new Path2D(path);
    if (color) {
      ctx.fillStyle = color;
      ctx.fill(p);
      ctx.fillStyle = grains.get(ctx);
      ctx.fill(p);
    }
    if (outline) {
      ctx.strokeStyle = outline;
      ctx.lineWidth = width;
      ctx.stroke(p);
    }
  }

  function oval(ctx, x, y, rx, ry, color, outline = ink, width = 1.55) {
    ctx.beginPath();
    ctx.ellipse(x, y, rx, ry, 0, 0, tau);
    ctx.fillStyle = color;
    ctx.fill();
    if (outline) {
      ctx.lineWidth = width;
      ctx.strokeStyle = outline;
      ctx.stroke();
    }
  }

  // Cinématique inverse : le pied commande le genou, même quand le bassin monte.
  function kneeFor(hip, foot, thigh, shin) {
    const dx = foot.x - hip.x;
    const dy = foot.y - hip.y;
    const distance = Math.max(1, Math.min(thigh + shin - 0.01, Math.hypot(dx, dy)));
    const angle = Math.atan2(dx, dy);
    const bend = Math.acos(Math.max(-1, Math.min(1,
      (thigh ** 2 + distance ** 2 - shin ** 2) / (2 * thigh * distance))));
    return polar(hip, angle + bend, thigh);
  }


  function playerPose({ time, phase, stride, air, lift }) {
    const cycle = phase * tau;
    const breath = Math.sin(time * 3);
    const hip = pt(2 * stride, -57 + stride * (3 + 2.2 * Math.cos(cycle * 2)) + 0.45 * breath);
    const chest = pt(hip.x + mix(-2, 5, stride) + air * 2, hip.y - 39);
    const head = pt(chest.x + 1, chest.y - 13 + 0.4 * breath);
    const limbs = [0, 1].map(side => {
      const far = side === 0;
      const step = (phase + side / 2) % 1;
      const swing = (step - 0.58) / 0.42;
      const footX = step < 0.58 ? mix(23, -23, step / 0.58) :
        mix(-23, 23, swing * swing * (3 - 2 * swing));
      const footY = step < 0.58 ? 0 : -14 * Math.sin(Math.PI * swing) ** 2;
      const foot = pt((far ? 9 : -13) + stride * footX + air * (far ? 7 : -5),
        -7 + stride * footY - air * (far ? 5 + lift * 8 : 2 + lift * 15));
      const thigh = pt(hip.x + (far ? 6 : -6), hip.y);
      const shoulder = pt(chest.x + (far ? 11 : -12), chest.y + 4);
      const arm = (far ? 0.18 : -0.27) + stride * Math.sin(cycle + side * Math.PI) * 0.69
        + air * (far ? 0.42 + lift * 0.67 : -0.32 - lift * 0.4);
      const elbow = polar(shoulder, arm, 20);
      const hand = polar(elbow, arm + 0.23 + air * lift * 0.5, 20);
      return { thigh, knee: kneeFor(thigh, foot, 29, 28), foot, shoulder, elbow, hand };
    });
    const tail = [pt(hip.x - 12, hip.y + 1)];
    [-0.78, -1.38, -1.99, -2.73, -3.48, -4.19].forEach((angle, i) => {
      tail.push(polar(tail[i], angle + 0.13 * Math.sin(time * 5 - i * 0.62) - 0.19 * air,
        i < 3 ? 12 : 8));
    });
    return { hip, chest, head, limbs, tail,
      tilt: 0.04 * stride * Math.sin(cycle) - 0.10 * air * lift, blink: time % 3.8 > 3.69 };
  }

  function drawTail(ctx, points) {
    const curve = new Path2D();
    curve.moveTo(points[0].x, points[0].y);
    for (let i = 1; i < points.length - 1; i++) {
      const a = points[i];
      const b = points[i + 1];
      curve.quadraticCurveTo(a.x, a.y, (a.x + b.x) / 2, (a.y + b.y) / 2);
    }
    const tip = points.at(-1);
    curve.lineTo(tip.x, tip.y);
    [[10, ink], [7, '#553733'], [2.2, '#69433c']].forEach(([width, color]) => {
      ctx.lineWidth = width;
      ctx.strokeStyle = color;
      ctx.stroke(curve);
    });
  }


  function drawSegment(ctx, start, end, path, base, facet, light) {
    ctx.save();
    ctx.translate(start.x, start.y);
    ctx.rotate(-Math.atan2(end.x - start.x, end.y - start.y));
    ctx.scale(1, Math.hypot(end.x - start.x, end.y - start.y) / 20);
    shape(ctx, path, base, ink, 1.9);
    shape(ctx, facet, light, null);
    ctx.restore();
  }

  function drawLeg(ctx, { thigh, knee, foot }, far) {
    const cloth = far ? '#2e2929' : '#3e3734';
    const light = far ? '#3b3431' : '#514742';
    drawSegment(ctx, knee, foot, 'M-6 -3 L6 -4 L7 16 L4 19 L-8 18 L-9 14Z',
      cloth, 'M-4 -2 L0 1 L3 16 L-5 17 L-7 13Z', light);
    drawSegment(ctx, thigh, knee, 'M-8 -4 L7 -4 L7 16 Q6 22 1 23 Q-8 23 -9 16Z',
      cloth, 'M-5 -1 L1 1 L2 12 L-4 19 L-7 16Z', light);
    ctx.save();
    ctx.translate(foot.x, foot.y);
    shape(ctx, 'M-6 -11 L5 -10 L7 -4 L14 -2 L17 1 L16 5 L7 6 L-8 5 L-9 1Z', '#292323');
    shape(ctx, 'M-5 -4 L2 -6 L10 -3 L14 1 L11 3 H-5 L-7 1Z', far ? '#423933' : '#53483e', null);
    shape(ctx, 'M-7 4 L5 5 L15 4', null, '#665349', 0.8);
    ctx.restore();
  }

  function drawArm(ctx, { shoulder, elbow, hand }, far) {
    const cloth = far ? '#303543' : '#424b5b';
    const light = far ? '#414553' : '#464c59';
    ctx.save();
    ctx.translate(hand.x, hand.y);
    shape(ctx, 'M-4 -6 L4 -6 L7 1 L4 7 L-1 8 L-6 4 L-7 -1Z', '#634738', ink, 1.6);
    shape(ctx, 'M-5 -1 L-2 -4 L2 -2 L3 1 L2 6 L0 4 L-1 6 L-4 3Z', '#896148', null);
    ctx.restore();
    drawSegment(ctx, elbow, hand, 'M-5 -5 L5 -4 L6 8 L7 16 L4 18 L-6 18 L-8 15Z',
      cloth, 'M-3 -2 L1 -3 L4 13 L2 16 L-5 15Z', light);
    drawSegment(ctx, shoulder, elbow, 'M-6 -4 L3 -5 L7 0 L6 16 Q7 22 0 23 Q-7 23 -8 17Z',
      cloth, 'M-5 0 L1 -2 L2 6 L0 12 L3 18 L-5 20 L-6 16Z', light);
  }

  function drawTorso(ctx, { hip, chest }) {
    ctx.save();
    ctx.translate(chest.x, chest.y);
    const length = Math.hypot(hip.x - chest.x, hip.y - chest.y);
    ctx.rotate(-Math.atan2(hip.x - chest.x, hip.y - chest.y));
    ctx.scale(1, length / 37);
    shape(ctx, 'M-6 -11 L9 -12 L10 -2 L6 9 L-5 5Z', '#715142', ink, 1.8);
    shape(ctx, 'M-13 0 L-9 -7 L0 -6 L8 -4 L12 -6 L16 2 L19 15 L20 30 L15 37 L-14 37 L-17 32 L-15 11Z', '#373e4c');
    shape(ctx, 'M-13 5 L-6 1 L-5 11 L-9 16 L-6 25 L-9 35 L-14 33 L-15 24Z', '#333744', null);
    shape(ctx, 'M4 8 L10 4 L15 11 L16 25 L13 34 L5 35 L6 25Z', '#454b5a', null);
    shape(ctx, 'M4 5 L4 18 L5 25 L4 34', null, '#2c2a31', 1.1);
    shape(ctx, 'M-14 -6 L-9 -10 L0 -7 L4 5 L-2 2Z M6 -6 L10 -9 L15 -5 L8 5 L5 9Z', '#2f303b', ink, 1.4);
    shape(ctx, 'M-13 34 L1 36 L14 34 L18 37 L17 42 L2 44 L-12 42 L-15 39Z', '#604133', ink, 1.8);
    shape(ctx, 'M2 35 L9 34 L12 36 L12 41 L9 43 L2 43 L0 41 L0 37Z', '#9b8170', ink, 1.5);
    shape(ctx, 'M3 37 L8 36 L10 38 L9 41 L3 41Z', '#7f6a60', '#ab8f7b', 0.7);
    ctx.restore();
  }

  function drawHead(ctx, { head, tilt, blink }) {
    ctx.save();
    ctx.translate(head.x, head.y);
    ctx.rotate(tilt);
    shape(ctx, 'M-21 -5 L-16 -13 L11 -14 L22 -10 L22 1 L18 10 L11 14 L-3 14 L-12 10 L-18 6Z', '#45332d');
    shape(ctx, 'M-19 -5 Q-25 -8 -26 -1 Q-26 6 -19 9 Q-13 11 -11 5 L-14 -1Z', '#654637', ink, 1.8);
    shape(ctx, 'M-20 -2 Q-24 0 -20 5 L-16 6 L-17 2Z', '#956a51', null);
    shape(ctx, 'M-10 -7 L-4 -10 L17 -9 L21 -4 L20 4 Q19 11 12 13 Q4 16 -6 11 L-12 6 L-13 1Z', '#7b5845', ink, 1.5);
    shape(ctx, 'M-9 5 L-5 6 L0 12 L10 13 L16 10 L18 6 L13 8 L4 7 L-1 5Z', '#8a654f', null);
    shape(ctx, 'M-15 -7 L-11 -10 L-8 -7 L-12 -1 L-14 2 L-17 -3Z M15 -10 L22 -10 L22 -2 L19 -4Z', '#382b28', null);
    for (const [x, width] of [[1, 4.1], [15, 2.8]]) {
      if (blink) shape(ctx, 'M' + (x - width) + ' 0 q' + width + ' 2 ' + (width * 2) + ' 0', null, ink, 1.3);
      else {
        oval(ctx, x, -1, width, 4.7, '#dfd5cb', '#5f493f', 0.7);
        oval(ctx, x + 1.1, -1.3, width * 0.63, 4.4, '#2a2224', null);
        oval(ctx, x + 1.8, -2.9, 0.65, 0.9, '#fcf3e4', null);
      }
    }
    shape(ctx, 'M-4 -6 Q0 -7 4 -6 M12 -6 Q15 -8 17 -7 M11 5 L13 5 M8 9 L13 9', null, '#60483c', 0.9);
    shape(ctx, 'M-27 -13 Q-24 -26 -15 -32 L-11 -33 Q-8 -38 2 -38 Q17 -37 23 -26 L29 -15 L34 -11 L32 -9 Q14 -3 -11 -5 Q-27 -6 -35 -11Z', '#794337');
    shape(ctx, 'M-26 -13 Q-20 -27 -12 -30 L-5 -30 Q-11 -25 -14 -9Z M1 -35 Q10 -35 16 -28 L22 -12 L17 -11 Q12 -27 1 -35Z', '#92503c', null);
    shape(ctx, 'M-27 -13 L-16 -31 L-19 -21 L-19 -10Z M18 -31 Q25 -25 28 -15 L24 -13Z', '#653930', null);
    shape(ctx, 'M-12 -33 Q4 -35 11 -11 M4 -37 Q17 -33 23 -13', null, '#432e2c', 1.9);
    shape(ctx, 'M-27 -12 Q-6 -6 28 -13 L32 -11 Q10 -4 -13 -6 Q-25 -7 -32 -11Z', '#8c503e', '#56382f', 0.9);
    ctx.restore();
  }

  return function drawPlayer(ctx, p) {
    if (!grains.has(ctx)) grains.set(ctx, createGrain(ctx));
    const current = playerPose(p.animation);
    const [far, near] = current.limbs;
    const scale = p.h / 149;

    ctx.save();
    // Le repère suit le centre de la boîte de collision, avec les pieds au sol.
    ctx.translate(p.x + p.w / 2, p.y + p.h);
    ctx.scale(p.facing * scale, scale);
    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';
    drawTail(ctx, current.tail);
    drawLeg(ctx, far, true);
    drawArm(ctx, far, true);
    drawLeg(ctx, near, false);
    drawTorso(ctx, current);
    drawArm(ctx, near, false);
    drawHead(ctx, current);
    ctx.restore();
  };
})();
