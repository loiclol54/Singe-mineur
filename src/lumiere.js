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

  // Cône de la lampe frontale : sprite horizontal (pointe à gauche), préparé une seule fois (refait si l'angle ou la couleur changent).
  // « noir » retire de l'obscurité ; « chaud » ajoute une teinte chaude. Bords adoucis par un flou si le navigateur le permet.
  const LONG = 256;
  let cones = null, cleCones = '';
  function fabriquerCone(couleur, forceMax, demiAngle) {
    const demi = LONG * Math.tan(demiAngle), h = Math.ceil(2 * demi + 48);
    const cv = document.createElement('canvas'); cv.width = LONG + 24; cv.height = h;
    const c = cv.getContext('2d');
    const d = c.createLinearGradient(0, 0, LONG, 0);
    d.addColorStop(0, 'rgba(' + couleur + ', ' + forceMax + ')');
    d.addColorStop(0.4, 'rgba(' + couleur + ', ' + forceMax * 0.7 + ')');
    d.addColorStop(1, 'rgba(' + couleur + ', 0)');
    if ('filter' in c) c.filter = 'blur(7px)';
    c.fillStyle = d;
    c.beginPath(); c.moveTo(0, h / 2); c.lineTo(LONG, h / 2 - demi); c.lineTo(LONG, h / 2 + demi); c.closePath(); c.fill();
    return cv;
  }
  function preparerCones() {
    const cle = CONFIG.LAMPE_ANGLE + '|' + CONFIG.LAMPE_COULEUR;
    if (cones && cle === cleCones) return;
    cleCones = cle;
    const demi = CONFIG.LAMPE_ANGLE * Math.PI / 360;
    cones = { noir: fabriquerCone('0, 0, 0', 1, demi), chaud: fabriquerCone(CONFIG.LAMPE_COULEUR, 0.2, demi) };
  }
  // Pose du sprite sur le contexte : pointe sur la lampe, dirigé vers le regard, penché vers le bas.
  function poserCone(c, lampe, portee, sprite, alpha) {
    c.save();
    c.translate(lampe.x, lampe.y);
    c.scale(lampe.facing, 1);
    c.rotate(CONFIG.LAMPE_INCLINAISON * Math.PI / 180);
    const e = portee / LONG;
    c.globalAlpha = alpha;
    c.drawImage(sprite, 0, -sprite.height / 2 * e, sprite.width * e, sprite.height * e);
    c.restore();
  }

  // cam : position de la caméra ; joueur : le singe ; t : temps en secondes (pour le vacillement)
  function dessiner(ctx, cam, joueur, t) {
    g.globalCompositeOperation = 'source-over';
    g.clearRect(0, 0, CONFIG.W, CONFIG.H);
    const deg = Decor.degrade(ROOM);   // salle 2 : l'obscurité passe de la teinte chaude de la mine à celle de la forêt
    if (deg) {
      const d = g.createLinearGradient(deg.x0 - cam.x, 0, deg.x1 - cam.x, 0);
      d.addColorStop(0, 'rgba(8, 5, 3, ' + CONFIG.OBSCURITE + ')');
      d.addColorStop(1, 'rgba(' + CONFIG.OBSCURITE_FORET + ', ' + CONFIG.OBSCURITE + ')');
      g.fillStyle = d;
    } else g.fillStyle = 'rgba(8, 5, 3, ' + CONFIG.OBSCURITE + ')';
    g.fillRect(0, 0, CONFIG.W, CONFIG.H);

    g.globalCompositeOperation = 'destination-out';
    const sx = joueur.x + joueur.w / 2 - cam.x, sy = joueur.y + joueur.h / 2 - cam.y;
    trou(sx, sy, CONFIG.LUMIERE_SINGE, 1);

    const lampes = [];
    Decor.lumieres(ROOM).forEach((l, i) => {      // lampes de la salle active (rayon, force et couleur propres à chaque lampe si précisés)
      const lx = l.x - cam.x, ly = l.y - cam.y, r = l.rayon || CONFIG.LUMIERE_LANTERNE;
      if (lx < -r || lx > CONFIG.W + r || ly < -r || ly > CONFIG.H + r) return;
      // vacillement : deux ondes mélangées, décalées d'une lanterne à l'autre
      const v = 1 + 0.06 * Math.sin(t * 7 + i * 2.3) + 0.04 * Math.sin(t * 13.7 + i * 5.1);
      trou(lx, ly, r * v, l.force || 1);
      lampes.push([lx, ly, r * v, l.couleur || '255, 170, 60']);
    });

    // lampe frontale : le cône retire de l'obscurité, seulement à l'intérieur de la grotte
    const lampe = CONFIG.LAMPE_FRONTALE && CONFIG.LAMPE_PORTEE > 0 && CONFIG.LAMPE_ANGLE > 0 && SingeLisibilite.lampe();
    let vacille = 1;
    if (lampe) {
      preparerCones();
      vacille = 1 + CONFIG.LAMPE_VACILLE * (0.6 * Math.sin(t * 9.1 + 1.3) + 0.4 * Math.sin(t * 17.7));
      g.save();
      g.setTransform(1, 0, 0, 1, -Math.round(cam.x), -Math.round(cam.y));
      if (typeof ROOM !== 'undefined' && ROOM.chemin) g.clip(ROOM.chemin, 'evenodd');
      poserCone(g, lampe, CONFIG.LAMPE_PORTEE * vacille, cones.noir, Math.min(1, vacille));
      g.restore();
    }

    ctx.drawImage(calque, 0, 0);

    // teinte chaude autour des lanternes
    ctx.save();
    ctx.globalCompositeOperation = 'lighter';
    for (const [lx, ly, r, couleur] of lampes) {
      const d = ctx.createRadialGradient(lx, ly, 0, lx, ly, r);
      d.addColorStop(0, 'rgba(' + couleur + ', 0.22)');
      d.addColorStop(1, 'rgba(' + couleur + ', 0)');
      ctx.fillStyle = d;
      ctx.fillRect(lx - r, ly - r, r * 2, r * 2);
    }
    ctx.restore();
    // teinte chaude du cône
    if (lampe) {
      ctx.save();
      ctx.translate(-Math.round(cam.x), -Math.round(cam.y));
      if (typeof ROOM !== 'undefined' && ROOM.chemin) ctx.clip(ROOM.chemin, 'evenodd');
      ctx.globalCompositeOperation = 'lighter';
      poserCone(ctx, lampe, CONFIG.LAMPE_PORTEE * vacille, cones.chaud, 1);
      ctx.restore();
    }
  }

  return { dessiner };
})();
