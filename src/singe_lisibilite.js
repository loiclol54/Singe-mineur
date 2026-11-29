// Lisibilité du singe : lueur chaude douce DERRIÈRE lui (comme une lampe de mineur), liseré optionnel (dur ou flou) et
// auto-éclairage optionnel (copie du singe redessinée PAR-DESSUS l'obscurité). Le dessin du singe (src/player.js) n'est pas
// modifié : on l'appelle simplement. Chaque effet se coupe en mettant son réglage à 0 dans src/config.js.
const SingeLisibilite = (() => {
  const MARGE = 12;                         // marge autour de la boîte de collision (le dessin la dépasse de 4 px au plus)
  const singe = document.createElement('canvas');    // le singe, dessiné une fois par image
  const halo = document.createElement('canvas');     // sa silhouette élargie et colorée (le liseré)
  const gs = singe.getContext('2d'), gh = halo.getContext('2d');
  let ox = 0, oy = 0;                       // coin haut-gauche des canvas, en coordonnées du monde (entières)
  let lampe = null;                         // point d'attache de la lampe frontale (monde) : { x, y, facing }
  let courant = null;                       // le singe de l'image en cours (reçu par preparer, utilisé par dessinerMonde)

  // À appeler une fois par image, avant les dessins ci-dessous.
  function preparer(p) {
    courant = p;
    lampe = CONFIG.LAMPE_FRONTALE && drawPlayer.pointFrontal ? drawPlayer.pointFrontal(p) : null;   // rien n'est calculé si la lampe est coupée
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

  // Lueur douce derrière le singe : dégradé radial centré sur le milieu du singe (opacité max au centre, la moitié à mi-rayon, 0 au bord).
  function dessinerLueur(ctx, p) {
    const force = CONFIG.SINGE_LUEUR, r = CONFIG.SINGE_LUEUR_RAYON;
    if (!(force > 0) || !(r > 0)) return;
    const cx = p.x + p.w / 2, cy = p.y + p.h / 2, c = CONFIG.SINGE_LUEUR_COULEUR;
    const d = ctx.createRadialGradient(cx, cy, 6, cx, cy, r);
    d.addColorStop(0, 'rgba(' + c + ', ' + force + ')');
    d.addColorStop(0.5, 'rgba(' + c + ', ' + force / 2 + ')');
    d.addColorStop(1, 'rgba(' + c + ', 0)');
    ctx.fillStyle = d;
    ctx.fillRect(cx - r, cy - r, 2 * r, 2 * r);
  }

  // Lampe frontale : un petit point lumineux chaud avec un petit halo, posé sur le casque (halo préparé une seule fois).
  let halo_lampe = null, couleur_lampe = '';
  function dessinerLampe(ctx) {
    if (!lampe || !CONFIG.LAMPE_FRONTALE) return;
    if (!halo_lampe || couleur_lampe !== CONFIG.LAMPE_COULEUR) {
      couleur_lampe = CONFIG.LAMPE_COULEUR;
      halo_lampe = document.createElement('canvas'); halo_lampe.width = halo_lampe.height = 32;
      const h = halo_lampe.getContext('2d'), c = couleur_lampe;
      const d = h.createRadialGradient(16, 16, 0, 16, 16, 16);
      d.addColorStop(0, 'rgba(255, 255, 240, 1)'); d.addColorStop(0.18, 'rgba(255, 255, 235, 0.95)');
      d.addColorStop(0.3, 'rgba(' + c + ', 0.55)'); d.addColorStop(1, 'rgba(' + c + ', 0)');
      h.fillStyle = d; h.fillRect(0, 0, 32, 32);
    }
    ctx.drawImage(halo_lampe, lampe.x - 9, lampe.y - 9, 18, 18);
  }

  // Repère du monde (avec le décalage de la caméra) : la lueur, puis le liseré dur éventuel, puis le singe, à la place habituelle du singe.
  function dessinerMonde(ctx) {
    if (courant) dessinerLueur(ctx, courant);
    if (CONFIG.SINGE_LISERE > 0) ctx.drawImage(halo, ox, oy);
    if (CONFIG.SINGE_LISERE_FLOU > 0) {                // liseré doux : le singe est dessiné avec une ombre lumineuse floue
      ctx.save();
      ctx.shadowColor = CONFIG.SINGE_LISERE_COULEUR; ctx.shadowBlur = CONFIG.SINGE_LISERE_FLOU;
      ctx.drawImage(singe, ox, oy);
      ctx.restore();
    }
    ctx.drawImage(singe, ox, oy);
    dessinerLampe(ctx);
  }

  // Repère d'écran, après la lumière : le singe n'est jamais noyé par l'obscurité.
  function dessinerAutoeclairage(ctx, cam) {
    if (!(CONFIG.SINGE_AUTOECLAIRAGE > 0)) return;
    ctx.save();
    ctx.globalAlpha = Math.min(1, CONFIG.SINGE_AUTOECLAIRAGE);
    ctx.drawImage(singe, ox - Math.round(cam.x), oy - Math.round(cam.y));
    ctx.restore();
  }

  return { preparer, dessinerMonde, dessinerAutoeclairage, lampe: () => lampe };
})();
