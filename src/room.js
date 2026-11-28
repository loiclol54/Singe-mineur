// Une salle = taille + point d'apparition + liste de rectangles pleins.
// SALLE PROVISOIRE : sera remplacée par la salle dessinée à la main.
const ROOM = {
  width: 2880, height: 720,
  spawn: { x: 120, y: 600 },
  solids: [
    { x: 0, y: 660, w: 2880, h: 60 },     // sol
    { x: 0, y: 0, w: 40, h: 720 },        // mur gauche
    { x: 2840, y: 0, w: 40, h: 720 },     // mur droit
    { x: 0, y: 0, w: 2880, h: 40 },       // plafond
    { x: 400, y: 540, w: 200, h: 24 },
    { x: 760, y: 440, w: 200, h: 24 },
    { x: 1100, y: 340, w: 240, h: 24 },
    { x: 1500, y: 520, w: 80, h: 140 },   // bloc
    { x: 1800, y: 420, w: 260, h: 24 },
    { x: 2250, y: 300, w: 200, h: 24 },
    { x: 2500, y: 540, w: 200, h: 120 }
  ]
};

function drawRoom(ctx, room, cam) {
  ctx.fillStyle = '#2b2118';
  ctx.fillRect(0, 0, room.width, room.height);
  ctx.fillStyle = '#6b5236';
  ctx.strokeStyle = '#3d2d1c';
  ctx.lineWidth = 3;
  for (const s of room.solids) {
    ctx.fillRect(s.x, s.y, s.w, s.h);
    ctx.strokeRect(s.x, s.y, s.w, s.h);
  }
}
