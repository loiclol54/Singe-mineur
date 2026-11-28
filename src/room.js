// La salle : contour généré depuis le dessin (src/salle1.js). Pas de plateformes pour l'instant.

const ROOM = (() => {
  const w = SALLE1.width, h = SALLE1.height, m = 200;
  return {
    width: w, height: h, spawn: SALLE1.spawn,
    outline: SALLE1.outline, exits: SALLE1.exits,
    solids: [].concat(
      SALLE1.solids,
      // murs invisibles autour de la salle (les sorties mènent à d'autres salles, pas encore faites)
      [{ x: -m, y: -m, w: m, h: h + 2 * m }, { x: w, y: -m, w: m, h: h + 2 * m },
       { x: -m, y: -m, w: w + 2 * m, h: m }, { x: -m, y: h, w: w + 2 * m, h: m }]
    )
  };
})();

function drawRoom(ctx, room, cam) {
  // rocher (texture ou couleur de remplacement)
  Decor.dessinerRoche(ctx, cam);
  // grotte : fond lointain dessiné seulement à l'intérieur du contour
  if (!room.chemin) {
    room.chemin = new Path2D();
    for (const loop of room.outline) {
      loop.forEach(([x, y], i) => (i ? room.chemin.lineTo(x, y) : room.chemin.moveTo(x, y)));
      room.chemin.closePath();
    }
  }
  ctx.save();
  ctx.clip(room.chemin, 'evenodd');
  Decor.dessinerFond(ctx, cam, room);
  ctx.restore();
  // contour de la grotte
  ctx.strokeStyle = '#3d2d1c'; ctx.lineWidth = 8; ctx.lineJoin = 'round';
  ctx.stroke(room.chemin);
  // sorties vers d'autres salles
  ctx.fillStyle = 'rgba(255, 210, 90, 0.35)';
  for (const e of room.exits) {
    const d = e.fin - e.debut, ep = 50;
    if (e.cote === 'haut') ctx.fillRect(e.debut, 0, d, ep);
    if (e.cote === 'bas') ctx.fillRect(e.debut, room.height - ep, d, ep);
    if (e.cote === 'gauche') ctx.fillRect(0, e.debut, ep, d);
    if (e.cote === 'droite') ctx.fillRect(room.width - ep, e.debut, ep, d);
  }
}
