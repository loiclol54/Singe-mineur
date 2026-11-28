// Lumière : la scène est assombrie, sauf un halo autour du singe et des lanternes.
const Lumiere = (() => {
  const calque = document.createElement('canvas');
  calque.width = CONFIG.W; calque.height = CONFIG.H;
  const g = calque.getContext('2d');

  // trou lumineux : opaque au centre, transparent au bord
  function trou(x, y, rayon, force) {
    const d = g.createRadialGradient(x, y, 0, x, y, rayon);
    d.addColorStop(0, 'rgba(0,0,0,' + force + ')');
    d.addColorStop(0.55, 'rgba(0,0,0,' + (force * 0.6) + ')');
    d.addColorStop(1, 'rgba(0,0,0,0)');
    g.fillStyle = d;
    g.fillRect(x - rayon, y - rayon, rayon * 2, rayon * 2);
  }

  // cam : position de la caméra ; joueur : le singe ; t : temps en secondes (pour le vacillement)
  function dessiner(ctx, cam, joueur, t) {
    g.globalCompositeOperation = 'source-over';
    g.clearRect(0, 0, CONFIG.W, CONFIG.H);
    g.fillStyle = 'rgba(8, 5, 3, ' + CONFIG.OBSCURITE + ')';
    g.fillRect(0, 0, CONFIG.W, CONFIG.H);

    g.globalCompositeOperation = 'destination-out';
    const sx = joueur.x + joueur.w / 2 - cam.x, sy = joueur.y + joueur.h / 2 - cam.y;
    trou(sx, sy, CONFIG.LUMIERE_SINGE, 1);

    const lampes = [];
    Decor.lumieres().forEach((l, i) => {
      const lx = l.x - cam.x, ly = l.y - cam.y, r = CONFIG.LUMIERE_LANTERNE;
      if (lx < -r || lx > CONFIG.W + r || ly < -r || ly > CONFIG.H + r) return;
      // vacillement : deux ondes mélangées, décalées d'une lanterne à l'autre
      const v = 1 + 0.06 * Math.sin(t * 7 + i * 2.3) + 0.04 * Math.sin(t * 13.7 + i * 5.1);
      trou(lx, ly, r * v, 1);
      lampes.push([lx, ly, r * v]);
    });

    ctx.drawImage(calque, 0, 0);

    // teinte chaude autour des lanternes
    ctx.save();
    ctx.globalCompositeOperation = 'lighter';
    for (const [lx, ly, r] of lampes) {
      const d = ctx.createRadialGradient(lx, ly, 0, lx, ly, r);
      d.addColorStop(0, 'rgba(255, 170, 60, 0.22)');
      d.addColorStop(1, 'rgba(255, 170, 60, 0)');
      ctx.fillStyle = d;
      ctx.fillRect(lx - r, ly - r, r * 2, r * 2);
    }
    ctx.restore();
  }

  return { dessiner };
})();
