// Ambiance : ombre du contour, poussière et braises, faisceaux de lumière, vignettage.
// Chaque effet se règle (ou se coupe avec 0) dans src/config.js.

const Ambiance = (() => {
  const L = CONFIG.W, H = CONFIG.H;

  // --- 1. Ombre douce le long du contour (dans la grotte seulement) ---
  // 4 traits superposés [largeur, opacité] ; seule la moitié intérieure du trait est visible.
  const PASSES_OMBRE = [[90, 0.10], [56, 0.14], [30, 0.20], [14, 0.28]];

  // Chemin du contour réduit aux segments proches de l'écran (marge MARGE_OMBRE), reconstruit à chaque image :
  // les traits ne parcourent plus tout le contour de la salle.
  const MARGE_OMBRE = 100;
  function cheminVisible(room, x0, y0, x1, y1) {
    const chemin = new Path2D();
    for (const boucle of room.outline) {
      const n = boucle.length;
      const vis = i => {                                        // le segment i va du point i au point i + 1
        const [ax, ay] = boucle[i], [bx, by] = boucle[(i + 1) % n];
        return Math.max(ax, bx) >= x0 && Math.min(ax, bx) <= x1 && Math.max(ay, by) >= y0 && Math.min(ay, by) <= y1;
      };
      const v = new Array(n);
      let depart = -1;
      for (let i = 0; i < n; i++) { v[i] = vis(i); if (!v[i] && depart < 0) depart = (i + 1) % n; }
      if (depart < 0) {                                          // tout le contour est visible : une boucle fermée
        boucle.forEach(([x, y], i) => (i ? chemin.lineTo(x, y) : chemin.moveTo(x, y)));
        chemin.closePath();
        continue;
      }
      // on part d'un segment qui suit un segment invisible : chaque suite de segments visibles forme une ligne continue
      let enCours = false;
      for (let k = 0; k < n; k++) {
        const i = (depart + k) % n;
        if (!v[i]) { enCours = false; continue; }
        const [ax, ay] = boucle[i], [bx, by] = boucle[(i + 1) % n];
        if (!enCours) { chemin.moveTo(ax, ay); enCours = true; }
        chemin.lineTo(bx, by);
      }
    }
    return chemin;
  }

  // À appeler dans le repère du monde (avec le décalage de la caméra), après drawRoom.
  function ombreContour(ctx, room) {
    if (!CONFIG.OMBRE_CONTOUR || !room.chemin) return;
    const k = CONFIG.OMBRE_CONTOUR / 0.35;
    const m = ctx.getTransform(), cx = -m.e / m.a, cy = -m.f / m.d;   // position de la caméra (décalage, éventuellement agrandi par le zoom)
    const trait = cheminVisible(room, cx - MARGE_OMBRE, cy - MARGE_OMBRE, cx + L + MARGE_OMBRE, cy + H + MARGE_OMBRE);
    ctx.save();
    ctx.clip(room.chemin, 'evenodd');
    ctx.lineJoin = 'round';
    for (const [largeur, opacite] of PASSES_OMBRE) {
      ctx.lineWidth = largeur;
      ctx.strokeStyle = 'rgba(6, 4, 3, ' + Math.min(1, opacite * k) + ')';
      ctx.stroke(trait);
    }
    ctx.restore();
  }

  // --- 2. Vignettage : calque précalculé une seule fois ---
  const calqueVignette = document.createElement('canvas');
  calqueVignette.width = L; calqueVignette.height = H;
  (function () {
    const g = calqueVignette.getContext('2d');
    const d = g.createRadialGradient(L / 2, H / 2, H * 0.35, L / 2, H / 2, Math.hypot(L, H) / 2);
    d.addColorStop(0, 'rgba(0,0,0,0)');
    d.addColorStop(1, 'rgba(0,0,0,1)');
    g.fillStyle = d; g.fillRect(0, 0, L, H);
  })();

  function vignette(ctx) {
    if (!CONFIG.VIGNETTE) return;
    ctx.save();
    ctx.globalAlpha = Math.min(1, CONFIG.VIGNETTE);
    ctx.drawImage(calqueVignette, 0, 0);
    ctx.restore();
  }

  // --- 3. Poussière et braises : particules en coordonnées d'écran, avec une profondeur propre ---
  const poussieres = [], braises = [];
  let tPrec = null, camPrec = null;
  const alea = (a, b) => a + Math.random() * (b - a);
  const MARGE = 20;

  function nouvelle(braise) {
    return {
      x: alea(0, L), y: alea(0, H),
      prof: alea(0.3, 0.9),                         // 0 = collée à l'écran, 1 = suit le monde
      vx: braise ? alea(-6, 6) : alea(-8, 8),
      vy: braise ? -alea(12, 30) : alea(2, 10),     // les braises montent, la poussière descend
      r: braise ? alea(1.2, 2.4) : alea(0.8, 1.8),
      phase: alea(0, 6.28), vitesse: alea(0.8, 2.2)
    };
  }

  function ajuster(liste, n, braise) {
    while (liste.length < n) liste.push(nouvelle(braise));
    liste.length = n;
  }

  function deplacer(liste, dt, t, dcx, dcy) {
    for (const p of liste) {
      p.x += (p.vx + Math.sin(t * 0.9 + p.phase) * 8) * dt - dcx * p.prof;
      p.y += p.vy * dt - dcy * p.prof;
      if (p.x < -MARGE) p.x += L + 2 * MARGE; else if (p.x > L + MARGE) p.x -= L + 2 * MARGE;
      if (p.y < -MARGE) p.y += H + 2 * MARGE; else if (p.y > H + MARGE) p.y -= H + 2 * MARGE;
    }
  }

  // À appeler en coordonnées d'écran, après le singe et avant le premier plan.
  function particules(ctx, cam) {
    const t = performance.now() / 1000;
    const dt = tPrec === null ? 0 : Math.min(0.05, t - tPrec);
    const dcx = camPrec ? cam.x - camPrec.x : 0, dcy = camPrec ? cam.y - camPrec.y : 0;
    tPrec = t; camPrec = { x: cam.x, y: cam.y };
    ajuster(poussieres, Math.max(0, Math.round(CONFIG.POUSSIERES || 0)), false);
    ajuster(braises, Math.max(0, Math.round(CONFIG.BRAISES || 0)), true);
    deplacer(poussieres, dt, t, dcx, dcy);
    deplacer(braises, dt, t, dcx, dcy);

    ctx.save();
    ctx.fillStyle = '#ebdcbe';                       // poussière : beige pâle
    for (const p of poussieres) {
      ctx.globalAlpha = 0.5 * (0.5 + 0.5 * Math.sin(t * p.vitesse + p.phase));
      ctx.beginPath(); ctx.arc(p.x, p.y, p.r, 0, 6.2832); ctx.fill();
    }
    ctx.globalCompositeOperation = 'lighter';        // braises : orange, additif
    ctx.fillStyle = '#ff9632';
    for (const p of braises) {
      const a = 0.3 + 0.6 * (0.5 + 0.5 * Math.sin(t * p.vitesse * 2 + p.phase));
      ctx.globalAlpha = a * 0.25;
      ctx.beginPath(); ctx.arc(p.x, p.y, p.r * 3, 0, 6.2832); ctx.fill();   // petit halo
      ctx.globalAlpha = a;
      ctx.beginPath(); ctx.arc(p.x, p.y, p.r, 0, 6.2832); ctx.fill();
    }
    ctx.restore();
  }

  // --- 4. Faisceaux de lumière ---
  // x, y : point de départ (en haut) ; largeur : en haut ; longueur ; angle : degrés, positif = penche vers la droite
  const FAISCEAUX = [
    { x: 950,  y: 2220, largeur: 110, longueur: 800,  angle: 12 },   // sous le plafond de la grande chambre
    { x: 1300, y: 2220, largeur: 110, longueur: 800,  angle: 12 },
    { x: 1950, y: 20,   largeur: 160, longueur: 1000, angle: 8 },    // dans le puits
    { x: 2050, y: 1300, largeur: 120, longueur: 700,  angle: -10 }
  ];

  // À appeler en coordonnées d'écran, après la lumière. Limité à l'intérieur de la grotte.
  function faisceaux(ctx, cam, room) {
    if (!CONFIG.FAISCEAUX || !room.chemin) return;
    const t = performance.now() / 1000;
    ctx.save();
    ctx.translate(-Math.round(cam.x), -Math.round(cam.y));
    ctx.clip(room.chemin, 'evenodd');
    ctx.globalCompositeOperation = 'lighter';
    FAISCEAUX.forEach((f, i) => {
      const portee = f.longueur + f.largeur * 2;     // on saute les faisceaux hors de l'écran
      if (f.x + portee < cam.x || f.x - portee > cam.x + L || f.y + f.longueur < cam.y || f.y > cam.y + H) return;
      const pulse = 0.85 + 0.15 * Math.sin(t * 0.8 + i * 1.7);
      ctx.save();
      ctx.translate(f.x, f.y);
      ctx.rotate(-f.angle * Math.PI / 180);
      for (const [echelle, force] of [[1, 1], [0.55, 0.7]]) {   // halo large + cœur plus étroit
        const d = ctx.createLinearGradient(0, 0, 0, f.longueur);
        const a = CONFIG.FAISCEAUX * pulse * force;
        d.addColorStop(0, 'rgba(255, 232, 185, ' + a + ')');
        d.addColorStop(1, 'rgba(255, 232, 185, 0)');
        ctx.fillStyle = d;
        const w0 = f.largeur * echelle / 2, w1 = f.largeur * echelle * 0.9;   // plus large en bas
        ctx.beginPath();
        ctx.moveTo(-w0, 0); ctx.lineTo(w0, 0); ctx.lineTo(w1, f.longueur); ctx.lineTo(-w1, f.longueur);
        ctx.closePath(); ctx.fill();
      }
      ctx.restore();
    });
    ctx.restore();
  }

  return { ombreContour, vignette, particules, faisceaux };
})();
