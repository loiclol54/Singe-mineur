// Décor : mur de fond, boisage de mine (2 couches), roche, bords de roche peints et objets.
// Les images sont dans assets/decor/. Si une image manque, une couleur de remplacement est utilisée :
// le jeu reste toujours jouable.

const Decor = (() => {
  const DOSSIER = 'assets/decor/';
  const ECHELLE_ROCHE = 0.625;    // carreau de roche (640 px) affiché à ~400 px

  // --- Chargement des images (null tant qu'elle n'est pas chargée, ou si elle manque)
  const images = {};
  // cle = true : retire le fond vert uni #00FF00 au chargement (inutile pour les images préparées par
  // outils/preparer_images.py, qui sont déjà transparentes)
  function charger(nom, cle) {
    const img = new Image();
    images[nom] = null;
    img.onload = () => { images[nom] = cle ? retirerVert(img) : img; motifRoche = null; motifs = {}; tuiles = {}; };
    img.onerror = () => { images[nom] = null; };
    img.src = DOSSIER + nom;
  }

  function retirerVert(img) {
    try {
      const c = document.createElement('canvas');
      c.width = img.naturalWidth; c.height = img.naturalHeight;
      const g = c.getContext('2d');
      g.drawImage(img, 0, 0);
      const d = g.getImageData(0, 0, c.width, c.height), p = d.data;
      for (let i = 0; i < p.length; i += 4) {
        const r = p[i], v = p[i + 1], b = p[i + 2];
        const exces = v - Math.max(r, b);            // à quel point le pixel est « vert »
        if (v > 120 && exces > 60) p[i + 3] = 0;      // vert pur : transparent
        else if (v > 90 && exces > 25) {              // bord : on adoucit et on retire le vert
          p[i + 3] = Math.round(p[i + 3] * (1 - (exces - 25) / 35));
          p[i + 1] = Math.max(r, b);
        }
      }
      g.putImageData(d, 0, 0);
      return c;
    } catch (e) { return img; }                       // si le navigateur refuse : image telle quelle
  }

  charger('fond_mur.png', false);
  charger('bois_planches.png', false);
  charger('roche.png', false);
  charger('bord_roche.png', false);
  charger('lanterne.png', false);
  charger('poutre.png', false);
  charger('rails.png', false);
  charger('wagonnet.png', false);
  charger('caisses.png', false);

  // --- Bords de roche peints : une bande qui suit tout le contour de la grotte, côté roche ---
  // La bande est dessinée comme un ruban : x le long du contour, y vers la roche (à l'opposé de la grotte).
  // Le contour est orienté avec la grotte à droite de la direction de marche ; la rotation retourne donc
  // automatiquement la bande au plafond et la tourne sur les murs.
  let segments = null;          // précalcul : un segment par couple de points consécutifs du contour
  let bandeCv = null, bandeProf = 0;   // bande remise à la bonne taille une fois pour toutes (dessin 1:1)

  function preparerSegments(room) {
    const pts = room.outline[0], n = pts.length;
    segments = [];
    let u = 0;                                   // position cumulée le long du contour (pour le motif)
    for (let i = 0; i < n; i++) {
      const [x0, y0] = pts[i], [x1, y1] = pts[(i + 1) % n];
      const dx = x1 - x0, dy = y1 - y0, len = Math.hypot(dx, dy);
      if (len < 0.01) continue;
      const mx = (x0 + x1) / 2, my = (y0 + y1) / 2;
      segments.push({
        x0, y0, tx: dx / len, ty: dy / len, len, u,
        dedans: mx >= 0 && mx <= room.width && my >= 0 && my <= room.height,   // jamais hors de la salle
        minx: Math.min(x0, x1), maxx: Math.max(x0, x1), miny: Math.min(y0, y1), maxy: Math.max(y0, y1)
      });
      u += len;
    }
  }

  function preparerBande(img) {
    const prof = Math.round(CONFIG.BORD_PROFONDEUR);
    if (bandeCv && bandeProf === prof) return;
    bandeProf = prof;
    bandeCv = document.createElement('canvas');
    bandeCv.width = Math.max(1, Math.round(img.width * prof / img.height)); bandeCv.height = prof;
    const g = bandeCv.getContext('2d');
    g.imageSmoothingQuality = 'high';
    g.drawImage(img, 0, 0, bandeCv.width, bandeCv.height);
  }

  // À appeler dans le repère du monde (avec le décalage de la caméra), après drawRoom.
  function dessinerBords(ctx, cam, room) {
    const img = images['bord_roche.png'];
    if (!img || !CONFIG.BORD_OPACITE || !room.outline || !room.outline[0]) return;   // sans l'image : rien
    if (!segments) preparerSegments(room);
    preparerBande(img);
    const W = bandeCv.width, H = bandeCv.height, dy = -CONFIG.BORD_DECALAGE;
    const marge = H + 20, g0x = cam.x - marge, g1x = cam.x + CONFIG.W + marge, g0y = cam.y - marge, g1y = cam.y + CONFIG.H + marge;
    ctx.save();
    ctx.globalAlpha = CONFIG.BORD_OPACITE;
    for (const g of segments) {
      if (!g.dedans || g.maxx < g0x || g.minx > g1x || g.maxy < g0y || g.miny > g1y) continue;   // visibles seulement
      ctx.save();
      ctx.transform(g.tx, g.ty, g.ty, -g.tx, g.x0, g.y0);      // x : le long du contour ; y : vers la roche
      const longueur = g.len + 2;                                 // 1 px de recouvrement de chaque côté : pas de fente
      let su = (g.u - 1) % W; if (su < 0) su += W;                // tranche du motif qui correspond à ce segment
      if (su + longueur <= W) ctx.drawImage(bandeCv, su, 0, longueur, H, -1, dy, longueur, H);
      else {                                                       // la tranche déborde de la fin du motif : on la coupe en deux
        const reste = W - su;
        ctx.drawImage(bandeCv, su, 0, reste, H, -1, dy, reste, H);
        ctx.drawImage(bandeCv, 0, 0, longueur - reste, H, -1 + reste, dy, longueur - reste, H);
      }
      ctx.restore();
    }
    ctx.restore();
  }

  // --- Objets de décor : { image, x, y, largeur, ancrage, lumiere, repetition }
  // x, y : position dans la salle (pixels) ; ancrage : quel point de l'image est placé en (x, y)
  // ('haut', 'bas' ou 'centre') ; lumiere : true = l'objet éclaire autour de lui ;
  // repetition : longueur sur laquelle l'objet est répété horizontalement (x = bord gauche) ;
  // balancement : angle max en degrés du balancement autour du point d'accroche (haut de l'objet),
  // multiplié par BALANCEMENT / 3 (config.js) : 0 dans la config = immobile.
  // L'ordre de la liste est l'ordre de dessin. Sol de la grande chambre : y ≈ 3185.
  // Étai : largeur 150 -> hauteur 280 (sommet à y = 2910) ; ses lanternes sont accrochées à sa traverse.
  const DECOR = [
    { image: 'rails.png',    x: 250,  y: 3190, largeur: 440, ancrage: 'bas', repetition: 2100 },
    { image: 'caisses.png',  x: 330,  y: 3190, largeur: 170, ancrage: 'bas' },
    { image: 'wagonnet.png', x: 1600, y: 3180, largeur: 200, ancrage: 'bas' },
    { image: 'poutre.png',   x: 700,  y: 3190, largeur: 150, ancrage: 'bas' },
    { image: 'poutre.png',   x: 1300, y: 3190, largeur: 150, ancrage: 'bas' },
    { image: 'poutre.png',   x: 1900, y: 3190, largeur: 150, ancrage: 'bas' },
    { image: 'poutre.png',   x: 2250, y: 3190, largeur: 150, ancrage: 'bas' },
    // lanternes accrochées aux étais
    { image: 'lanterne.png', x: 750,  y: 2930, largeur: 50, ancrage: 'haut', lumiere: true, balancement: 3 },
    { image: 'lanterne.png', x: 1350, y: 2930, largeur: 50, ancrage: 'haut', lumiere: true, balancement: 3 },
    { image: 'lanterne.png', x: 1950, y: 2930, largeur: 50, ancrage: 'haut', lumiere: true, balancement: 3 },
    { image: 'lanterne.png', x: 2300, y: 2930, largeur: 50, ancrage: 'haut', lumiere: true, balancement: 3 },
    // puits
    { image: 'lanterne.png', x: 1900, y: 1900, largeur: 50, ancrage: 'haut', lumiere: true, balancement: 3 },
    { image: 'lanterne.png', x: 1950, y: 1100, largeur: 50, ancrage: 'haut', lumiere: true, balancement: 3 },
    { image: 'lanterne.png', x: 1900, y: 400,  largeur: 50, ancrage: 'haut', lumiere: true, balancement: 3 }
  ];

  // dimensions à l'écran d'un objet (garde les proportions de l'image)
  function rectObjet(o) {
    const img = images[o.image];
    const h = img ? o.largeur * img.height / img.width : o.largeur;
    const y = o.ancrage === 'bas' ? o.y - h : o.ancrage === 'centre' ? o.y - h / 2 : o.y;
    return { x: o.x - o.largeur / 2, y, w: o.largeur, h };
  }

  // --- Roche : motif répété collé au monde
  let motifRoche = null;
  function dessinerRoche(ctx, cam) {
    const img = images['roche.png'];
    if (img && !motifRoche) {
      motifRoche = ctx.createPattern(img, 'repeat');
      if (motifRoche.setTransform) motifRoche.setTransform(new DOMMatrix().scale(ECHELLE_ROCHE));
    }
    ctx.fillStyle = img && motifRoche ? motifRoche : '#6b5236';
    ctx.fillRect(cam.x - 10, cam.y - 10, CONFIG.W + 20, CONFIG.H + 20);
  }

  // --- Mur de fond et boisage de mine : couches de profondeur en motifs répétés dans les deux sens ---
  // Tout est continu : un mur de roche froid, puis deux couches de boisage (poteaux, poutres, jambes de force)
  // fabriquées par code à partir d'une texture de bois. Chaque poteau traverse toute la hauteur de la tuile
  // et chaque poutre toute sa largeur : rien ne peut flotter, et les raccords sont parfaits.
  let motifs = {};     // motifs (CanvasPattern) en cache
  let tuiles = {};     // tuiles de boisage fabriquées (canvas), reconstruites quand la texture de bois arrive

  // Générateur pseudo-aléatoire à graine fixe : le même décor à chaque chargement.
  function aleatoire(graine) {
    let a = graine >>> 0;
    return () => {
      a = (a + 0x6D2B79F5) >>> 0;
      let t = Math.imul(a ^ (a >>> 15), a | 1);
      t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
  }

  // L × H : taille d'une cellule ; la tuile contient 2 × 2 cellules. teinte / force : couleur posée par-dessus le bois.
  // bois : échelle de départ de la texture de bois (ajustée pour que le grain se raccorde d'une tuile à l'autre).
  const BOISAGES = [
    { nom: 'boisage_1', L: 420, H: 340, poteau: 34, poutre: 28, teinte: '#2b3446', force: 0.8, bois: 0.4, graine: 11,
      parallaxe: () => CONFIG.PARALLAX_MILIEU_1, opacite: () => CONFIG.OPACITE_BOISAGE_1 },     // lointain, bleu-gris
    { nom: 'boisage_2', L: 640, H: 520, poteau: 56, poutre: 46, teinte: '#3a2c26', force: 0.6, bois: 0.5, graine: 23,
      parallaxe: () => CONFIG.PARALLAX_MILIEU_2, opacite: () => CONFIG.OPACITE_BOISAGE_2 }      // plus proche, brun sombre
  ];

  function fabriquerTuile(c) {
    const W = 2 * c.L, H = 2 * c.H;
    const cv = document.createElement('canvas'); cv.width = W; cv.height = H;
    const g = cv.getContext('2d');
    const bois = images['bois_planches.png'];
    const alea = aleatoire(c.graine);
    // le grain se raccorde d'une tuile à l'autre : un nombre ENTIER de motifs sur la hauteur (poteaux) et la largeur (poutres)
    const taille = bois ? bois.height : 512;
    const echV = H / Math.max(1, Math.round(H / (taille * c.bois))) / taille;
    const echH = W / Math.max(1, Math.round(W / (taille * c.bois))) / taille;
    const motifBois = (rotation, echelle) => {
      if (!bois) return '#5a4030';                                   // sans la texture : bois en couleur unie
      const m = g.createPattern(bois, 'repeat');
      if (m.setTransform) m.setTransform(new DOMMatrix().rotate(rotation).scale(echelle));
      return m;
    };
    const mV = motifBois(0, echV), mH = motifBois(90, echH), mG = motifBois(45, c.bois), mD = motifBois(-45, c.bois);
    const rect = (x, y, w, h) => { const p = new Path2D(); p.rect(x, y, w, h); return p; };
    const forme = (chemin, motif) => {                                 // bois + contour sombre
      g.fillStyle = motif; g.fill(chemin);
      g.lineWidth = 3; g.lineJoin = 'round'; g.strokeStyle = 'rgba(18, 10, 6, 0.9)'; g.stroke(chemin);
    };
    const yPoutre = j => j * c.H + 0.3 * c.H;                          // milieu de la poutre de la rangée j
    const xPoteau = i => i * c.L + c.L / 2;                            // milieu du poteau de la colonne i
    const k = Math.min(0.28 * c.L, 0.35 * c.H);                        // taille d'une jambe de force

    // 1) jambes de force (dessinées en premier : leurs extrémités sont cachées sous le poteau et la poutre)
    for (let j = 0; j < 2; j++) for (let i = 0; i < 2; i++) for (const cote of [-1, 1]) {
      if (alea() > 0.7) continue;                                      // tirage à graine fixe : certaines manquent, pour varier
      const bas = yPoutre(j) + c.poutre / 2;                           // dessous de la poutre
      const sx = xPoteau(i) + cote * (c.poteau / 2 - 2), sy = bas + k; // départ : contre le poteau, sous la poutre
      const ex = sx + cote * (k + 2), ey = bas - 2;                    // arrivée : dans la poutre (45°)
      const l = Math.hypot(ex - sx, ey - sy), nx = (ey - sy) / l * c.poutre * 0.4, ny = -(ex - sx) / l * c.poutre * 0.4;
      const p = new Path2D();
      p.moveTo(sx + nx, sy + ny); p.lineTo(sx - nx, sy - ny); p.lineTo(ex - nx, ey - ny); p.lineTo(ex + nx, ey + ny); p.closePath();
      forme(p, cote < 0 ? mG : mD);
    }
    // 2) poutres horizontales : traversent TOUTE la largeur de la tuile (les contours latéraux sortent de la tuile)
    for (let j = 0; j < 2; j++) {
      const y = yPoutre(j) - c.poutre / 2;
      forme(rect(-10, y, W + 20, c.poutre), mH);
      g.fillStyle = 'rgba(255, 225, 180, 0.22)'; g.fillRect(0, y + 3, W, 2);      // liseré clair sur le dessus
    }
    // 3) poteaux verticaux : traversent TOUTE la hauteur de la tuile
    for (let i = 0; i < 2; i++) {
      const x = xPoteau(i) - c.poteau / 2;
      forme(rect(x, -10, c.poteau, H + 20), mV);
      g.fillStyle = 'rgba(255, 225, 180, 0.22)'; g.fillRect(x + 3, 0, 2, H);       // liseré clair sur le côté gauche
    }
    // 4) bandes de fer sur les poteaux (sous la poutre et les jambes de force)
    for (let j = 0; j < 2; j++) for (let i = 0; i < 2; i++) {
      const n = 1 + (alea() > 0.5 ? 1 : 0);
      for (let b = 0; b < n; b++) {
        const y = j * c.H + (0.75 + 0.2 * (n === 1 ? alea() : b * 0.5 + alea() * 0.1)) * c.H - 12;
        forme(rect(xPoteau(i) - c.poteau / 2 - 3, y, c.poteau + 6, 12), '#2a2a30');
        g.fillStyle = 'rgba(255, 255, 255, 0.15)'; g.fillRect(xPoteau(i) - c.poteau / 2 - 1, y + 2, c.poteau + 2, 1);
      }
    }
    // 5) teinte par-dessus (uniquement là où il y a du bois)
    g.save();
    g.globalCompositeOperation = 'source-atop'; g.globalAlpha = c.force; g.fillStyle = c.teinte; g.fillRect(0, 0, W, H);
    g.restore();
    return cv;
  }

  // À appeler dans le repère du monde, à l'intérieur de la grotte.
  function dessinerBoisages(ctx, cam) {
    if (!CONFIG.OPACITE_MILIEU) return;
    const rx = Math.round(cam.x), ry = Math.round(cam.y);
    for (const c of BOISAGES) {
      const opacite = CONFIG.OPACITE_MILIEU * c.opacite();
      if (!opacite) continue;
      const tuile = tuiles[c.nom] || (tuiles[c.nom] = fabriquerTuile(c));
      const motif = motifs[c.nom] || (motifs[c.nom] = ctx.createPattern(tuile, 'repeat'));
      const p = c.parallaxe();
      // le motif est posé pour que sa position à l'écran se décale de p × le mouvement de la caméra
      motif.setTransform(new DOMMatrix().translate(Math.round(rx * (1 - p)), Math.round(ry * (1 - p))));
      ctx.save();
      ctx.globalAlpha = opacite;
      ctx.fillStyle = motif;
      ctx.fillRect(rx - 10, ry - 10, CONFIG.W + 20, CONFIG.H + 20);
      ctx.restore();
    }
  }

  // Mur de fond (motif répété, parallaxe PARALLAX_FOND), puis boisage 1, puis boisage 2.
  // Sans la texture : dégradé sombre. Appelée par drawRoom (room.js), à l'intérieur du contour de la grotte.
  function dessinerFond(ctx, cam, room) {
    const img = images['fond_mur.png'];
    const rx = Math.round(cam.x), ry = Math.round(cam.y);
    if (img) {
      const p = CONFIG.PARALLAX_FOND;
      const motif = motifs['fond_mur'] || (motifs['fond_mur'] = ctx.createPattern(img, 'repeat'));
      motif.setTransform(new DOMMatrix().translate(Math.round(rx * (1 - p)), Math.round(ry * (1 - p))));
      ctx.fillStyle = motif;
      ctx.fillRect(rx - 10, ry - 10, CONFIG.W + 20, CONFIG.H + 20);
    } else {
      const g = ctx.createLinearGradient(0, cam.y, 0, cam.y + CONFIG.H);
      g.addColorStop(0, '#15151d'); g.addColorStop(1, '#241b16');
      ctx.fillStyle = g;
      ctx.fillRect(cam.x - 10, cam.y - 10, CONFIG.W + 20, CONFIG.H + 20);
    }
    dessinerBoisages(ctx, cam);
  }

  // --- Objets de décor (lanternes, étais, ...). Dessinés en coordonnées du monde.
  function dessinerObjets(ctx, cam) {
    for (const o of DECOR) {
      const r = rectObjet(o);
      const img = images[o.image];
      if (o.repetition) {            // répété horizontalement à partir du bord gauche x
        if (!img) continue;
        for (let dx = 0; dx < o.repetition; dx += o.largeur) {
          const x = o.x + dx;
          if (x > cam.x + CONFIG.W || x + o.largeur < cam.x || r.y > cam.y + CONFIG.H || r.y + r.h < cam.y) continue;
          ctx.drawImage(img, x, r.y, o.largeur, r.h);
        }
        continue;
      }
      if (r.x > cam.x + CONFIG.W || r.x + r.w < cam.x || r.y > cam.y + CONFIG.H || r.y + r.h < cam.y) continue;
      if (img) {
        const amp = (o.balancement || 0) * CONFIG.BALANCEMENT / 3;
        if (amp) {   // balancement : période ≈ 3,5 s, déphasage différent pour chaque lanterne
          const angle = amp * Math.sin(2 * Math.PI * performance.now() / 3500 + o.x * 0.013 + o.y * 0.002);
          ctx.save(); ctx.translate(o.x, r.y); ctx.rotate(angle * Math.PI / 180);
          ctx.drawImage(img, -r.w / 2, 0, r.w, r.h);
          ctx.restore();
        } else ctx.drawImage(img, r.x, r.y, r.w, r.h);
      } else { // remplacement : petit cercle jaune
        ctx.fillStyle = '#ffcf5a'; ctx.strokeStyle = '#7a5a1a'; ctx.lineWidth = 3;
        ctx.beginPath(); ctx.arc(o.x, r.y + r.h / 2, o.largeur / 4, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
      }
    }
  }

  // positions des lumières des objets (pour lumiere.js)
  function lumieres() {
    return DECOR.filter(o => o.lumiere).map(o => {
      const r = rectObjet(o);
      return { x: o.x, y: r.y + r.h * 0.55 };
    });
  }

  return { images, DECOR, dessinerRoche, dessinerFond, dessinerObjets, dessinerBords, lumieres, tuileBoisage: nom => tuiles[nom] || null };
})();
