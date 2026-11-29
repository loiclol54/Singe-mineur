// Lisibilité du singe : liseré lumineux chaud autour de sa silhouette + auto-éclairage (copie du singe redessinée
// PAR-DESSUS l'obscurité, à faible opacité). Le dessin du singe (src/player.js) n'est pas modifié : on l'appelle simplement.
const SingeLisibilite = (() => {
  const MARGE = 12;                         // marge autour de la boîte de collision (le dessin la dépasse de 4 px au plus)
  const singe = document.createElement('canvas');    // le singe, dessiné une fois par image
  const halo = document.createElement('canvas');     // sa silhouette élargie et colorée (le liseré)
  const gs = singe.getContext('2d'), gh = halo.getContext('2d');
  let ox = 0, oy = 0;                       // coin haut-gauche des canvas, en coordonnées du monde (entières)

  // À appeler une fois par image, avant les dessins ci-dessous.
  function preparer(p) {
    const w = Math.ceil(p.w + 2 * MARGE) + 1, h = Math.ceil(p.h + 2 * MARGE) + 1;
    if (singe.width !== w || singe.height !== h) { singe.width = halo.width = w; singe.height = halo.height = h; }
    ox = Math.floor(p.x) - MARGE; oy = Math.floor(p.y) - MARGE;     // origine entière : le dessin garde sa netteté
    gs.clearRect(0, 0, w, h);
    gs.save(); gs.translate(-ox, -oy); drawPlayer(gs, p); gs.restore();
    gh.clearRect(0, 0, w, h);
    const e = CONFIG.SINGE_LISERE;
    if (e > 0) {
      for (let dx = -1; dx <= 1; dx++) for (let dy = -1; dy <= 1; dy++) if (dx || dy) gh.drawImage(singe, dx * e, dy * e);   // 8 décalages
      gh.save();
      gh.globalCompositeOperation = 'source-in';                    // on ne garde que la forme, colorée
      gh.fillStyle = CONFIG.SINGE_LISERE_COULEUR; gh.fillRect(0, 0, w, h);
      gh.restore();
    }
  }

  // Repère du monde (avec le décalage de la caméra) : le liseré, puis le singe, à la place habituelle du singe.
  function dessinerMonde(ctx) {
    if (CONFIG.SINGE_LISERE > 0) ctx.drawImage(halo, ox, oy);
    ctx.drawImage(singe, ox, oy);
  }

  // Repère d'écran, après la lumière : le singe n'est jamais noyé par l'obscurité.
  function dessinerAutoeclairage(ctx, cam) {
    if (!(CONFIG.SINGE_AUTOECLAIRAGE > 0)) return;
    ctx.save();
    ctx.globalAlpha = Math.min(1, CONFIG.SINGE_AUTOECLAIRAGE);
    ctx.drawImage(singe, ox - Math.round(cam.x), oy - Math.round(cam.y));
    ctx.restore();
  }

  return { preparer, dessinerMonde, dessinerAutoeclairage };
})();
