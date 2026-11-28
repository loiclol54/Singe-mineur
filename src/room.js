// La salle : contour généré depuis le dessin (src/salle1.js) + plateformes provisoires.
// Les plateformes ci-dessous sont PROVISOIRES : elles seront remplacées par celles dessinées à la main.

// Plateformes provisoires : { x, y (dessus), w }
const PLATEFORMES = [];
(function () {
  const ep = 24;                                    // épaisseur
  // 1) Escalier dans la grande chambre : de 80 px en 80 px jusqu'au gros bloc
  for (let k = 0; k < 7; k++) PLATEFORMES.push({ x: 590 + k * 260, y: 3100 - k * 80, w: 190 });
  // 2) Marche entre le gros bloc et le puits
  PLATEFORMES.push({ x: 2210, y: 2480, w: 170 });
  // 3) Zigzag dans le puits : gauche / droite, 90 px de plus à chaque fois
  let y = 2400, gauche = false;
  while (y >= 60) {
    const haut = y < 330;                           // le haut du puits est plus étroit
    PLATEFORMES.push(gauche
      ? { x: haut ? 1770 : 1690, y, w: haut ? 190 : 240 }
      : { x: haut ? 2020 : 1990, y, w: haut ? 150 : 200 });
    gauche = !gauche; y -= 90;
  }
  for (const p of PLATEFORMES) p.h = ep;
})();

const ROOM = (() => {
  const w = SALLE1.width, h = SALLE1.height, m = 200;
  return {
    width: w, height: h, spawn: SALLE1.spawn,
    outline: SALLE1.outline, exits: SALLE1.exits, platforms: PLATEFORMES,
    solids: [].concat(
      SALLE1.solids,
      PLATEFORMES.map(p => ({ x: p.x, y: p.y, w: p.w, h: p.h })),
      // murs invisibles autour de la salle (les sorties mènent à d'autres salles, pas encore faites)
      [{ x: -m, y: -m, w: m, h: h + 2 * m }, { x: w, y: -m, w: m, h: h + 2 * m },
       { x: -m, y: -m, w: w + 2 * m, h: m }, { x: -m, y: h, w: w + 2 * m, h: m }]
    )
  };
})();

function drawRoom(ctx, room, cam) {
  // rocher
  ctx.fillStyle = '#6b5236';
  ctx.fillRect(cam.x - 10, cam.y - 10, CONFIG.W + 20, CONFIG.H + 20);
  // grotte (contour lissé)
  ctx.beginPath();
  for (const loop of room.outline) {
    loop.forEach(([x, y], i) => (i ? ctx.lineTo(x, y) : ctx.moveTo(x, y)));
    ctx.closePath();
  }
  ctx.fillStyle = '#2b2118';
  ctx.fill('evenodd');
  ctx.strokeStyle = '#3d2d1c'; ctx.lineWidth = 8; ctx.lineJoin = 'round';
  ctx.stroke();
  // sorties vers d'autres salles
  ctx.fillStyle = 'rgba(255, 210, 90, 0.35)';
  for (const e of room.exits) {
    const d = e.fin - e.debut, ep = 50;
    if (e.cote === 'haut') ctx.fillRect(e.debut, 0, d, ep);
    if (e.cote === 'bas') ctx.fillRect(e.debut, room.height - ep, d, ep);
    if (e.cote === 'gauche') ctx.fillRect(0, e.debut, ep, d);
    if (e.cote === 'droite') ctx.fillRect(room.width - ep, e.debut, ep, d);
  }
  // plateformes provisoires
  ctx.fillStyle = '#8f6f45'; ctx.strokeStyle = '#3d2d1c'; ctx.lineWidth = 4;
  for (const p of room.platforms) { ctx.fillRect(p.x, p.y, p.w, p.h); ctx.strokeRect(p.x, p.y, p.w, p.h); }
}
