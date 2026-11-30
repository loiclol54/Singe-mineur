// Décor : mur de fond, boisage de mine, couches de profondeur (silhouettes ancrées au sol et au plafond), roche, bords de roche peints et objets.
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
    img.onload = () => { images[nom] = cle ? retirerVert(img) : img; motifRoche = null; motifs = {}; tuiles = {}; spritesForet = {}; };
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
  charger('plateforme.png', false);
  for (const nom of ['paroi_puits_1', 'paroi_puits_2', 'paroi_puits_3', 'eau_puits']) charger(nom + '.png', false);
  for (const nom of ['couche_lointaine_sol', 'couche_lointaine_plafond', 'couche_moyenne_sol', 'couche_moyenne_plafond']) charger(nom + '.png', false);
  charger('roche.png', false);
  charger('bord_roche.png', false);
  charger('lanterne.png', false);
  charger('poutre.png', false);
  charger('rails.png', false);
  charger('wagonnet.png', false);
  charger('caisses.png', false);
  // images de la forêt (salle 2) ; bord_foret et fond_foret serviront au dégradé mine → forêt (étape 3c)
  for (const nom of ['bord_foret', 'fond_foret', 'etai_envahi', 'racines_plafond', 'racines_sol', 'champignons', 'fougeres', 'rails_envahis', 'lanterne_mousse', 'arbres_lointains', 'arbres_proches', 'feuillage_haut', 'buissons', 'arbre_isole']) charger(nom + '.png', false);

  // --- Bords de roche peints : une bande qui suit tout le contour de la grotte, côté roche ---
  // La bande est dessinée comme un ruban : x le long du contour, y vers la roche (à l'opposé de la grotte).
  // Le contour est orienté avec la grotte à droite de la direction de marche ; la rotation retourne donc
  // automatiquement la bande au plafond et la tourne sur les murs.
  let segments = null;          // précalcul : un segment par couple de points consécutifs du contour
  let segmentsSalle = null;     // salle pour laquelle `segments` a été calculé (refait quand la salle change)
  let bandeCv = null, bandeProf = 0;   // bande remise à la bonne taille une fois pour toutes (dessin 1:1)

  // Les segments consécutifs presque alignés sont regroupés en une seule tranche (moins d'appels de dessin) :
  // écart d'angle < ANGLE_GROUPE par rapport au premier segment du groupe, longueur cumulée <= LONGUEUR_GROUPE.
  const ANGLE_GROUPE = 3 * Math.PI / 180, LONGUEUR_GROUPE = 64;
  function preparerSegments(room) {
    const pts = room.outline[0], n = pts.length;
    const unitaires = [];
    let u = 0;                                   // position cumulée le long du contour (pour le motif)
    for (let i = 0; i < n; i++) {
      const [x0, y0] = pts[i], [x1, y1] = pts[(i + 1) % n];
      const dx = x1 - x0, dy = y1 - y0, len = Math.hypot(dx, dy);
      if (len < 0.01) continue;
      const mx = (x0 + x1) / 2, my = (y0 + y1) / 2;
      unitaires.push({
        x0, y0, x1, y1, tx: dx / len, ty: dy / len, len, u,
        dedans: mx >= 0 && mx <= room.width && my >= 0 && my <= room.height   // jamais hors de la salle
      });
      u += len;
    }
    segments = [];
    let groupe = null, premier = null;
    const fermer = () => {
      if (!groupe) return;
      const dx = groupe.x1 - groupe.x0, dy = groupe.y1 - groupe.y0, len = Math.hypot(dx, dy);
      groupe.tx = dx / len; groupe.ty = dy / len; groupe.len = len;       // direction de la corde du groupe
      segments.push(groupe); groupe = null;
    };
    for (const g of unitaires) {
      if (groupe && g.dedans === groupe.dedans && groupe.len + g.len <= LONGUEUR_GROUPE &&
          Math.acos(Math.max(-1, Math.min(1, g.tx * premier.tx + g.ty * premier.ty))) < ANGLE_GROUPE) {
        groupe.x1 = g.x1; groupe.y1 = g.y1; groupe.len += g.len;
        groupe.minx = Math.min(groupe.minx, g.x0, g.x1); groupe.maxx = Math.max(groupe.maxx, g.x0, g.x1);
        groupe.miny = Math.min(groupe.miny, g.y0, g.y1); groupe.maxy = Math.max(groupe.maxy, g.y0, g.y1);
      } else {
        fermer();
        premier = g;
        groupe = { x0: g.x0, y0: g.y0, x1: g.x1, y1: g.y1, tx: g.tx, ty: g.ty, len: g.len, u: g.u, dedans: g.dedans,
                   minx: Math.min(g.x0, g.x1), maxx: Math.max(g.x0, g.x1), miny: Math.min(g.y0, g.y1), maxy: Math.max(g.y0, g.y1) };
      }
    }
    fermer();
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

  // Bande du bord de forêt : même échelle que celle de la roche (mêmes px de salle par px d'image), donc sa hauteur suit celle de l'image.
  let bandeForetCv = null, bandeForetCle = '';
  function preparerBandeForet(img, imgRoche) {
    const prof = Math.round(CONFIG.BORD_PROFONDEUR), cle = prof + '|' + img.width + '|' + imgRoche.height;
    if (bandeForetCv && bandeForetCle === cle) return;
    bandeForetCle = cle;
    const k = prof / imgRoche.height;
    bandeForetCv = document.createElement('canvas');
    bandeForetCv.width = Math.max(1, Math.round(img.width * k)); bandeForetCv.height = Math.max(1, Math.round(img.height * k));
    const g = bandeForetCv.getContext('2d');
    g.imageSmoothingQuality = 'high';
    g.drawImage(img, 0, 0, bandeForetCv.width, bandeForetCv.height);
  }

  // Dégradé mine → forêt de la salle 2 : { x0, x1 } (null pour la salle 1 ou si FORET_DEGRADE = 0)
  function degrade(room) {
    return room && room.numero === 2 && CONFIG.FORET_DEGRADE ? { x0: CONFIG.FORET_X0, x1: CONFIG.FORET_X1 } : null;
  }

  // À appeler dans le repère du monde (avec le décalage de la caméra), après drawRoom.
  // Dans la salle 2, chaque segment du contour mélange le bord de roche et le bord de forêt selon sa position (dégradé).
  function dessinerBords(ctx, cam, room) {
    const img = images['bord_roche.png'];
    if (!img || !CONFIG.BORD_OPACITE || !room.outline || !room.outline[0]) return;   // sans l'image : rien
    if (!segments || segmentsSalle !== room) { preparerSegments(room); segmentsSalle = room; }
    preparerBande(img);
    const deg = degrade(room), imgForet = deg ? images['bord_foret.png'] : null;
    if (imgForet) preparerBandeForet(imgForet, img);
    const foret = imgForet ? bandeForetCv : null;
    const dy = -CONFIG.BORD_DECALAGE;
    const marge = Math.max(bandeCv.height, foret ? foret.height : 0) + 20, g0x = cam.x - marge, g1x = cam.x + CONFIG.W + marge, g0y = cam.y - marge, g1y = cam.y + CONFIG.H + marge;
    const m = ctx.getTransform();                              // repère de départ (décalage de la caméra), restauré à la fin
    ctx.save();
    for (const g of segments) {
      if (!g.dedans || g.maxx < g0x || g.minx > g1x || g.maxy < g0y || g.miny > g1y) continue;   // visibles seulement
      // même repère que transform(tx, ty, ty, -tx, x0, y0) : x le long du contour ; y vers la roche (sans save/restore)
      ctx.setTransform(m.a * g.tx + m.c * g.ty, m.b * g.tx + m.d * g.ty, m.a * g.ty - m.c * g.tx, m.b * g.ty - m.d * g.tx,
                       m.a * g.x0 + m.c * g.y0 + m.e, m.b * g.x0 + m.d * g.y0 + m.f);
      const longueur = g.len + 2;                                 // 1 px de recouvrement de chaque côté : pas de fente
      // part de forêt (0 = roche de mine, 1 = forêt) selon la position du segment ; toujours 0 dans la salle 1
      const t = foret ? Math.min(1, Math.max(0, ((g.x0 + g.x1) / 2 - deg.x0) / (deg.x1 - deg.x0))) : 0;
      const poser = (bande, alpha) => {
        ctx.globalAlpha = alpha;
        const W = bande.width, H = bande.height;
        let su = (g.u - 1) % W; if (su < 0) su += W;              // tranche du motif qui correspond à ce segment
        if (su + longueur <= W) ctx.drawImage(bande, su, 0, longueur, H, -1, dy, longueur, H);
        else {                                                     // la tranche déborde de la fin du motif : on la coupe en deux
          const reste = W - su;
          ctx.drawImage(bande, su, 0, reste, H, -1, dy, reste, H);
          ctx.drawImage(bande, 0, 0, longueur - reste, H, -1 + reste, dy, longueur - reste, H);
        }
      };
      if (t < 1) poser(bandeCv, CONFIG.BORD_OPACITE * (1 - t));
      if (t > 0) poser(foret, CONFIG.BORD_OPACITE * t);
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
    // étais d'abord : ils sont un plan DERRIÈRE les rails
    { id: 'poutre-1', image: 'poutre.png',   x: 700,  y: 3190, largeur: 150, ancrage: 'bas' },
    { id: 'poutre-2', image: 'poutre.png',   x: 1300, y: 3190, largeur: 150, ancrage: 'bas' },
    { id: 'poutre-3', image: 'poutre.png',   x: 1900, y: 3190, largeur: 150, ancrage: 'bas' },
    { id: 'rails-1', image: 'rails.png',    x: 250,  y: 3190, largeur: 160, ancrage: 'bas', repetition: 2100 },
    { id: 'caisses-1', image: 'caisses.png',  x: 330,  y: 3190, largeur: 170, ancrage: 'bas' },
    { id: 'wagonnet-1', image: 'wagonnet.png', x: 1600, y: 3178, largeur: 100, ancrage: 'bas' },
    // lanternes accrochées aux étais
    { id: 'lanterne-1', image: 'lanterne.png', x: 750,  y: 2930, largeur: 50, ancrage: 'haut', lumiere: true, balancement: 3 },
    { id: 'lanterne-2', image: 'lanterne.png', x: 1350, y: 2930, largeur: 50, ancrage: 'haut', lumiere: true, balancement: 3 },
    { id: 'lanterne-3', image: 'lanterne.png', x: 1950, y: 2930, largeur: 50, ancrage: 'haut', lumiere: true, balancement: 3 },
    // puits
    { id: 'lanterne-puits-1', image: 'lanterne.png', x: 1900, y: 1900, largeur: 50, ancrage: 'haut', lumiere: true, balancement: 3 },
    { id: 'lanterne-puits-2', image: 'lanterne.png', x: 1950, y: 1100, largeur: 50, ancrage: 'haut', lumiere: true, balancement: 3 },
    { id: 'lanterne-puits-3', image: 'lanterne.png', x: 1900, y: 400,  largeur: 50, ancrage: 'haut', lumiere: true, balancement: 3 }
  ];

  // dimensions à l'écran d'un objet (garde les proportions de l'image)
  function rectObjet(o) {
    const img = images[o.image];
    const h = img ? o.largeur * img.height / img.width : o.largeur;
    const y = o.ancrage === 'bas' ? o.y - h : o.ancrage === 'centre' ? o.y - h / 2 : o.y;
    return { x: o.x - o.largeur / 2, y, w: o.largeur, h };
  }

  // --- Roche : motif répété collé au monde
  // La tuile est mise une seule fois à sa taille finale (640 × ECHELLE_ROCHE) : le motif est ensuite posé à l'échelle 1.
  let motifRoche = null;
  function dessinerRoche(ctx, cam) {
    const img = images['roche.png'];
    if (img && !motifRoche) {
      const t = document.createElement('canvas');
      t.width = Math.round(img.width * ECHELLE_ROCHE); t.height = Math.round(img.height * ECHELLE_ROCHE);
      const g = t.getContext('2d');
      g.imageSmoothingQuality = 'high';
      g.drawImage(img, 0, 0, t.width, t.height);
      motifRoche = ctx.createPattern(t, 'repeat');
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

  // --- Réglages du style peint du boisage (en pixels, à l'échelle de la tuile) ---
  const CONTOUR = 4;                        // épaisseur du contour sombre
  const CONTOUR_COULEUR = 'rgba(20, 10, 5, 0.95)';   // brun très sombre
  const TREMBLE = 1.5;                      // tremblé des bords (±px), périodique sur la tuile
  const OMBRE_DECALAGE = 8, OMBRE_FLOU = 8, OMBRE_FORCE = 0.25;   // ombre portée douce sur le mur
  const LUMIERE_PEINTE = 'rgba(255, 230, 180, 0.22)', OMBRE_PEINTE = 'rgba(0, 0, 0, 0.38)';   // dégradé de volume

  // L × H : taille d'une cellule ; la tuile contient 2 × 2 cellules. teinte / force : couleur posée par-dessus le bois
  // (légère pour que le grain reste visible). brume : voile clair ajouté par-dessus (perspective atmosphérique).
  // bois : échelle de départ de la texture de bois (ajustée pour que le grain se raccorde d'une tuile à l'autre).
  const BOISAGES = [
    { nom: 'boisage_1', L: 420, H: 340, poteau: 34, poutre: 28, teinte: '#2b3446', force: 0.5, brume: 0.12, bois: 0.4, graine: 11,
      parallaxe: () => CONFIG.PARALLAX_MILIEU_1, opacite: () => CONFIG.OPACITE_BOISAGE_1 },     // lointain, bleu-gris, plus clair
    { nom: 'boisage_2', L: 640, H: 520, poteau: 56, poutre: 46, teinte: '#3a2c26', force: 0.35, brume: 0, bois: 0.5, graine: 23,
      parallaxe: () => CONFIG.PARALLAX_MILIEU_2, opacite: () => CONFIG.OPACITE_BOISAGE_2 }      // plus proche, brun sombre
  ];

  function fabriquerTuile(c) {
    const W = 2 * c.L, H = 2 * c.H;
    const cv = document.createElement('canvas'); cv.width = W; cv.height = H;
    const g = cv.getContext('2d');
    const bois = images['bois_planches.png'];
    const alea = aleatoire(c.graine);
    const reel = (a, b) => a + (b - a) * alea();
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
    const yPoutre = j => j * c.H + 0.3 * c.H;                          // milieu de la poutre de la rangée j
    const xPoteau = i => i * c.L + c.L / 2;                            // milieu du poteau de la colonne i
    const k = Math.min(0.28 * c.L, 0.35 * c.H);                        // taille d'une jambe de force
    const EXTRA = 40;                                                  // les pièces dépassent de la tuile : contours et ombres hors tuile

    // Tremblé PÉRIODIQUE sur `longueur` (nombre entier de cycles) : les bords se raccordent d'une tuile à l'autre.
    const tremblement = longueur => {
      const harm = [[5, 0.5], [11, 0.3], [23, 0.2]].map(([n, p]) => [n + Math.floor(alea() * 4), alea() * 6.2832, p]);
      return t => TREMBLE * harm.reduce((s, [n, ph, p]) => s + p * Math.sin(6.2832 * n * t / longueur + ph), 0);
    };
    // pièces : { chemin, motif, degrade: [x0, y0, x1, y1] }
    const pieces = { jambes: [], poutres: [], poteaux: [] };
    const poteau = i => {                                              // bords gauche et droit qui tremblent sur toute la hauteur
      const x0 = xPoteau(i) - c.poteau / 2, fg = tremblement(H), fd = tremblement(H), p = new Path2D();
      for (let y = -EXTRA; y <= H + EXTRA; y += 8) p[y === -EXTRA ? 'moveTo' : 'lineTo'](x0 + fg(y), y);
      for (let y = H + EXTRA; y >= -EXTRA; y -= 8) p.lineTo(x0 + c.poteau + fd(y), y);
      p.closePath();
      return { chemin: p, motif: mV, degrade: [x0, 0, x0 + c.poteau, 0] };
    };
    const poutre = j => {                                              // bords haut et bas qui tremblent sur toute la largeur
      const y0 = yPoutre(j) - c.poutre / 2, fh = tremblement(W), fb = tremblement(W), p = new Path2D();
      for (let x = -EXTRA; x <= W + EXTRA; x += 8) p[x === -EXTRA ? 'moveTo' : 'lineTo'](x, y0 + fh(x));
      for (let x = W + EXTRA; x >= -EXTRA; x -= 8) p.lineTo(x, y0 + c.poutre + fb(x));
      p.closePath();
      return { chemin: p, motif: mH, degrade: [0, y0, 0, y0 + c.poutre], y0 };
    };
    for (let i = 0; i < 2; i++) pieces.poteaux.push(poteau(i));
    for (let j = 0; j < 2; j++) pieces.poutres.push(poutre(j));
    // jambes de force : présentes ou non selon un tirage à graine fixe ; contour légèrement irrégulier
    for (let j = 0; j < 2; j++) for (let i = 0; i < 2; i++) for (const cote of [-1, 1]) {
      if (alea() > 0.7) continue;
      const bas = yPoutre(j) + c.poutre / 2;                           // dessous de la poutre
      const sx = xPoteau(i) + cote * (c.poteau / 2 - 2), sy = bas + k; // départ : contre le poteau, sous la poutre
      const ex = sx + cote * (k + 2), ey = bas - 2;                    // arrivée : dans la poutre (45°)
      const l = Math.hypot(ex - sx, ey - sy), ep = c.poutre * 0.4, nx = (ey - sy) / l * ep, ny = -(ex - sx) / l * ep;
      const sommets = [[sx + nx, sy + ny], [ex + nx, ey + ny], [ex - nx, ey - ny], [sx - nx, sy - ny]], p = new Path2D();
      let premier = true;
      for (let v = 0; v < 4; v++) {                                    // chaque côté est coupé en tronçons de ~18 px, légèrement déplacés
        const [ax, ay] = sommets[v], [bx, by] = sommets[(v + 1) % 4], n = Math.max(1, Math.round(Math.hypot(bx - ax, by - ay) / 18));
        for (let m = 0; m < n; m++) {
          const t = m / n, jx = reel(-1.2, 1.2), jy = reel(-1.2, 1.2);
          if (premier) { p.moveTo(ax + (bx - ax) * t + jx, ay + (by - ay) * t + jy); premier = false; }
          else p.lineTo(ax + (bx - ax) * t + jx, ay + (by - ay) * t + jy);
        }
      }
      p.closePath();
      pieces.jambes.push({ chemin: p, motif: cote < 0 ? mG : mD, degrade: [sx - nx, sy - ny, sx + nx, sy + ny] });
    }
    const forme = piece => {                                           // bois + volume peint + contour sombre
      g.fillStyle = piece.motif; g.fill(piece.chemin);
      g.save(); g.clip(piece.chemin);
      const [x0, y0, x1, y1] = piece.degrade, d = g.createLinearGradient(x0, y0, x1, y1);
      d.addColorStop(0, LUMIERE_PEINTE); d.addColorStop(0.45, 'rgba(255, 230, 180, 0)'); d.addColorStop(1, OMBRE_PEINTE);
      g.fillStyle = d; g.fillRect(-EXTRA, -EXTRA, W + 2 * EXTRA, H + 2 * EXTRA);
      g.restore();
      g.lineWidth = CONTOUR; g.lineJoin = 'round'; g.strokeStyle = CONTOUR_COULEUR; g.stroke(piece.chemin);
    };
    const toutes = [].concat(pieces.jambes, pieces.poutres, pieces.poteaux);

    // 0) ombre portée douce sur le mur : seule l'ombre est dessinée (les formes sont tracées hors de la tuile)
    g.save();
    const DECAL = 10000;
    g.shadowColor = 'rgba(0, 0, 0, ' + OMBRE_FORCE + ')'; g.shadowBlur = OMBRE_FLOU;
    g.shadowOffsetX = OMBRE_DECALAGE + DECAL; g.shadowOffsetY = OMBRE_DECALAGE;
    g.translate(-DECAL, 0); g.fillStyle = '#000';
    for (const piece of toutes) g.fill(piece.chemin);
    g.restore();
    // 1) jambes de force (extrémités cachées sous le poteau et la poutre), 2) poutres
    for (const piece of pieces.jambes) forme(piece);
    for (const piece of pieces.poutres) forme(piece);
    // 3) mousse jaune-verte sur le dessus de certaines poutres (posée sur le bord supérieur : attachée)
    for (let j = 0; j < 2; j++) {
      const y = yPoutre(j) - c.poutre / 2 + 2, n = 2 + Math.floor(alea() * 3);
      for (let m = 0; m < n; m++) {
        const x = reel(40, W - 40), lames = 5 + Math.floor(alea() * 3), haut = reel(0.4, 0.8) * c.poutre, large = reel(0.9, 1.4) * c.poutre;
        const p = new Path2D(); p.moveTo(x - large / 2, y);
        for (let b = 0; b < lames; b++) {
          const bx = x - large / 2 + (b + 0.5) * large / lames, h = haut * reel(0.5, 1), dx = reel(-3, 3);
          p.lineTo(bx - large / lames / 2, y); p.lineTo(bx + dx, y - h); p.lineTo(bx + large / lames / 2, y);
        }
        p.lineTo(x + large / 2, y); p.closePath();
        g.fillStyle = alea() > 0.5 ? '#8c8a28' : '#a09a30'; g.fill(p);
        g.lineWidth = 2; g.lineJoin = 'round'; g.strokeStyle = 'rgba(40, 30, 6, 0.85)'; g.stroke(p);
      }
    }
    // 4) chaînes qui pendent du dessous de certaines poutres : 3 à 6 maillons, loin des poteaux, des jambes de force et des bords
    for (let j = 0; j < 2; j++) for (let i = 0; i < 2; i++) {
      const libre = [];                                                // zones libres de la cellule (i, j) le long de la poutre
      const gauche = [Math.max(i * c.L + 20, 20), xPoteau(i) - c.poteau / 2 - k - 12], droite = [xPoteau(i) + c.poteau / 2 + k + 12, Math.min((i + 1) * c.L - 20, W - 20)];
      if (gauche[1] - gauche[0] > 12) libre.push(gauche);
      if (droite[1] - droite[0] > 12) libre.push(droite);
      const nb = Math.min(libre.length, alea() > 0.4 ? (alea() > 0.5 ? 2 : 1) : 0);
      for (let m = 0; m < nb; m++) {
        const [a0, a1] = libre[m], x = reel(a0 + 6, a1 - 6), maillons = 3 + Math.floor(alea() * 4), pas = 20;
        let y = yPoutre(j) + c.poutre / 2 - 3;                         // départ : dans la poutre
        for (let n = 0; n < maillons; n++) {
          const large = n % 2 === 0 ? 5.5 : 2.6, p = new Path2D();     // maillons de face et de profil en alternance
          p.ellipse(x, y + 9, large, 10, 0, 0, 6.2832);
          g.fillStyle = '#6a5a48'; g.fill(p);
          g.lineWidth = 2.2; g.strokeStyle = 'rgba(25, 15, 8, 0.95)'; g.stroke(p);
          y += pas - 4;
        }
      }
    }
    // 5) poteaux verticaux (devant les poutres)
    for (const piece of pieces.poteaux) forme(piece);
    // 6) plaques de fer rouillé à rivets aux croisements poteau/poutre, comme sur les étais du jeu
    for (let j = 0; j < 2; j++) for (let i = 0; i < 2; i++) {
      const cx = xPoteau(i), cy = yPoutre(j), w = c.poteau * 1.5, h = c.poutre * 1.4;
      const p = new Path2D(); p.roundRect ? p.roundRect(cx - w / 2, cy - h / 2, w, h, 4) : p.rect(cx - w / 2, cy - h / 2, w, h);
      const d = g.createLinearGradient(cx - w / 2, cy - h / 2, cx + w / 2, cy + h / 2);
      d.addColorStop(0, '#9a6a3c'); d.addColorStop(0.5, '#6e5640'); d.addColorStop(1, '#4e4a4c');   // rouille brun-orangé puis fer gris
      g.fillStyle = d; g.fill(p); g.lineWidth = 3; g.strokeStyle = CONTOUR_COULEUR; g.lineJoin = 'round'; g.stroke(p);
      for (const dx of [-0.32, 0, 0.32]) {                            // 3 rivets
        g.beginPath(); g.arc(cx + dx * w, cy, Math.max(2.5, c.poutre * 0.1), 0, 6.2832);
        g.fillStyle = '#b08858'; g.fill(); g.lineWidth = 1.5; g.strokeStyle = CONTOUR_COULEUR; g.stroke();
      }
    }
    // 7) une bande de fer sur certains poteaux (sous la poutre et les jambes de force)
    for (let j = 0; j < 2; j++) for (let i = 0; i < 2; i++) {
      if (alea() > 0.6) continue;
      const y = j * c.H + (0.75 + 0.2 * alea()) * c.H - 12, bx = xPoteau(i) - c.poteau / 2 - 3;
      const p = new Path2D(); p.rect(bx, y, c.poteau + 6, 12);
      g.fillStyle = '#4a4440'; g.fill(p); g.lineWidth = 3; g.strokeStyle = CONTOUR_COULEUR; g.stroke(p);
      g.fillStyle = 'rgba(255, 255, 255, 0.15)'; g.fillRect(bx + 2, y + 2, c.poteau + 2, 1);
    }
    // 8) teinte par-dessus (uniquement là où il y a du bois), puis voile clair de brume pour les couches lointaines
    g.save();
    g.globalCompositeOperation = 'source-atop';
    g.globalAlpha = c.force; g.fillStyle = c.teinte; g.fillRect(0, 0, W, H);
    if (c.brume) { g.globalAlpha = c.brume; g.fillStyle = '#8c9bb5'; g.fillRect(0, 0, W, H); }
    g.restore();
    return cv;
  }

  // Tuile du mur de fond : la roche peinte de la salle (roche.png), réduite et teintée froid, répétée 2 × 2, puis la brume
  // (fond_mur.png) fusionnée par-dessus à l'opacité OPACITE_BRUME (fabriquée une seule fois, refaite si l'opacité change).
  const MUR_ECHELLE = 0.5, MUR_TEINTE = '#2a3347', MUR_TEINTE_FORCE = 0.75, MUR_ASSOMBRI = 0.2;
  let murOpaciteBrume = null;
  function fabriquerMur() {
    const roche = images['roche.png'];
    if (!roche) return null;
    const cv = document.createElement('canvas');
    cv.width = cv.height = Math.round(roche.width * MUR_ECHELLE);
    const g = cv.getContext('2d');
    g.imageSmoothingQuality = 'high';
    g.drawImage(roche, 0, 0, cv.width, cv.height);
    g.globalCompositeOperation = 'source-atop';
    g.globalAlpha = MUR_TEINTE_FORCE; g.fillStyle = MUR_TEINTE; g.fillRect(0, 0, cv.width, cv.height);
    g.globalAlpha = MUR_ASSOMBRI; g.fillStyle = '#000'; g.fillRect(0, 0, cv.width, cv.height);
    const brume = images['fond_mur.png'];
    murOpaciteBrume = CONFIG.OPACITE_BRUME;
    if (!brume) return cv;
    const t = document.createElement('canvas');                       // 2 × 2 répétitions de la roche + la brume à 2 × la taille
    t.width = t.height = cv.width * 2;
    const h = t.getContext('2d');
    h.imageSmoothingQuality = 'high';
    for (let i = 0; i < 2; i++) for (let j = 0; j < 2; j++) h.drawImage(cv, i * cv.width, j * cv.width);
    h.globalAlpha = murOpaciteBrume;
    h.drawImage(brume, 0, 0, t.width, t.height);
    return t;
  }

  // À appeler dans le repère du monde, à l'intérieur de la grotte.
  function dessinerBoisage(ctx, cam, c) {
    const opacite = CONFIG.OPACITE_MILIEU * c.opacite();
    if (!opacite) return;
    const rx = Math.round(cam.x), ry = Math.round(cam.y);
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

  // --- Couches de profondeur (technique Hollow Knight) : bandes de roche peintes ANCRÉES au sol ou au plafond ---
  // Chaque bande est une image répétée à l'horizontale, posée sur le sol (ou sous le plafond) réel de la salle. L'image
  // est prolongée de EXTRUSION_COUCHE px sous le sol (ou au-dessus du plafond) par outils/preparer_images.py : la masse de
  // roche continue sous le sol, donc aucune fente n'apparaît quand la caméra bouge et que la parallaxe décale la couche.
  const EXTRUSION_COUCHE = 400;    // même valeur que EXTRUSION dans outils/preparer_images.py
  const EXTRUSION_IGNOREE = 140;   // px du prolongement (les plus éloignés de la surface) qu'on ne dessine pas
  const TRANCHE = 32;              // la bande est dessinée en tranches verticales de 32 px (pour le fondu des extrémités)
  const FONDU_EXTREMITE = 150;     // largeur du fondu aux extrémités des bandes qui ne finissent pas contre un mur
  // Une bande n'est alignée avec le vrai sol (ou plafond) qu'à sa caméra de référence. Quand la caméra s'en éloigne, la parallaxe la
  // décale : elle disparaît donc en fondu au-delà de TOLERANCE_VERTICALE px de décalage (totalement à TOLERANCE + FONDU_VERTICAL).
  const TOLERANCE_VERTICALE = 120, FONDU_VERTICAL = 200;
  // Bandes : { image, type: 'sol' | 'plafond', x0, x1, y (ligne d'ancrage), fondu: { gauche, droite } }.
  // Hauteurs relevées sur les collisions de la salle 1 (vérifiées par script).
  const COUCHES_PROFONDEUR = [
    { nom: 'couche_1', echelle: 0.8, teinte: '#2b3446', force: 0.55, brume: 0.25,                // lointaine : bleu-gris, brumeuse
      parallaxe: () => CONFIG.PARALLAX_COUCHE_1, opacite: () => CONFIG.OPACITE_COUCHE_1,
      bandes: [
        { image: 'couche_lointaine_sol.png',     type: 'sol',     x0: 0,    x1: 2330, y: 3185 },                    // sol de la grande chambre
        { image: 'couche_lointaine_sol.png',     type: 'sol',     x0: 2430, x1: 3300, y: 2565, fondu: { gauche: true } },   // dessus du gros bloc
        { image: 'couche_lointaine_plafond.png', type: 'plafond', x0: 0,    x1: 1650, y: 2210, fondu: { droite: true } },   // plafond de la chambre
        { image: 'couche_lointaine_plafond.png', type: 'plafond', x0: 2200, x1: 3200, y: 2130, fondu: { gauche: true } }    // plafond à droite du puits
      ] },
    { nom: 'couche_2', echelle: 1.0, teinte: '#2e2b33', force: 0.5, brume: 0,                      // moyenne : plus sombre et plus nette
      parallaxe: () => CONFIG.PARALLAX_COUCHE_2, opacite: () => CONFIG.OPACITE_COUCHE_2,
      bandes: [
        { image: 'couche_moyenne_sol.png',     type: 'sol',     x0: 0,    x1: 2330, y: 3185 },
        { image: 'couche_moyenne_sol.png',     type: 'sol',     x0: 2430, x1: 3300, y: 2565, fondu: { gauche: true } },
        { image: 'couche_moyenne_plafond.png', type: 'plafond', x0: 0,    x1: 1650, y: 2210, fondu: { droite: true } },
        { image: 'couche_moyenne_plafond.png', type: 'plafond', x0: 2200, x1: 3200, y: 2130, fondu: { gauche: true } }
      ] }
  ];

  // Image d'une bande : mise à l'échelle de la couche, teintée (puis voilée de brume) UNE SEULE FOIS (mise en cache).
  function fabriquerBande(couche, nomImage, type, douce) {
    const img = images[nomImage];
    if (!img) return null;
    const s = couche.echelle, w = Math.round(img.width * s), h = Math.round(img.height * s);
    const cv = document.createElement('canvas'); cv.width = w; cv.height = h;
    const g = cv.getContext('2d');
    g.imageSmoothingQuality = 'high';
    g.drawImage(img, 0, 0, w, h);
    g.globalCompositeOperation = 'source-atop';                        // la teinte ne touche que les pixels visibles
    g.globalAlpha = couche.force; g.fillStyle = couche.teinte; g.fillRect(0, 0, w, h);
    if (couche.brume) { g.globalAlpha = couche.brume; g.fillStyle = '#8c9bb5'; g.fillRect(0, 0, w, h); }
    // Bande « plafond » : le prolongement au-dessus du plafond, normalement caché par la roche, est visible à l'embouchure du puits.
    // Il s'estompe donc en douceur AVANT la coupe d'EXTRUSION_IGNOREE (sinon : bord horizontal net). COUCHE_FONDU_PLAFOND = 0 : sans fondu.
    if (type === 'plafond' && CONFIG.COUCHE_FONDU_PLAFOND > 0) {
      const coupe = Math.round(EXTRUSION_IGNOREE * s);
      const d = g.createLinearGradient(0, coupe, 0, coupe + CONFIG.COUCHE_FONDU_PLAFOND * s);
      d.addColorStop(0, 'rgba(0, 0, 0, 0)'); d.addColorStop(0.3, 'rgba(0, 0, 0, 0.05)'); d.addColorStop(0.65, 'rgba(0, 0, 0, 0.4)'); d.addColorStop(1, 'rgba(0, 0, 0, 1)');   // départ très doux (pas de bord visible)
      g.globalCompositeOperation = 'destination-in'; g.globalAlpha = 1; g.fillStyle = d; g.fillRect(0, 0, w, h);
    }
    // Version « douce » (embouchure du puits) : le dessin n'apparaît que très progressivement sous la ligne du plafond, sur
    // COUCHE_OUVERTURE_FONDU px (pas de ligne droite visible : le fond du puits reprend le dessus). Tout ce qui est au-dessus de la ligne disparaît.
    if (douce && type === 'plafond' && CONFIG.COUCHE_OUVERTURE_FONDU > 0) {
      const ancre = Math.round(EXTRUSION_COUCHE * s);
      const d = g.createLinearGradient(0, ancre, 0, ancre + CONFIG.COUCHE_OUVERTURE_FONDU * s);
      d.addColorStop(0, 'rgba(0, 0, 0, 0)'); d.addColorStop(0.3, 'rgba(0, 0, 0, 0.05)'); d.addColorStop(0.65, 'rgba(0, 0, 0, 0.4)'); d.addColorStop(1, 'rgba(0, 0, 0, 1)');
      g.globalCompositeOperation = 'destination-in'; g.globalAlpha = 1; g.fillStyle = d; g.fillRect(0, 0, w, h);
    }
    return { cv, w, h, ext: Math.round(EXTRUSION_COUCHE * s) };
  }

  // Poutre collée à une bande « plafond » (embouchure du puits) : elle est posée sur la ligne d'ancrage de la bande, avec la même
  // parallaxe, donc elle cache toujours exactement la ligne où commence le dessin de la couche, quelle que soit la caméra.
  // Dessinée EXACTEMENT comme les poutres du boisage (même texture bois_planches.png, mêmes constantes de style CONTOUR, TREMBLE,
  // LUMIERE_PEINTE, OMBRE_*, mêmes plaques de fer rouillé, mousse et chaînes) avec les valeurs de BOISAGES (boisage_2 pour la couche
  // moyenne : brun sombre ; boisage_1 pour la lointaine : bleu-gris et brume). Bouts estompés. Réglages COUCHE_POUTRE* dans src/config.js.
  function fabriquerPoutreCouche(couche, e) {
    const c = couche.nom === 'couche_1' ? BOISAGES[0] : BOISAGES[1];
    const bois = images['bois_planches.png'] || null, alea = aleatoire(c.graine + 7), reel = (a, b) => a + (b - a) * alea();
    const x0 = CONFIG.COUCHE_OUVERTURE_X0 - 80, w = Math.round(CONFIG.COUCHE_OUVERTURE_X1 + 80 - x0);
    const M = 24, CH = 80, h = M + e + CH;                              // M : marge (contour, ombre, plaques) ; CH : place pour les chaînes
    const cv = document.createElement('canvas'); cv.width = w; cv.height = h;
    const g = cv.getContext('2d');
    let motif = '#5a4030';                                              // sans la texture : bois en couleur unie
    if (bois) {
      const taille = bois.height, ech = w / Math.max(1, Math.round(w / (taille * c.bois))) / taille;
      motif = g.createPattern(bois, 'repeat');
      if (motif.setTransform) motif.setTransform(new DOMMatrix().rotate(90).scale(ech));
    }
    const harm = () => [[5, 0.5], [11, 0.3], [23, 0.2]].map(([n, p]) => [n + Math.floor(alea() * 4), alea() * 6.2832, p]);
    const tremble = () => { const hm = harm(); return t => TREMBLE * hm.reduce((s, [n, ph, p]) => s + p * Math.sin(6.2832 * n * t / w + ph), 0); };
    const fh = tremble(), fb = tremble(), chemin = new Path2D(), EXTRA = 16;
    for (let x = -EXTRA; x <= w + EXTRA; x += 8) chemin[x === -EXTRA ? 'moveTo' : 'lineTo'](x, M + fh(x));
    for (let x = w + EXTRA; x >= -EXTRA; x -= 8) chemin.lineTo(x, M + e + fb(x));
    chemin.closePath();
    // 0) ombre portée douce (seule l'ombre est dessinée, la forme est tracée hors du dessin)
    g.save(); const DECAL = 10000;
    g.shadowColor = 'rgba(0, 0, 0, ' + OMBRE_FORCE + ')'; g.shadowBlur = OMBRE_FLOU;
    g.shadowOffsetX = OMBRE_DECALAGE + DECAL; g.shadowOffsetY = OMBRE_DECALAGE;
    g.translate(-DECAL, 0); g.fillStyle = '#000'; g.fill(chemin);
    g.restore();
    // 1) bois + volume peint + contour sombre
    g.fillStyle = motif; g.fill(chemin);
    g.save(); g.clip(chemin);
    const d = g.createLinearGradient(0, M, 0, M + e);
    d.addColorStop(0, LUMIERE_PEINTE); d.addColorStop(0.45, 'rgba(255, 230, 180, 0)'); d.addColorStop(1, OMBRE_PEINTE);
    g.fillStyle = d; g.fillRect(-EXTRA, 0, w + 2 * EXTRA, h);
    g.restore();
    g.lineWidth = CONTOUR; g.lineJoin = 'round'; g.strokeStyle = CONTOUR_COULEUR; g.stroke(chemin);
    // plaques de fer rouillé à 3 rivets : près des parois et au milieu
    const plaques = [CONFIG.COUCHE_OUVERTURE_X0 + 90, CONFIG.COUCHE_OUVERTURE_X1 - 90].map(x => x - x0);   // près des parois (le milieu reste libre : lanterne, étais)
    // 2) mousse jaune-verte sur le dessus (posée sur le bord supérieur : attachée)
    for (let m = 0, n = 3 + Math.floor(alea() * 3); m < n; m++) {
      const x = reel(80, w - 80), lames = 5 + Math.floor(alea() * 3), haut = reel(0.4, 0.8) * e, large = reel(0.9, 1.4) * e, y = M + 2;
      const p = new Path2D(); p.moveTo(x - large / 2, y);
      for (let b = 0; b < lames; b++) {
        const bx = x - large / 2 + (b + 0.5) * large / lames, hh = haut * reel(0.5, 1), dx = reel(-3, 3);
        p.lineTo(bx - large / lames / 2, y); p.lineTo(bx + dx, y - hh); p.lineTo(bx + large / lames / 2, y);
      }
      p.lineTo(x + large / 2, y); p.closePath();
      g.fillStyle = alea() > 0.5 ? '#8c8a28' : '#a09a30'; g.fill(p);
      g.lineWidth = 2; g.lineJoin = 'round'; g.strokeStyle = 'rgba(40, 30, 6, 0.85)'; g.stroke(p);
    }
    // 3) chaînes qui pendent du dessous : 3 à 6 maillons, loin des plaques
    for (let m = 0, nb = 1 + Math.floor(alea() * 2); m < nb; m++) {
      let x = reel(90, w - 90);
      if (plaques.some(px => Math.abs(px - x) < 60)) x = (plaques[0] + plaques[1]) / 2 + 60 * (m ? -1 : 1);
      const maillons = 3 + Math.floor(alea() * 4);
      let y = M + e - 3;
      for (let n = 0; n < maillons; n++) {
        const large = n % 2 === 0 ? 5.5 : 2.6, p = new Path2D();
        p.ellipse(x, y + 9, large, 10, 0, 0, 6.2832);
        g.fillStyle = '#6a5a48'; g.fill(p); g.lineWidth = 2.2; g.strokeStyle = 'rgba(25, 15, 8, 0.95)'; g.stroke(p);
        y += 16;
      }
    }
    for (const cx of plaques) {                                         // plaque de fer rouillé
      const pw = c.poteau, ph = e * 1.3, cy = M + e / 2;
      const p = new Path2D(); p.roundRect ? p.roundRect(cx - pw / 2, cy - ph / 2, pw, ph, 4) : p.rect(cx - pw / 2, cy - ph / 2, pw, ph);
      const dg = g.createLinearGradient(cx - pw / 2, cy - ph / 2, cx + pw / 2, cy + ph / 2);
      dg.addColorStop(0, '#9a6a3c'); dg.addColorStop(0.5, '#6e5640'); dg.addColorStop(1, '#4e4a4c');
      g.fillStyle = dg; g.fill(p); g.lineWidth = 3; g.strokeStyle = CONTOUR_COULEUR; g.lineJoin = 'round'; g.stroke(p);
      for (const dx of [-0.32, 0, 0.32]) {
        g.beginPath(); g.arc(cx + dx * pw, cy, Math.max(2.5, e * 0.1), 0, 6.2832);
        g.fillStyle = '#b08858'; g.fill(); g.lineWidth = 1.5; g.strokeStyle = CONTOUR_COULEUR; g.stroke();
      }
    }
    // 4) teinte par-dessus (uniquement là où il y a du bois), puis voile de brume pour la couche lointaine
    g.save(); g.globalCompositeOperation = 'source-atop';
    g.globalAlpha = c.force; g.fillStyle = c.teinte; g.fillRect(0, 0, w, h);
    if (c.brume) { g.globalAlpha = c.brume; g.fillStyle = '#8c9bb5'; g.fillRect(0, 0, w, h); }
    g.restore();
    // 5) bouts estompés sur 80 px
    g.globalCompositeOperation = 'destination-in'; g.globalAlpha = 1;
    const f = g.createLinearGradient(0, 0, w, 0);
    f.addColorStop(0, 'rgba(0, 0, 0, 0)'); f.addColorStop(80 / w, 'rgba(0, 0, 0, 1)'); f.addColorStop(1 - 80 / w, 'rgba(0, 0, 0, 1)'); f.addColorStop(1, 'rgba(0, 0, 0, 0)');
    g.fillStyle = f; g.fillRect(0, 0, w, h);
    return { cv, x0, w, h, e, M };
  }

  // À appeler dans le repère du monde, à l'intérieur de la grotte. Sans les images : rien n'est dessiné.
  function dessinerCouche(ctx, cam, room, couche) {
    const opacite = couche.opacite();
    if (!opacite) return;
    const rx = Math.round(cam.x), ry = Math.round(cam.y), p = couche.parallaxe();
    const borne = (v, a, b) => Math.max(a, Math.min(b, v));
    for (const b of couche.bandes) {
      const cle = couche.nom + '|' + b.image + '|' + b.type + '|' + CONFIG.COUCHE_FONDU_PLAFOND;   // refait si le réglage change
      let t = tuiles[cle];
      if (t === undefined) t = tuiles[cle] = fabriquerBande(couche, b.image, b.type);   // null tant que l'image n'est pas chargée
      if (!t) continue;
      let t2 = null;                                                   // version douce (embouchure du puits), plafond seulement
      if (b.type === 'plafond' && CONFIG.COUCHE_OUVERTURE_FONDU > 0) {
        const cle2 = cle + '|douce|' + CONFIG.COUCHE_OUVERTURE_FONDU;
        t2 = tuiles[cle2];
        if (t2 === undefined) t2 = tuiles[cle2] = fabriquerBande(couche, b.image, b.type, true);
      }
      // caméra de référence : joueur posé sur le sol (ou sous le plafond), bornée aux limites de la salle. À cet endroit la
      // ligne d'ancrage coïncide exactement avec le sol ou le plafond réel ; ailleurs la couche se décale selon sa parallaxe.
      const rcx = borne((b.x0 + b.x1) / 2 - CONFIG.W / 2, 0, room.width - CONFIG.W);
      const rcy = borne(b.y - (b.type === 'sol' ? 0.8 : 0.2) * CONFIG.H, 0, room.height - CONFIG.H);
      const ax = Math.round(b.x0 - rcx * (1 - p) - rx * p);           // bord gauche de la bande, à l'écran
      const bx = ax + Math.round(b.x1 - b.x0);                        // bord droit
      // Parallaxe verticale : COUCHE_ANCRAGE_VERTICAL = 1 colle la bande au vrai sol / plafond à toute hauteur (pv = 1, plus aucun décalage
      // donc plus de fondu vertical) ; 0 = ancien comportement (pv = p, la bande se décale puis disparaît en fondu).
      const pv = p + (1 - p) * borne(CONFIG.COUCHE_ANCRAGE_VERTICAL, 0, 1);
      const ay = Math.round(b.y - rcy * (1 - pv) - ry * pv);          // ligne d'ancrage, à l'écran
      const haut = b.type === 'sol' ? ay - (t.h - t.ext) : ay - t.ext;   // haut de l'image à l'écran
      if (haut > CONFIG.H || haut + t.h < 0 || ax > CONFIG.W || bx < 0) continue;   // hors écran
      const decalage = Math.abs(ry - rcy) * (1 - pv);                 // écart vertical entre la bande et la vraie surface (px)
      const present = borne(1 - (decalage - TOLERANCE_VERTICALE) / FONDU_VERTICAL, 0, 1);   // disparaît quand elle n'est plus alignée
      if (present <= 0) continue;
      const fg = b.fondu && b.fondu.gauche, fd = b.fondu && b.fondu.droite;
      // Lignes de l'image réellement dessinées : seulement celles qui sont à l'écran, et sans les EXTRUSION_IGNOREE px les plus
      // éloignés du prolongement (déjà presque transparents ; cachés par la roche tant que la bande reste alignée).
      const ignore = Math.round(EXTRUSION_IGNOREE * couche.echelle);
      const l0 = b.type === 'plafond' ? ignore : 0, l1 = b.type === 'sol' ? t.h - ignore : t.h;
      const sy0 = Math.max(l0, -haut), sy1 = Math.min(l1, CONFIG.H - haut);   // haut : position à l'écran (sans ry)
      if (sy1 <= sy0) continue;
      const dy = ry + haut + sy0, hh = sy1 - sy0;
      ctx.save();
      // La bande est découpée en tranches de 32 px ; les tranches voisines de même opacité (partie centrale) sont dessinées
      // d'un seul tenant, donc le fondu n'a plus de tranches que sur les 150 px des extrémités.
      const fin = Math.min(bx, CONFIG.W);
      let debut = -1, alphaCourant = 0;
      const vider = fin2 => {
        if (debut < 0) return;
        ctx.globalAlpha = alphaCourant;
        let su = (debut - ax) % t.w, reste = fin2 - debut, dx = debut;
        while (reste > 0) {                                           // un bloc peut chevaucher la fin du motif
          const n = Math.min(reste, t.w - su);
          ctx.drawImage(t.cv, su, sy0, n, hh, rx + dx, dy, n, hh);
          reste -= n; dx += n; su = 0;
        }
        debut = -1;
      };
      for (let a = Math.max(ax, 0); a < fin; a += TRANCHE) {
        const l = Math.min(TRANCHE, fin - a);
        const milieu = a + l / 2;
        let alpha = opacite * present;                                // fondu aux extrémités qui ne finissent pas contre un mur
        if (fg) alpha *= borne((milieu - ax) / FONDU_EXTREMITE, 0, 1);
        if (fd) alpha *= borne((bx - milieu) / FONDU_EXTREMITE, 0, 1);
        if (t2) {                                                     // zone de l'embouchure du puits : version douce, raccord progressif
          const R = CONFIG.COUCHE_OUVERTURE_RACCORD, wx = rx + milieu;
          const m = borne((wx - (CONFIG.COUCHE_OUVERTURE_X0 - R)) / R, 0, 1) * borne(((CONFIG.COUCHE_OUVERTURE_X1 + R) - wx) / R, 0, 1);
          if (m > 0 && alpha > 0.004) {
            vider(a);
            for (const [sp, k] of [[t, 1 - m], [t2, m]]) {            // mélange des deux versions, tranche par tranche
              if (k <= 0.004) continue;
              ctx.globalAlpha = alpha * k;
              let su = (a - ax) % sp.w, reste = l, dx = a;
              while (reste > 0) {
                const n = Math.min(reste, sp.w - su);
                ctx.drawImage(sp.cv, su, sy0, n, hh, rx + dx, dy, n, hh);
                reste -= n; dx += n; su = 0;
              }
            }
            continue;
          }
        }
        if (alpha <= 0.004) { vider(a); continue; }
        if (debut >= 0 && Math.abs(alpha - alphaCourant) > 1e-9) vider(a);
        if (debut < 0) { debut = a; alphaCourant = alpha; }
      }
      vider(fin);
      ctx.restore();
      // poutre sur la ligne d'ancrage du plafond, dans la zone de l'embouchure du puits (même parallaxe que la couche)
      if (t2 && CONFIG.COUCHE_POUTRE > 0) {
        const centre = (CONFIG.COUCHE_OUVERTURE_X0 + CONFIG.COUCHE_OUVERTURE_X1) / 2;
        let fac = opacite * present * Math.min(1, CONFIG.COUCHE_POUTRE);          // la poutre suit la présence de la bande
        if (fg) fac *= borne((centre - (rx + ax)) / FONDU_EXTREMITE, 0, 1);
        if (fd) fac *= borne(((rx + bx) - centre) / FONDU_EXTREMITE, 0, 1);
        const e = couche.nom === 'couche_1' ? CONFIG.COUCHE_POUTRE_EPAISSEUR_1 : CONFIG.COUCHE_POUTRE_EPAISSEUR_2;
        if (fac > 0.01 && e > 0) {
          const cleP = 'poutre|' + cle + '|' + (images['bois_planches.png'] ? 1 : 0) + '|' + e + '|' + CONFIG.COUCHE_OUVERTURE_X0 + '|' + CONFIG.COUCHE_OUVERTURE_X1;
          let sp = tuiles[cleP];
          if (sp === undefined) sp = tuiles[cleP] = fabriquerPoutreCouche(couche, e);
          const py = ry + ay - e + 10 - sp.M;                                       // haut de la poutre ≈ e − 10 px au-dessus de la ligne
          if (py < ry + CONFIG.H && py + sp.h > ry) { ctx.globalAlpha = fac; ctx.drawImage(sp.cv, sp.x0, py); ctx.globalAlpha = 1; }
        }
      }
    }
  }

  // Mur de fond : roche peinte de la salle teintée froid + brume (fond_mur.png) fusionnées en une tuile, puis boisages et couches de profondeur.
  // Sans roche.png : fond_mur.png seul ; sans aucune des deux : dégradé sombre.
  // Appelée par drawRoom (room.js), à l'intérieur du contour de la grotte. Même parallaxe (PARALLAX_FOND) pour les deux.
  function dessinerFondMine(ctx, cam, room) {
    const rx = Math.round(cam.x), ry = Math.round(cam.y), p = CONFIG.PARALLAX_FOND;
    const pose = (nom, source) => {
      const motif = motifs[nom] || (motifs[nom] = ctx.createPattern(source, 'repeat'));
      motif.setTransform(new DOMMatrix().translate(Math.round(rx * (1 - p)), Math.round(ry * (1 - p))));
      ctx.fillStyle = motif;
      ctx.fillRect(rx - 10, ry - 10, CONFIG.W + 20, CONFIG.H + 20);
    };
    const brume = images['fond_mur.png'];
    // le mur contient déjà la brume : on le refait si roche.png arrive ou si l'opacité de la brume change
    if (!('mur' in tuiles) || (tuiles.mur && brume && murOpaciteBrume !== CONFIG.OPACITE_BRUME)) {
      tuiles.mur = fabriquerMur();                                    // null tant que roche.png n'est pas chargée
      delete motifs.mur;
    }
    const mur = tuiles.mur;
    if (!PLANS.fond) {                                                // plan « fond » caché (éditeur) : intérieur de la grotte uni
      ctx.fillStyle = '#0b0d12'; ctx.fillRect(rx - 10, ry - 10, CONFIG.W + 20, CONFIG.H + 20);
    } else if (mur) pose('mur', mur);
    else if (brume) pose('fond_mur', brume);                          // sans roche.png : la brume seule
    if (PLANS.fond && !mur && !brume) {
      const g = ctx.createLinearGradient(0, cam.y, 0, cam.y + CONFIG.H);
      g.addColorStop(0, '#15151d'); g.addColorStop(1, '#241b16');
      ctx.fillStyle = g;
      ctx.fillRect(cam.x - 10, cam.y - 10, CONFIG.W + 20, CONFIG.H + 20);
    }
    // mur → boisage 1 → couche lointaine → boisage 2 → couche moyenne
    if (PLANS.boisage) dessinerBoisage(ctx, cam, BOISAGES[0]);
    if (PLANS.couches) dessinerCouche(ctx, cam, room, COUCHES_PROFONDEUR[0]);
    if (PLANS.boisage) dessinerBoisage(ctx, cam, BOISAGES[1]);
    if (PLANS.couches) dessinerCouche(ctx, cam, room, COUCHES_PROFONDEUR[1]);
  }

  // Fond complet. Salle 2 avec BRECHE_X > 0 : la mine (mur, boisage) s'arrête sur un bord déchiré, la forêt (mur, arbres) occupe tout le reste,
  // SANS fondu : deux zones découpées par le tracé de la brèche. BRECHE_X = 0 : ancien comportement (fondu entre FORET_X0 et FORET_X1).
  function dessinerFond(ctx, cam, room) {
    const br = breche(room);
    if (!br) {
      dessinerFondMine(ctx, cam, room);
      if (PLANS.fond) dessinerFondForet(ctx, cam, room, false);   // salle 2 : le mur de la forêt gagne peu à peu sur celui de la mine
      if (PLANS.couches) dessinerArriereForet(ctx, cam, room, false);   // salle 2 : arbres lointains et proches de la forêt
      return;
    }
    const mine = cam.x < br.xMax + 4, foret = cam.x + CONFIG.W > br.xMin - 4, les2 = mine && foret;
    if (mine) {
      if (les2) { ctx.save(); ctx.clip(br.cheminMine); }
      dessinerFondMine(ctx, cam, room);
      if (les2) ctx.restore();
    }
    if (foret) {
      if (les2) { ctx.save(); ctx.clip(br.cheminForet); }
      if (PLANS.fond) dessinerFondForet(ctx, cam, room, true);
      else { ctx.fillStyle = '#0b0d12'; ctx.fillRect(Math.round(cam.x) - 10, Math.round(cam.y) - 10, CONFIG.W + 20, CONFIG.H + 20); }
      if (PLANS.couches) dessinerArriereForet(ctx, cam, room, true);
      if (les2) ctx.restore();
    }
    if (les2 && PLANS.fond) ctx.drawImage(br.deco, br.dx, br.dy);   // le bord déchiré, par-dessus les deux zones
  }

  // --- La brèche (salle 2) : tracé vertical irrégulier à BRECHE_X (graine fixe) + bord habillé (ombre, contour, planches cassées, mousse) ---
  const breches = {};
  function breche(room) {
    if (!room || room.numero !== 2 || !(CONFIG.BRECHE_X > 0) || !degrade(room)) return null;
    const cle = [CONFIG.BRECHE_X, CONFIG.BRECHE_IRREGULARITE, room.height].join('|');
    if (breches[cle]) return breches[cle];
    const alea = aleatoire(77), A = CONFIG.BRECHE_IRREGULARITE, y0 = -60, y1 = room.height + 60, pas = 6, pts = [];
    let saut = 0;
    for (let y = y0; y <= y1; y += pas) {
      if (Math.round((y - y0) / pas) % 3 === 0) saut = (alea() - 0.5) * A * 0.7;      // petites marches, comme des planches arrachées
      const x = CONFIG.BRECHE_X + A * (0.55 * Math.sin(y * 0.021 + 1.3) + 0.35 * Math.sin(y * 0.057 + 0.4)) + saut;
      pts.push([Math.round(x), y]);
    }
    const xs = pts.map(q => q[0]), xMin = Math.min(...xs), xMax = Math.max(...xs), G = -400, D = room.width + 400;
    const chemin = gauche => {                                                      // zone de la mine (gauche) ou de la forêt (droite)
      const c = new Path2D(); c.moveTo(gauche ? G : D, y0 - 200);
      c.lineTo(pts[0][0], y0 - 200);
      for (const [x, y] of pts) c.lineTo(x, y);
      c.lineTo(pts[pts.length - 1][0], y1 + 200); c.lineTo(gauche ? G : D, y1 + 200); c.closePath();
      return c;
    };
    const cheminMine = chemin(true), cheminForet = chemin(false);
    // bord habillé, dessiné une seule fois sur un calque en coordonnées du monde
    const dx = xMin - 50, dy = y0, w = xMax - xMin + 100, h = y1 - y0;
    const deco = document.createElement('canvas'); deco.width = w; deco.height = h;
    const g = deco.getContext('2d');
    g.translate(-dx, -dy);
    const trace = () => { g.beginPath(); pts.forEach(([x, y], i) => (i ? g.lineTo(x, y) : g.moveTo(x, y))); };
    g.save(); g.clip(cheminMine);                                                   // ombre portée côté mine
    g.lineJoin = 'round'; g.strokeStyle = 'rgba(0, 0, 0, 0.13)';
    for (const l of [70, 48, 28]) { g.lineWidth = l; trace(); g.stroke(); }
    g.restore();
    g.lineJoin = 'round'; g.lineWidth = 5; g.strokeStyle = '#1a120c'; trace(); g.stroke();   // contour sombre
    g.lineWidth = 2; g.strokeStyle = '#4b3523'; g.save(); g.translate(-3, 0); trace(); g.stroke(); g.restore();   // liseré de bois côté mine
    const bord = y => pts[Math.max(0, Math.min(pts.length - 1, Math.round((y - y0) / pas)))][0];
    for (let y = y0 + 20; y < y1 - 10; y += 38 + alea() * 56) {                      // planches cassées qui dépassent dans l'ouverture
      const x = bord(y), len = 16 + alea() * 22, ep = 8 + alea() * 4, ang = (alea() - 0.5) * 0.5;
      g.save(); g.translate(x - 4, y); g.rotate(ang);
      g.fillStyle = '#5b3f26'; g.fillRect(0, -ep / 2, len + 4, ep);
      g.fillStyle = '#8a6a45'; g.fillRect(0, -ep / 2, len + 4, 2);
      g.lineWidth = 2; g.strokeStyle = '#1b120b'; g.strokeRect(0, -ep / 2, len + 4, ep);
      g.fillStyle = '#9a8f80'; g.beginPath(); g.arc(6, 0, 1.3, 0, 7); g.fill();     // clou
      g.restore();
    }
    for (let y = y0 + 8; y < y1; y += 14 + alea() * 30) {                            // mousse et gouttes de mousse le long du bord
      const x = bord(y), l = 6 + alea() * 8, d = 8 + alea() * 18;
      g.beginPath(); g.moveTo(x - 2, y); g.quadraticCurveTo(x + l, y - 2, x + l * 0.8, y + d * 0.5); g.quadraticCurveTo(x + l * 0.5, y + d, x + 2, y + d * 0.7); g.quadraticCurveTo(x - 1, y + d * 0.3, x - 2, y);
      g.fillStyle = '#4f6b2f'; g.fill(); g.lineWidth = 1.5; g.strokeStyle = '#2f4a2a'; g.stroke();
      g.fillStyle = '#7a9a3a'; g.fillRect(x - 1, y + 1, Math.max(1, l * 0.4), 1.5);
    }
    return (breches[cle] = { pts, xMin, xMax, cheminMine, cheminForet, deco, dx, dy });
  }

  // Salle 2 : le mur de fond de la forêt (fond_foret.png, même parallaxe) apparaît en fondu entre FORET_X0 et FORET_X1 et
  // recouvre peu à peu le mur et le boisage de la mine ; une teinte vert-turquoise gagne aussi le fond. Dessinée sur un calque
  // de la taille de l'écran masqué par un dégradé horizontal (seulement tant que le dégradé est visible).
  let calqueForet = null;
  function dessinerFondForet(ctx, cam, room, force) {   // force : zone de forêt de la brèche (mur plein et teinte pleine, sans dégradé)
    const deg = degrade(room), img = images['fond_foret.png'];
    if (!deg || (!force && cam.x + CONFIG.W <= deg.x0)) return;                       // pas encore visible : rien à faire
    const rx = Math.round(cam.x), ry = Math.round(cam.y), p = CONFIG.PARALLAX_FOND, e = CONFIG.FORET_FOND_ECHELLE;
    if (img && CONFIG.FORET_FOND_OPACITE > 0) {
      const motif = motifs.foret || (motifs.foret = ctx.createPattern(img, 'repeat'));
      if (force || cam.x >= deg.x1) {                                     // tout le dégradé est derrière nous : fond de forêt plein
        motif.setTransform(new DOMMatrix().translate(Math.round(rx * (1 - p)), Math.round(ry * (1 - p))).scale(e, e));
        ctx.globalAlpha = CONFIG.FORET_FOND_OPACITE;
        ctx.fillStyle = motif; ctx.fillRect(rx - 10, ry - 10, CONFIG.W + 20, CONFIG.H + 20);
        ctx.globalAlpha = 1;
      } else {
        if (!calqueForet) calqueForet = document.createElement('canvas');
        if (calqueForet.width !== Math.ceil(CONFIG.W) || calqueForet.height !== Math.ceil(CONFIG.H)) { calqueForet.width = Math.ceil(CONFIG.W); calqueForet.height = Math.ceil(CONFIG.H); }   // suit la taille de la vue (dézoom)
        const g = calqueForet.getContext('2d');
        g.setTransform(1, 0, 0, 1, 0, 0); g.globalCompositeOperation = 'source-over'; g.clearRect(0, 0, CONFIG.W, CONFIG.H);
        motif.setTransform(new DOMMatrix().translate(-rx * p, -ry * p).scale(e, e));   // même position que dans le monde, en coordonnées d'écran
        g.fillStyle = motif; g.fillRect(0, 0, CONFIG.W, CONFIG.H);
        g.globalCompositeOperation = 'destination-in';                    // masque : 0 à FORET_X0, FORET_FOND_OPACITE à FORET_X1
        const d = g.createLinearGradient(deg.x0 - rx, 0, deg.x1 - rx, 0);
        d.addColorStop(0, 'rgba(0,0,0,0)'); d.addColorStop(1, 'rgba(0,0,0,' + CONFIG.FORET_FOND_OPACITE + ')');
        g.fillStyle = d; g.fillRect(0, 0, CONFIG.W, CONFIG.H);
        ctx.drawImage(calqueForet, rx, ry);
      }
    }
    if (force && CONFIG.FORET_TEINTE_FOND_OPACITE > 0) {                  // brèche : teinte pleine dans toute la zone de forêt
      ctx.fillStyle = 'rgba(' + CONFIG.FORET_TEINTE_FOND + ', ' + CONFIG.FORET_TEINTE_FOND_OPACITE + ')'; ctx.fillRect(rx - 10, ry - 10, CONFIG.W + 20, CONFIG.H + 20);
    } else if (CONFIG.FORET_TEINTE_FOND_OPACITE > 0) {                    // teinte vert-turquoise qui gagne le fond
      const d = ctx.createLinearGradient(deg.x0, 0, deg.x1, 0);
      d.addColorStop(0, 'rgba(' + CONFIG.FORET_TEINTE_FOND + ', 0)'); d.addColorStop(1, 'rgba(' + CONFIG.FORET_TEINTE_FOND + ', ' + CONFIG.FORET_TEINTE_FOND_OPACITE + ')');
      ctx.fillStyle = d; ctx.fillRect(rx - 10, ry - 10, CONFIG.W + 20, CONFIG.H + 20);
    }
  }

  // Salle 2 : arrière-plan de forêt = 2 couches d'arbres (arbres_lointains, arbres_proches) à parallaxe, répétées à l'horizontale, qui
  // apparaissent en fondu entre FORET_X0 et FORET_X1 (comme le mur de forêt) puis restent jusqu'au bout. Dessinées après le mur de forêt,
  // derrière les couches de profondeur, les bords de roche et le singe. Réglages ARRIERE_FORET_* de src/config.js (ARRIERE_FORET = 0 : rien).
  // La hauteur d'une couche suit celle de la salle (ARRIERE_FORET_ECHELLE) ; le dessin est posé un peu plus haut que la salle pour couvrir
  // toute la vue malgré la parallaxe verticale. Un seul calque de la taille de l'écran, masqué par un dégradé horizontal.
  const ARRIERE_COUCHES = [
    { image: 'arbres_lointains.png', opacite: 'ARRIERE_FORET_OPACITE_1', parallax: 'ARRIERE_FORET_PARALLAX_1', sombre: 'ARRIERE_FORET_ASSOMBRIR_1' },
    { image: 'arbres_proches.png',   opacite: 'ARRIERE_FORET_OPACITE_2', parallax: 'ARRIERE_FORET_PARALLAX_2', sombre: 'ARRIERE_FORET_ASSOMBRIR_2' }
  ];
  const tuilesArriere = {};
  let calqueArriere = null;
  // l'image à sa taille finale (assombrie), préparée une seule fois : le dessin est ensuite un simple drawImage à position entière
  function tuileArriere(c, room) {
    const img = spriteForet(c.image, CONFIG[c.sombre]);
    if (!img) return null;
    const h = Math.round((room.height + 60) * CONFIG.ARRIERE_FORET_ECHELLE), w = Math.max(1, Math.round(img.width * h / img.height));
    const cle = [c.image, CONFIG[c.sombre], CONFIG.FORET_TEINTE, h, CONFIG[c.opacite]].join('|');   // l'opacité est cuite dans la tuile (dessin plus rapide)
    if (tuilesArriere[cle]) return tuilesArriere[cle];
    const cv = document.createElement('canvas'); cv.width = w; cv.height = h;
    const g = cv.getContext('2d'); g.imageSmoothingQuality = 'high'; g.globalAlpha = Math.min(1, CONFIG[c.opacite]); g.drawImage(img, 0, 0, w, h);
    return (tuilesArriere[cle] = cv);
  }
  function dessinerArriereForet(ctx, cam, room, force) {   // force : zone de forêt de la brèche (toujours pleine opacité, sans masque)
    const deg = degrade(room);
    if (!deg || !CONFIG.ARRIERE_FORET || (!force && cam.x + CONFIG.W <= deg.x0)) return;    // salle 1, coupé, ou pas encore visible
    const rx = Math.round(cam.x), ry = Math.round(cam.y), plein = force || cam.x >= deg.x1;   // plein : tout le dégradé est derrière nous
    let cible = ctx, ox = 0, oy = 0;
    if (!plein) {                                                              // dégradé visible : on dessine sur un calque puis on le masque
      if (!calqueArriere) calqueArriere = document.createElement('canvas');
      if (calqueArriere.width !== Math.ceil(CONFIG.W) || calqueArriere.height !== Math.ceil(CONFIG.H)) { calqueArriere.width = Math.ceil(CONFIG.W); calqueArriere.height = Math.ceil(CONFIG.H); }
      cible = calqueArriere.getContext('2d'); cible.setTransform(1, 0, 0, 1, 0, 0); cible.globalCompositeOperation = 'source-over'; cible.clearRect(0, 0, CONFIG.W, CONFIG.H);
      ox = rx; oy = ry;                                                        // le calque est en coordonnées d'écran
    }
    let dessine = false;
    for (const c of ARRIERE_COUCHES) {
      const op = CONFIG[c.opacite], tuile = op > 0 ? tuileArriere(c, room) : null;
      if (!tuile) continue;
      // contenu à la vitesse p de la caméra : position dans le monde = base + caméra × (1 - p) ; base y = -30 (haut de l'image au-dessus de la salle)
      const p = CONFIG[c.parallax], w = tuile.width, dec = Math.round(rx * (1 - p)), y = Math.round(-30 + ry * (1 - p));
      let x = dec + Math.floor((rx - dec) / w) * w;                            // première copie qui touche la vue
      for (; x < rx + CONFIG.W; x += w) cible.drawImage(tuile, x - ox, y - oy);
      dessine = true;
    }
    if (!plein && dessine) {
      cible.globalCompositeOperation = 'destination-in';                       // masque : 0 à FORET_X0, 1 à FORET_X1
      const d = cible.createLinearGradient(deg.x0 - rx, 0, deg.x1 - rx, 0);
      d.addColorStop(0, 'rgba(0,0,0,0)'); d.addColorStop(1, 'rgba(0,0,0,1)');
      cible.fillStyle = d; cible.fillRect(0, 0, CONFIG.W, CONFIG.H);
      ctx.drawImage(calqueArriere, rx, ry);
    }
  }

  // --- Rails qui épousent le sol : l'image est découpée en tranches de RAILS_PAS px, chacune posée sur le profil du sol
  // (RAILS_LISSAGE : lissage de ±px ; RAILS_ENFONCEMENT : px enfoncés dans le sol) et inclinée selon la pente.
  const RAILS_PAS = 8;               // largeur d'une tranche (doit diviser la largeur de l'objet : 160 = 20 × 8)
  let profilRails = null;            // { cle, x0, y: [...] } calculé une seule fois (refait si un réglage change)
  function profilSol(x0, longueur, lissage) {
    if (typeof SALLE1 === 'undefined' || !SALLE1.outline) return null;
    const arêtes = [];
    for (const boucle of SALLE1.outline) {
      for (let i = 0; i < boucle.length; i++) {
        const a = boucle[i], b = boucle[(i + 1) % boucle.length];
        if (a[0] !== b[0] && Math.max(a[1], b[1]) > 2900) arêtes.push([a, b]);
      }
    }
    const n = Math.ceil(longueur / 2) + 1, brut = new Array(n).fill(null);
    for (let i = 0; i < n; i++) {                       // bord haut du sol : le plus haut y sous y = 3000 (le sol de la chambre)
      const x = x0 + 2 * i;
      for (const [a, b] of arêtes) {
        if ((a[0] - x) * (b[0] - x) > 0) continue;
        const y = a[1] + (x - a[0]) / (b[0] - a[0]) * (b[1] - a[1]);
        if (y > 3000 && y < 3400 && (brut[i] === null || y < brut[i])) brut[i] = y;
      }
    }
    if (brut.some(v => v === null)) return null;        // sol introuvable : ancien comportement
    const k = Math.max(0, Math.round(lissage / 2)), lisse = [];
    for (let i = 0; i < n; i++) {                       // moyenne glissante ±lissage px
      let somme = 0, nb = 0;
      for (let j = Math.max(0, i - k); j <= Math.min(n - 1, i + k); j++) { somme += brut[j]; nb++; }
      lisse.push(somme / nb);
    }
    return lisse;
  }
  function dessinerRailsSol(ctx, cam, o, img, r) {
    const cle = CONFIG.RAILS_LISSAGE + '|' + o.x + '|' + o.repetition;
    if (!profilRails || profilRails.cle !== cle) {
      const y = profilSol(o.x, o.repetition + RAILS_PAS, CONFIG.RAILS_LISSAGE);
      profilRails = { cle, y };
    }
    const y = profilRails.y;
    if (!y) return false;
    const yAt = x => { const t = (x - o.x) / 2, i = Math.min(y.length - 2, Math.max(0, Math.floor(t))); return y[i] + (y[i + 1] - y[i]) * (t - i); };
    const enf = CONFIG.RAILS_ENFONCEMENT, h = r.h;
    const debut = Math.max(0, Math.floor((cam.x - o.x) / RAILS_PAS) * RAILS_PAS);
    const fin = Math.min(o.repetition, cam.x + CONFIG.W - o.x + RAILS_PAS);
    for (let dx = debut; dx < fin; dx += RAILS_PAS) {
      const y0 = yAt(o.x + dx) + enf, y1 = yAt(o.x + dx + RAILS_PAS) + enf;
      if (y0 - h > cam.y + CONFIG.H || y0 < cam.y) continue;
      const u = dx % o.largeur;                          // position dans le motif : les traverses restent continues
      ctx.save();
      ctx.transform(1, (y1 - y0) / RAILS_PAS, 0, 1, o.x + dx, y0);   // incline la tranche selon la pente du sol
      ctx.drawImage(img, u / o.largeur * img.width, 0, RAILS_PAS / o.largeur * img.width, img.height, 0, -h, RAILS_PAS + 0.6, h);
      ctx.restore();
    }
    return true;
  }

  // --- Décor de la salle 2 : transition mine → forêt (toujours dans une grotte) ---
  // Les objets sont posés sur le sol (sur: 'sol') ou accrochés au plafond (sur: 'plafond') : leur y est lu sur le contour
  // de la salle, pas écrit à la main. Les bandes (champ `bande`) suivent la pente du sol ou du plafond, découpées en
  // tranches inclinées comme les rails de la salle 1. L'ordre de la liste est l'ordre de dessin.
  // Champs : image, x, sur, largeur (px de salle), assombrir (remplace FORET_ASSOMBRIR ; 0 = tel quel), balancement (degrés),
  // lumiere { couleur, rayon, force, hauteur } ; bandes : x0, x1, enfoncement (px dans la roche), fondu (px de fondu aux extrémités).
  // Les largeurs des bandes sont des multiples de 8 (tranches de 8 px).
  const FORET_PAS = 8, FORET_ENFONCEMENT = 4;
  const DECOR_SALLE2 = [
    // mine : étai intact et lanternes (comme dans la salle 1)
    { id: 'lanterne-1', image: 'lanterne.png',        x: 330,  sur: 'plafond', largeur: 50, assombrir: 0, balancement: 3, lumiere: {} },
    { id: 'poutre-1', image: 'poutre.png',          x: 591,  sur: 'sol',     dy: 13, largeur: 150, assombrir: 0, couche: 'arriere' },   // placé avec l'éditeur : derrière le bord de roche
    { id: 'lanterne-2', image: 'lanterne.png',        x: 660,  sur: 'plafond', largeur: 50, assombrir: 0, balancement: 3, lumiere: {} },
    // transition : l'étai est envahi, la lanterne se couvre de mousse, les rails se brisent
    { id: 'etai-envahi-1', image: 'etai_envahi.png',     x: 860,  sur: 'sol',     largeur: 150 },
    { id: 'rails-envahis-1', bande: 'rails_envahis.png',   sur: 'sol', x0: 700, x1: 1150, largeur: 152, enfoncement: 4, fondu: 60 },
    { id: 'racines-sol-1', bande: 'racines_sol.png',     sur: 'sol', x0: 1000, x1: 1700, largeur: 296, enfoncement: 6, fondu: 100 },
    // arrière-plan de forêt (images de Loïc) : 2 arbres isolés derrière le bord de roche, feuillage au plafond, buissons au sol
    { id: 'arbre-1', image: 'arbre_isole.png',     x: 1070, sur: 'sol',     largeur: 220, assombrir: 0.5, couche: 'arriere' },
    { id: 'arbre-2', image: 'arbre_isole.png',     x: 1290, sur: 'sol',     largeur: 120, assombrir: 0.5, couche: 'arriere' },
    { id: 'feuillage-plafond-1', bande: 'feuillage_haut.png', sur: 'plafond', x0: 980, x1: 1380, largeur: 300, enfoncement: 6, fondu: 120 },
    { id: 'buissons-sol-1', bande: 'buissons.png',      sur: 'sol', x0: 1060, x1: 1700, largeur: 300, enfoncement: 6, fondu: 100 },
    { id: 'lanterne-mousse-1', image: 'lanterne_mousse.png', x: 940,  sur: 'plafond', largeur: 50, assombrir: 0.15, balancement: 3, lumiere: { couleur: '215, 225, 110' } },
    // forêt : racines au plafond, fougères et champignons lumineux
    { id: 'racines-plafond-1', bande: 'racines_plafond.png', sur: 'plafond', x0: 900, x1: 1350, largeur: 224, enfoncement: 6, fondu: 90 },
    { id: 'fougeres-1', image: 'fougeres.png',        x: 1100, sur: 'sol',     largeur: 100 },
    { id: 'champignons-1', image: 'champignons.png',     x: 1250, sur: 'sol',     largeur: 70, assombrir: 0, lumiere: { couleur: 'champignon', hauteur: 0.45 } },
    { id: 'fougeres-2', image: 'fougeres.png',        x: 1400, sur: 'sol',     largeur: 90 },
    { id: 'champignons-2', image: 'champignons.png',     x: 1560, sur: 'sol',     largeur: 64, assombrir: 0, lumiere: { couleur: 'champignon', hauteur: 0.45 } },
    { id: 'fougeres-3', image: 'fougeres.png',        x: 1650, sur: 'sol',     largeur: 64 }
  ];

  // Profil du sol et du plafond de la salle (un point tous les 2 px), calculé une seule fois par salle :
  // sol = le y le plus bas du contour à cet x, plafond = le plus haut.
  const profilsSalles = {};
  function profilsSalle(room) {
    if (profilsSalles[room.numero]) return profilsSalles[room.numero];
    const n = Math.ceil(room.width / 2) + 1, sol = new Array(n).fill(null), plafond = new Array(n).fill(null);
    for (let i = 0; i < n; i++) {
      const x = i * 2; let mn = Infinity, mx = -Infinity;
      for (const boucle of room.outline) {
        for (let k = 0; k < boucle.length; k++) {
          const a = boucle[k], b = boucle[(k + 1) % boucle.length];
          if (a[0] === b[0] || (a[0] - x) * (b[0] - x) > 0) continue;
          const y = a[1] + (x - a[0]) / (b[0] - a[0]) * (b[1] - a[1]);
          if (y < mn) mn = y; if (y > mx) mx = y;
        }
      }
      if (mn < Infinity) { plafond[i] = mn; sol[i] = mx; }
    }
    for (const tab of [sol, plafond]) {            // trous (x hors contour) : on recopie la valeur voisine
      for (let i = 1; i < n; i++) if (tab[i] === null) tab[i] = tab[i - 1];
      for (let i = n - 2; i >= 0; i--) if (tab[i] === null) tab[i] = tab[i + 1];
    }
    const lisse = (tab, k) => tab.map((_, i) => { let s = 0, c = 0; for (let j = Math.max(0, i - k); j <= Math.min(n - 1, i + k); j++) { s += tab[j]; c++; } return s / c; });
    return (profilsSalles[room.numero] = { sol, plafond, solLisse: lisse(sol, 4), plafondLisse: lisse(plafond, 4) });   // lissage ±8 px pour les bandes
  }
  const yDuProfil = (tab, x) => { const t = Math.max(0, Math.min(tab.length - 1.001, x / 2)), i = Math.floor(t); return tab[i] + (tab[i + 1] - tab[i]) * (t - i); };

  // y du plafond et du sol de la salle à l'abscisse x (pour placer des éléments à l'intérieur de la grotte)
  function limitesSalle(room, x) {
    const P = profilsSalle(room);
    return { plafond: yDuProfil(P.plafond, x), sol: yDuProfil(P.sol, x) };
  }

  // Images de la forêt assombries et teintées UNE fois (sprite en cache, vidé quand une image arrive)
  let spritesForet = {};
  function spriteForet(nom, assombrir) {
    const img = images[nom];
    if (!img) return null;
    const cle = nom + '|' + assombrir + '|' + CONFIG.FORET_TEINTE;
    if (spritesForet[cle]) return spritesForet[cle];
    if (!(assombrir > 0)) return (spritesForet[cle] = img);
    const c = document.createElement('canvas'); c.width = img.width; c.height = img.height;
    const g = c.getContext('2d');
    g.drawImage(img, 0, 0);
    g.globalCompositeOperation = 'source-atop';     // la teinte ne touche que les pixels de l'image (transparence conservée)
    g.fillStyle = 'rgba(' + CONFIG.FORET_TEINTE + ', ' + assombrir + ')';
    g.fillRect(0, 0, c.width, c.height);
    return (spritesForet[cle] = c);
  }
  const assombrirForet = o => (typeof o.assombrir === 'number' ? o.assombrir : CONFIG.FORET_ASSOMBRIR);

  // rectangle d'un objet de la salle 2 (posé sur le sol ou accroché au plafond), en coordonnées de la salle
  function rectForet(o, room) {
    const P = profilsSalle(room), img = images[o.image];
    const w = o.largeur, h = img ? w * img.height / img.width : w;
    const y = (o.sur === 'sol' ? yDuProfil(P.sol, o.x) + FORET_ENFONCEMENT - h : yDuProfil(P.plafond, o.x) - FORET_ENFONCEMENT) + (o.dy || 0);   // dy : écart ajouté avec l'éditeur
    return { x: o.x - w / 2, y, w, h };
  }

  function dessinerBandeForet(ctx, cam, room, b) {
    const img = spriteForet(b.bande, assombrirForet(b));
    if (!img) return;
    const P = profilsSalle(room), tab = b.sur === 'sol' ? P.solLisse : P.plafondLisse;
    const h = b.largeur * img.height / img.width, sol = b.sur === 'sol', enf = b.enfoncement == null ? FORET_ENFONCEMENT : b.enfoncement;
    const debut = b.x0 + Math.max(0, Math.floor((cam.x - FORET_PAS - b.x0) / FORET_PAS)) * FORET_PAS;   // tranches alignées sur le début de la bande
    const fin = Math.min(b.x1, cam.x + CONFIG.W + FORET_PAS);
    for (let x = debut; x < fin; x += FORET_PAS) {
      const dec = (sol ? enf : -enf) + (b.dy || 0);   // dy : décalage vertical choisi dans l'éditeur
      const y0 = yDuProfil(tab, x) + dec, y1 = yDuProfil(tab, x + FORET_PAS) + dec;
      if (sol ? (y0 - h > cam.y + CONFIG.H || y0 < cam.y) : (y0 > cam.y + CONFIG.H || y0 + h < cam.y)) continue;
      const a = b.fondu ? Math.min(1, (x - b.x0 + FORET_PAS) / b.fondu, (b.x1 - x) / b.fondu) : 1;   // fondu aux deux extrémités
      if (a <= 0) continue;
      const u = (((x - b.x0) % b.largeur) + b.largeur) % b.largeur;   // position dans le motif (les raccords restent continus)
      ctx.globalAlpha = a;
      ctx.save();
      ctx.transform(1, (y1 - y0) / FORET_PAS, 0, 1, x, y0);            // incline la tranche selon la pente
      ctx.drawImage(img, u / b.largeur * img.width, 0, FORET_PAS / b.largeur * img.width, img.height, 0, sol ? -h : 0, FORET_PAS + 0.6, h);
      ctx.restore();
    }
    ctx.globalAlpha = 1;
  }

  // --- Modifications du décor faites avec l'éditeur (src/editeur.js) ---
  // Enregistrées dans le navigateur (localStorage), par salle et par identifiant d'objet, puis appliquées au jeu même hors éditeur :
  // surcharges[salle] = { obj: { id: { champs modifiés } }, ordre: [ids] | null, ajouts: [objets ajoutés], prochain: n }.
  // L'ordre de la liste est l'ordre de dessin ; liste(salle) renvoie les objets (du code + ajoutés) fusionnés avec leurs modifications.
  // Champs modifiables : objets { x, y | dy, largeur, miroir, masque, couche, assombrir, sur } ; bandes de la salle 2 { x0, x1, dy, largeur,
  // masque, couche, assombrir } ; rails de la salle 1 { masque, couche }. couche : 'arriere' (derrière les bords de roche), 'normal', 'avant'.
  const CLE_STOCKAGE = 'singe-mineur-decor-v1';
  let surcharges = {};
  try { const j = JSON.parse(localStorage.getItem(CLE_STOCKAGE)); if (j && typeof j === 'object') surcharges = j; } catch (e) { surcharges = {}; }
  let versionDecor = 0;
  const historique = [];                                   // instantanés pour « annuler » (en mémoire seulement)
  const CLES_PAR_TYPE = {
    objet: ['x', 'y', 'dy', 'largeur', 'miroir', 'masque', 'couche', 'assombrir', 'sur'],
    bande: ['x0', 'x1', 'dy', 'largeur', 'masque', 'couche', 'assombrir'],
    fixe: ['masque', 'couche']                              // rails de la salle 1 : ils suivent le sol de la salle 1
  };
  const typeDe = o => (o.repetition ? 'fixe' : (o.bande ? 'bande' : 'objet'));
  const estBande = o => typeDe(o) !== 'objet';             // bandes (mobiles ou non) : pas de miroir
  const listeBase = n => (n === 2 ? DECOR_SALLE2 : DECOR);
  const surchargeDe = n => {
    const S = surcharges[n] || (surcharges[n] = { obj: {}, ordre: null });
    if (!S.obj) S.obj = {};
    if (!Array.isArray(S.ajouts)) S.ajouts = [];
    return S;
  };
  function sauverSurcharges() {
    versionDecor++;
    try { localStorage.setItem(CLE_STOCKAGE, JSON.stringify(surcharges)); } catch (e) { /* stockage refusé : les changements restent en mémoire */ }
  }
  const cacheListes = {};
  function liste(n) {
    const c = cacheListes[n];
    if (c && c.version === versionDecor) return c.liste;
    const S = surcharges[n] || { obj: {}, ordre: null, ajouts: [] }, base = listeBase(n).concat(S.ajouts || []);
    let ordonnee = base;
    if (Array.isArray(S.ordre)) {                           // ordre modifié : les objets inconnus de l'ordre sont ajoutés à la fin
      const parId = new Map(base.map(o => [o.id, o])), vus = new Set();
      ordonnee = [];
      for (const id of S.ordre) { const o = parId.get(id); if (o && !vus.has(id)) { ordonnee.push(o); vus.add(id); } }
      for (const o of base) if (!vus.has(o.id)) ordonnee.push(o);
    }
    const l = ordonnee.map(o => {
      const m = (S.obj || {})[o.id], patch = {};
      if (m) for (const k of CLES_PAR_TYPE[typeDe(o)]) if (m[k] !== undefined) patch[k] = m[k];
      return Object.assign({}, o, patch);
    });
    cacheListes[n] = { version: versionDecor, liste: l };
    return l;
  }
  // cadre d'une bande de la salle 2 (rectangle qui contient toute la bande, relief compris)
  function rectBande(room, o) {
    const P = profilsSalle(room), img = images[o.bande], sol = o.sur === 'sol', tab = sol ? P.solLisse : P.plafondLisse;
    const h = img ? o.largeur * img.height / img.width : o.largeur * 0.2, enf = o.enfoncement == null ? FORET_ENFONCEMENT : o.enfoncement;
    let mn = Infinity, mx = -Infinity;
    for (let x = o.x0; x <= o.x1 + 16; x += 16) {
      const y = yDuProfil(tab, Math.min(x, o.x1)) + (sol ? enf : -enf) + (o.dy || 0);
      mn = Math.min(mn, sol ? y - h : y); mx = Math.max(mx, sol ? y : y + h);
    }
    return { x: o.x0, y: mn, w: Math.max(1, o.x1 - o.x0), h: Math.max(1, mx - mn) };
  }
  const rectDe = (room, o) => {
    const t = typeDe(o);
    if (t === 'fixe') return null;
    return t === 'bande' ? rectBande(room, o) : (o.sur ? rectForet(o, room) : rectObjet(o));
  };
  // modèles proposés par « Ajouter » (foret : image vive, assombrie comme celles de la forêt)
  const MODELES = [
    { nom: 'Étai', image: 'poutre.png', largeur: 150, ancrage: 'bas', sur: 'sol', assombrir: 0 },
    { nom: 'Étai envahi', image: 'etai_envahi.png', largeur: 150, ancrage: 'bas', sur: 'sol', foret: true },
    { nom: 'Lanterne', image: 'lanterne.png', largeur: 50, ancrage: 'haut', sur: 'plafond', assombrir: 0, balancement: 3, lumiere: {} },
    { nom: 'Lanterne moussue', image: 'lanterne_mousse.png', largeur: 50, ancrage: 'haut', sur: 'plafond', assombrir: 0.15, balancement: 3, lumiere: { couleur: '215, 225, 110' } },
    { nom: 'Caisses', image: 'caisses.png', largeur: 170, ancrage: 'bas', sur: 'sol', assombrir: 0 },
    { nom: 'Wagonnet', image: 'wagonnet.png', largeur: 100, ancrage: 'bas', sur: 'sol', assombrir: 0 },
    { nom: 'Champignons', image: 'champignons.png', largeur: 70, ancrage: 'bas', sur: 'sol', assombrir: 0, lumiere: { couleur: 'champignon', hauteur: 0.45 } },
    { nom: 'Fougères', image: 'fougeres.png', largeur: 100, ancrage: 'bas', sur: 'sol', foret: true }
  ];
  const copie = o => JSON.parse(JSON.stringify(o));
  const prochainId = S => { S.prochain = (S.prochain || 0) + 1; return 'ajout-' + S.prochain; };
  const ordreLitteral = ['id', 'image', 'bande', 'x', 'x0', 'x1', 'y', 'sur', 'dy', 'ancrage', 'largeur', 'couche', 'assombrir', 'balancement', 'lumiere', 'miroir', 'masque', 'enfoncement', 'fondu'];
  const litteral = o => '{ ' + ordreLitteral.filter(k => o[k] !== undefined).map(k => k + ': ' + (typeof o[k] === 'object' ? JSON.stringify(o[k]) : (typeof o[k] === 'string' ? "'" + o[k] + "'" : o[k]))).join(', ') + ' }';
  const nomCouche = c => ({ arriere: 'arrière', avant: 'avant' }[c] || 'normal');
  const editeur = {
    liste, estBande, typeDe, rect: rectDe, modeles: MODELES,
    estAjout: (n, id) => !!(surcharges[n] && (surcharges[n].ajouts || []).some(o => o.id === id)),
    // identifiants des objets visibles sous le point (x, y) de la salle, du plus devant au plus derrière
    sous(room, x, y) {
      const l = liste(room.numero), ids = [];
      for (let i = l.length - 1; i >= 0; i--) {
        const o = l[i]; if (o.masque) continue;
        const r = rectDe(room, o);
        if (r && x >= r.x - 3 && x <= r.x + r.w + 3 && y >= r.y - 3 && y <= r.y + r.h + 3) ids.push(o.id);
      }
      return ids;
    },
    instantane(n) { historique.push(JSON.stringify([n, surcharges[n] || { obj: {}, ordre: null, ajouts: [] }])); },
    oublierAncien() { historique.shift(); },
    modifier(n, id, patch) { const S = surchargeDe(n); S.obj[id] = Object.assign(S.obj[id] || {}, patch); sauverSurcharges(); },
    remettre(n, id) { const S = surchargeDe(n); delete S.obj[id]; sauverSurcharges(); },
    annuler() { const h = historique.pop(); if (!h) return false; const [n, S] = JSON.parse(h); surcharges[n] = S; sauverSurcharges(); return true; },
    reinitialiser() { surcharges = {}; historique.length = 0; sauverSurcharges(); },
    deplacerOrdre(n, id, delta) {                          // delta < 0 : plus derrière ; delta > 0 : plus devant
      const ids = liste(n).map(o => o.id), i = ids.indexOf(id), j = Math.max(0, Math.min(ids.length - 1, i + delta));
      if (i < 0 || i === j) return;
      ids.splice(j, 0, ids.splice(i, 1)[0]);
      surchargeDe(n).ordre = ids; sauverSurcharges();
    },
    // ajoute un objet du catalogue au point (cx, cy) de la salle (centre de la vue) ; renvoie son id
    ajouter(room, indice, cx, cy) {
      const n = room.numero, m = MODELES[indice], S = surchargeDe(n), img = images[m.image];
      const h = img ? m.largeur * img.height / img.width : m.largeur;
      const o = { id: prochainId(S), image: m.image, largeur: m.largeur, couche: 'normal', x: Math.round(cx) };
      if (m.lumiere) o.lumiere = copie(m.lumiere);
      if (m.balancement) o.balancement = m.balancement;
      if (typeof m.assombrir === 'number') o.assombrir = m.assombrir;
      else if (n === 1 && m.foret) o.assombrir = CONFIG.FORET_ASSOMBRIR;           // salle 1 : les images de forêt sont assombries comme dans la salle 2
      if (n === 2) {                                        // salle 2 : posé au sol / accroché au plafond, écart vertical dy
        o.sur = m.sur;
        const r = rectForet(Object.assign({ dy: 0 }, o), room);
        o.dy = Math.round(cy - (r.y + r.h / 2));
      } else {                                              // salle 1 : position y absolue (le centre de l'objet est au point choisi)
        o.ancrage = m.ancrage;
        o.y = Math.round(m.ancrage === 'haut' ? cy - h / 2 : cy + h / 2);
      }
      S.ajouts.push(o); sauverSurcharges();
      return o.id;
    },
    // copie d'un objet (du code ou ajouté), légèrement décalée ; renvoie le nouvel id (null si impossible : rails de la salle 1)
    dupliquer(room, id) {
      const n = room.numero, o = liste(n).find(x => x.id === id);
      if (!o || typeDe(o) === 'fixe') return null;
      const S = surchargeDe(n), c = copie(o);
      c.id = prochainId(S);
      if (c.bande) { c.x0 += 40; c.x1 += 40; } else c.x += 24;
      S.ajouts.push(c); sauverSurcharges();
      return c.id;
    },
    // supprime un objet AJOUTÉ (jamais un objet du code : on le masque) ; renvoie vrai si supprimé
    supprimer(n, id) {
      const S = surchargeDe(n), i = S.ajouts.findIndex(o => o.id === id);
      if (i < 0) return false;
      S.ajouts.splice(i, 1); delete S.obj[id];
      if (Array.isArray(S.ordre)) S.ordre = S.ordre.filter(x => x !== id);
      sauverSurcharges();
      return true;
    },
    compter() {
      let c = 0;
      for (const n in surcharges) c += Object.keys(surcharges[n].obj || {}).length + (surcharges[n].ajouts || []).length + (Array.isArray(surcharges[n].ordre) ? 1 : 0);
      return c;
    },
    // texte lisible de toutes les modifications du décor, à coller dans la conversation
    exporter() {
      const lignes = [];
      for (const n of [1, 2]) {
        const S = surcharges[n]; if (!S) continue;
        const l = liste(n), mod = Object.keys(S.obj || {}), ajoutes = (S.ajouts || []).map(o => o.id);
        for (const o of l) {                                // objets du code modifiés
          if (!mod.includes(o.id) || ajoutes.includes(o.id)) continue;
          const t = typeDe(o), morceaux = [];
          if (t === 'objet') {
            morceaux.push('x ' + Math.round(o.x));
            if (o.sur) morceaux.push('écart au ' + (o.sur === 'sol' ? 'sol' : 'plafond') + ' ' + Math.round(o.dy || 0));
            else morceaux.push('y ' + Math.round(o.y));
            morceaux.push('largeur ' + Math.round(o.largeur), 'miroir ' + (o.miroir ? 'oui' : 'non'));
          } else if (t === 'bande') {
            morceaux.push('début ' + Math.round(o.x0), 'fin ' + Math.round(o.x1), 'décalage vertical ' + Math.round(o.dy || 0), 'largeur du motif ' + Math.round(o.largeur));
          }
          morceaux.push('couche ' + nomCouche(o.couche));
          if (typeof o.assombrir === 'number') morceaux.push('assombri ' + o.assombrir);
          if (o.sur && t === 'objet' && DECOR_SALLE2.find(b => b.id === o.id) && DECOR_SALLE2.find(b => b.id === o.id).sur !== o.sur) morceaux.push('accroché au ' + (o.sur === 'sol' ? 'sol' : 'plafond'));
          morceaux.push('masqué ' + (o.masque ? 'oui' : 'non'), 'ordre ' + (l.indexOf(o) + 1) + '/' + l.length);
          lignes.push('SALLE ' + n + ' — ' + (o.image || o.bande) + ' (id ' + o.id + ') : ' + morceaux.join(', '));
        }
        for (const o of l) {                                // objets ajoutés : une ligne prête à recopier dans la liste du code
          if (!ajoutes.includes(o.id)) continue;
          const o2 = Object.assign({}, o);
          if (!o2.masque) delete o2.masque; if (!o2.miroir) delete o2.miroir;
          lignes.push('AJOUT SALLE ' + n + ' : ' + litteral(o2) + '   // ordre ' + (l.indexOf(o) + 1) + '/' + l.length);
        }
        if (Array.isArray(S.ordre)) lignes.push('ORDRE DE DESSIN SALLE ' + n + ' (de l\'arrière vers l\'avant) : ' + l.map(o => o.id).join(', '));
      }
      return lignes.length ? 'DÉCOR — modifications faites avec l\'éditeur\n' + lignes.join('\n') : 'Aucune modification.';
    }
  };

  function dessinerForet(ctx, cam, room, couche) {
    if (!CONFIG.FORET_DECOR) return;
    for (const o of liste(2)) {
      if (o.masque || (o.couche || 'normal') !== couche) continue;
      if (o.bande) { dessinerBandeForet(ctx, cam, room, o); continue; }
      const r = rectForet(o, room);
      if (r.x > cam.x + CONFIG.W || r.x + r.w < cam.x || r.y > cam.y + CONFIG.H || r.y + r.h < cam.y) continue;
      const img = spriteForet(o.image, assombrirForet(o));
      if (!img) continue;
      if (o.miroir) { ctx.save(); ctx.translate(2 * o.x, 0); ctx.scale(-1, 1); }   // miroir autour de l'axe vertical de l'objet
      const amp = (o.balancement || 0) * CONFIG.BALANCEMENT / 3;
      if (amp) {   // balancement autour du point d'accroche (haut de l'objet), comme les lanternes de la salle 1
        const angle = amp * Math.sin(2 * Math.PI * performance.now() / 3500 + o.x * 0.013);
        ctx.save(); ctx.translate(o.x, r.y); ctx.rotate(angle * Math.PI / 180);
        ctx.drawImage(img, -r.w / 2, 0, r.w, r.h);
        ctx.restore();
      } else ctx.drawImage(img, r.x, r.y, r.w, r.h);
      if (o.miroir) ctx.restore();
    }
  }

  // --- Objets de décor (lanternes, étais, ...). Dessinés en coordonnées du monde.
  // couche : 'arriere' (avant les bords de roche), 'normal' ou 'avant' (devant les plateformes et le singe) ; main.js appelle une fois par couche
  function dessinerObjets(ctx, cam, room, couche) {
    couche = couche || 'normal';
    if (room && !room.decorMine) {   // les objets de DECOR sont placés pour la salle 1 ; la salle 2 a son propre décor
      if (room.numero === 2) dessinerForet(ctx, cam, room, couche);
      return;
    }
    for (const o of liste(1)) {
      if (o.masque || (o.couche || 'normal') !== couche) continue;
      const r = rectObjet(o);
      const img = (typeof o.assombrir === 'number' && o.assombrir > 0 ? spriteForet(o.image, o.assombrir) : null) || images[o.image];   // assombrissement choisi dans l'éditeur
      if (o.repetition) {            // répété horizontalement à partir du bord gauche x
        if (!img) continue;
        if (o.image === 'rails.png' && dessinerRailsSol(ctx, cam, o, img, r)) continue;   // rails qui suivent le sol
        for (let dx = 0; dx < o.repetition; dx += o.largeur) {
          const x = o.x + dx;
          if (x > cam.x + CONFIG.W || x + o.largeur < cam.x || r.y > cam.y + CONFIG.H || r.y + r.h < cam.y) continue;
          ctx.drawImage(img, x, r.y, o.largeur, r.h);
        }
        continue;
      }
      if (r.x > cam.x + CONFIG.W || r.x + r.w < cam.x || r.y > cam.y + CONFIG.H || r.y + r.h < cam.y) continue;
      if (img) {
        if (o.miroir) { ctx.save(); ctx.translate(2 * o.x, 0); ctx.scale(-1, 1); }   // miroir autour de l'axe vertical de l'objet
        const amp = (o.balancement || 0) * CONFIG.BALANCEMENT / 3;
        if (amp) {   // balancement : période ≈ 3,5 s, déphasage différent pour chaque lanterne
          const angle = amp * Math.sin(2 * Math.PI * performance.now() / 3500 + o.x * 0.013 + o.y * 0.002);
          ctx.save(); ctx.translate(o.x, r.y); ctx.rotate(angle * Math.PI / 180);
          ctx.drawImage(img, -r.w / 2, 0, r.w, r.h);
          ctx.restore();
        } else ctx.drawImage(img, r.x, r.y, r.w, r.h);
        if (o.miroir) ctx.restore();
      } else { // remplacement : petit cercle jaune
        ctx.fillStyle = '#ffcf5a'; ctx.strokeStyle = '#7a5a1a'; ctx.lineWidth = 3;
        ctx.beginPath(); ctx.arc(o.x, r.y + r.h / 2, o.largeur / 4, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
      }
    }
  }

  // positions des lumières des objets (pour lumiere.js)
  function lumieres(room) {
    if (room && room.numero === 2) {   // lampes de la salle 2 : lanternes (chaudes) et champignons (turquoise)
      if (!CONFIG.FORET_DECOR) return [];
      return liste(2).filter(o => o.lumiere && !o.masque).map(o => {
        const r = rectForet(o, room), l = o.lumiere;
        const champignon = l.couleur === 'champignon';
        return { x: o.x, y: r.y + r.h * (l.hauteur || 0.55), couleur: champignon ? CONFIG.CHAMPIGNON_COULEUR : l.couleur,
                 rayon: l.rayon || (champignon ? CONFIG.CHAMPIGNON_RAYON : undefined), force: l.force || (champignon ? 0.6 : undefined) };
      });
    }
    return liste(1).filter(o => o.lumiere && !o.masque).map(o => {
      const r = rectObjet(o);
      return { x: o.x, y: r.y + r.h * 0.55 };
    });
  }

  // --- Arrière-plan du puits (zone x ≈ 1400 à 2500, y ≈ 0 à 2120 de la salle 1) : cadres de boisage sur 2 plans de profondeur,
  // chaînes qui se balancent, lumière froide en haut et assombrissement vers le bas. Réglages PUITS_* dans src/config.js (0 coupe).
  const ZONE_PUITS = { x0: 1400, x1: 2500, y0: 0, y1: 2120 };
  // Cadres : y = dessus de la traverse ; plan 1 = devant (grand), plan 2 = derrière (petit, plus sombre) ; chaines : positions 0..1 et longueurs.
  // Les cadres à y = 370, 1070 et 1870 portent les lanternes du puits (accrochées juste sous leur traverse).
  const CADRES_PUITS = [
    { y: 370,  plan: 1, chaines: [{ f: 0.12, l: 150 }, { f: 0.9, l: 110 }] },
    { y: 720,  plan: 2, chaines: [{ f: 0.3, l: 120 }, { f: 0.7, l: 80 }] },
    { y: 1070, plan: 1, chaines: [{ f: 0.15, l: 130 }, { f: 0.88, l: 170 }] },
    { y: 1440, plan: 2, chaines: [{ f: 0.25, l: 100 }, { f: 0.75, l: 140 }] },
    { y: 1870, plan: 1, chaines: [{ f: 0.14, l: 120 }, { f: 0.9, l: 90 }] }
  ];
  let spritesPuits = null;          // { cle, liste } préparés une seule fois (refaits si l'image ou un réglage change)

  // abscisses des deux parois du puits à la hauteur y (contour de la salle 1)
  function parois(y) {
    const xs = [];
    for (const boucle of SALLE1.outline) {
      for (let i = 0; i < boucle.length; i++) {
        const a = boucle[i], b = boucle[(i + 1) % boucle.length];
        if (a[1] === b[1] || (a[1] - y) * (b[1] - y) > 0) continue;
        const x = a[0] + (y - a[1]) / (b[1] - a[1]) * (b[0] - a[0]);
        if (x > ZONE_PUITS.x0 && x < ZONE_PUITS.x1) xs.push(x);
      }
    }
    return xs.length >= 2 ? [Math.min(...xs), Math.max(...xs)] : null;
  }

  // Bande de l'image plateforme.png répétée (une copie sur deux retournée : pas de coupure) ; vertical = bande tournée.
  function bandeBoisPuits(g, img, x, y, len, ep, vertical) {
    if (!img) { g.fillStyle = '#4a3626'; g.fillRect(x, y, vertical ? ep : len, vertical ? len : ep); return; }
    const pas = img.width * ep / img.height;
    g.save();
    if (vertical) g.transform(0, 1, 1, 0, x, y); else g.translate(x, y);
    g.beginPath(); g.rect(0, 0, len, ep); g.clip();
    for (let u = 0, i = 0; u < len; u += pas, i++) {
      g.save();
      if (i % 2) { g.translate(u + pas, 0); g.scale(-1, 1); } else g.translate(u, 0);
      g.drawImage(img, 0, 0, pas, ep);
      g.restore();
    }
    g.restore();
  }

  function fabriquerCadre(c, img) {
    const p = parois(c.y + 10);
    if (!p) return null;
    const proche = c.plan === 1, ep = proche ? 30 : 20, pw = proche ? 26 : 18, L = proche ? 170 : 110;
    const M = 40, bx = p[0] - 12, bw = p[1] - p[0] + 24, by = c.y;
    const cv = document.createElement('canvas'); cv.width = Math.ceil(bw + 2 * M); cv.height = Math.ceil(L + 2 * M);
    const g = cv.getContext('2d');
    g.translate(M - bx, M - by);
    const ombre = tracer => {                       // ombre douce sur le mur
      g.save(); g.shadowColor = 'rgba(0, 0, 0, 0.55)'; g.shadowBlur = 12; g.shadowOffsetY = 8; g.fillStyle = '#000'; tracer(); g.restore();
    };
    const poteauG = p[0] - 4, poteauD = p[1] - pw + 4;
    // jambes de force en biais (derrière les montants et la traverse)
    const jambe = (xs, sens) => {
      const e = proche ? 12 : 9, hy = proche ? 70 : 48, lx = proche ? 60 : 40;
      g.beginPath(); g.moveTo(xs, c.y + ep + hy); g.lineTo(xs, c.y + ep + hy - e - 6); g.lineTo(xs + sens * lx, c.y + ep - 1); g.lineTo(xs + sens * (lx - e - 6), c.y + ep - 1); g.closePath();
      ombre(() => g.fill()); g.fillStyle = '#3b2a1c'; g.fill(); g.lineJoin = 'round'; g.lineWidth = 3; g.strokeStyle = '#21160d'; g.stroke();
    };
    jambe(poteauG + pw, 1); jambe(poteauD, -1);
    // montants et traverse
    for (const x of [poteauG, poteauD]) {
      ombre(() => g.fillRect(x, c.y, pw, L));
      bandeBoisPuits(g, img, x, c.y, L, pw, true);
      g.lineWidth = 3; g.strokeStyle = '#21160d'; g.strokeRect(x, c.y, pw, L);
    }
    ombre(() => g.fillRect(bx, c.y, bw, ep));
    bandeBoisPuits(g, img, bx, c.y, bw, ep, false);
    g.lineWidth = 3; g.strokeStyle = '#21160d'; g.strokeRect(bx, c.y, bw, ep);
    if (!proche) { g.fillStyle = 'rgba(8, 12, 24, 0.5)'; g.fillRect(bx - 4, c.y - 4, bw + 8, L + 8); }   // plan lointain : plus sombre
    return { cv, x: bx - M, y: by - M, c, p, ep, proche };
  }

  function dessinerChaine(ctx, x, y, l, angle, proche) {
    ctx.save(); ctx.translate(x, y); ctx.rotate(angle);
    ctx.globalAlpha *= proche ? 1 : 0.65;
    for (let yy = 0, k = 0; yy < l; yy += 7, k++) {
      ctx.lineWidth = 2; ctx.strokeStyle = '#25252a'; ctx.beginPath();
      ctx.ellipse(0, yy + 4, k % 2 ? 1.6 : 3, 4.5, 0, 0, 7); ctx.stroke();
      ctx.lineWidth = 0.8; ctx.strokeStyle = 'rgba(190, 190, 200, 0.45)'; ctx.beginPath();
      ctx.ellipse(-0.4, yy + 3.6, k % 2 ? 1.2 : 2.4, 3.8, 0, 3.5, 5.2); ctx.stroke();
    }
    ctx.restore();
  }

  // --- Parois peintes et filets d'eau du puits (images paroi_puits_1/2/3.png et eau_puits.png).
  // Les parois sont posées en tranches de 8 px qui suivent le contour des deux murs du puits (profil calculé une seule fois) ;
  // les colonnes sont répétées en miroir vertical (raccords sans coupure). Réglages PUITS_PAROIS, PUITS_PAROI_LARGEUR, PUITS_EAU,
  // PUITS_EAU_VITESSE dans src/config.js (0 coupe). Sans les images : rien n'est dessiné.
  const PAS_PAROI = 8;
  // Segments de paroi : y0 = début (le segment va jusqu'au suivant), v = variante (1, 2 ou 3 = colonne à planches).
  const SEGMENTS_PAROI = [{ y0: 0, v: 1 }, { y0: 350, v: 2 }, { y0: 700, v: 1 }, { y0: 1050, v: 2 }, { y0: 1350, v: 3 }, { y0: 1700, v: 1 }];
  // Filets d'eau : y = haut, h = hauteur dessinée, cote = 'g' (paroi gauche) ou 'd' (paroi droite)
  const EAU_PUITS = [
    { y: 230,  h: 380, cote: 'g' }, { y: 640,  h: 340, cote: 'd' }, { y: 1020, h: 400, cote: 'g' },
    { y: 1400, h: 360, cote: 'd' }, { y: 1750, h: 340, cote: 'g' }
  ];
  let mursPuits = null;               // { g: [...], d: [...] } abscisse des parois tous les PAS_PAROI px depuis ZONE_PUITS.y0

  function profilMurs() {
    const n = Math.ceil((ZONE_PUITS.y1 - ZONE_PUITS.y0) / PAS_PAROI) + 1, g = [], d = [];
    for (let i = 0; i < n; i++) {
      const p = parois(ZONE_PUITS.y0 + i * PAS_PAROI + 1);
      g.push(p ? p[0] : null); d.push(p ? p[1] : null);
    }
    for (const t of [g, d]) {                          // trous éventuels : on recopie la valeur voisine ; puis lissage ±2 échantillons
      for (let i = 0; i < n; i++) if (t[i] === null) t[i] = t[i - 1] !== undefined && t[i - 1] !== null ? t[i - 1] : null;
      for (let i = n - 1; i >= 0; i--) if (t[i] === null) t[i] = t[i + 1];
      const brut = t.slice();
      for (let i = 0; i < n; i++) {
        let somme = 0, nb = 0;
        for (let j = Math.max(0, i - 2); j <= Math.min(n - 1, i + 2); j++) { somme += brut[j]; nb++; }
        t[i] = somme / nb;
      }
    }
    return g[0] === null ? null : { g, d };
  }
  const murAt = (tab, y) => { const t = (y - ZONE_PUITS.y0) / PAS_PAROI, i = Math.min(tab.length - 2, Math.max(0, Math.floor(t))); return tab[i] + (tab[i + 1] - tab[i]) * (t - i); };

  function dessinerParoisPuits(ctx, cam) {
    if (!mursPuits) mursPuits = profilMurs() || false;
    if (!mursPuits) return;
    const W = CONFIG.PUITS_PAROI_LARGEUR, haut = cam.y - PAS_PAROI, bas = cam.y + CONFIG.H + PAS_PAROI;
    SEGMENTS_PAROI.forEach((seg, i) => {
      const img = images['paroi_puits_' + seg.v + '.png'];
      if (!img) return;
      const fin = (i + 1 < SEGMENTS_PAROI.length ? SEGMENTS_PAROI[i + 1].y0 + 24 : 2050);   // recouvre le segment suivant de 24 px ; s'arrête avant l'ouverture du puits dans la chambre (le contour s'écarte brusquement)
      const k = img.width / W, hauteurSrc = PAS_PAROI * k;
      const debut = Math.max(seg.y0, Math.floor(haut / PAS_PAROI) * PAS_PAROI);
      for (let y = debut; y < Math.min(fin, bas); y += PAS_PAROI) {
        const v0 = ((y - seg.y0) * k) % (2 * img.height);
        const v = v0 > img.height ? 2 * img.height - v0 - hauteurSrc : v0;             // miroir vertical : raccord continu
        const sy = Math.max(0, Math.min(img.height - hauteurSrc, v));
        ctx.globalAlpha = Math.min(1, CONFIG.PUITS_PAROIS) * (i > 0 && y - seg.y0 < 24 ? (y - seg.y0 + PAS_PAROI) / 32 : 1);
        for (const cote of ['g', 'd']) {
          const x = murAt(mursPuits[cote], y + PAS_PAROI / 2);
          if (cote === 'g') ctx.drawImage(img, 0, sy, img.width, hauteurSrc, x - 0.45 * W, y, W, PAS_PAROI + 0.5);
          else {                                                                       // paroi droite : image retournée
            ctx.save(); ctx.translate(x + 0.45 * W, y); ctx.scale(-1, 1);
            ctx.drawImage(img, 0, sy, img.width, hauteurSrc, 0, 0, W, PAS_PAROI + 0.5);
            ctx.restore();
          }
        }
      }
    });
    ctx.globalAlpha = 1;
  }

  function dessinerEauPuits(ctx, cam, t) {
    const img = images['eau_puits.png'];
    if (!img || !mursPuits) return;
    const L = 110, Ht = img.height * L / img.width, ligne = 12;           // largeur dessinée, hauteur d'une copie, hauteur d'une rangée
    for (const e of EAU_PUITS) {
      if (e.y > cam.y + CONFIG.H || e.y + e.h < cam.y) continue;
      const x = e.cote === 'g' ? murAt(mursPuits.g, e.y + e.h / 2) + 8 : murAt(mursPuits.d, e.y + e.h / 2) - 8 - L;
      const decal = t * 30 * CONFIG.PUITS_EAU_VITESSE + e.y;            // défilement vers le bas (px par seconde)
      for (let r = 0; r < e.h; r += ligne) {
        const y = e.y + r;
        if (y > cam.y + CONFIG.H || y + ligne < cam.y) continue;
        let v = (r - decal) % (2 * Ht); if (v < 0) v += 2 * Ht;           // copies répétées en miroir : le filet reste continu
        const vv = v > Ht ? 2 * Ht - v - ligne : v;
        const fondu = Math.min(1, r / 48, (e.h - r) / 48);              // fondu en haut et en bas du filet
        ctx.globalAlpha = Math.max(0, fondu) * 0.85 * Math.min(1, CONFIG.PUITS_EAU);
        const sy = Math.max(0, Math.min(Ht - ligne, vv)) * img.width / L;
        ctx.drawImage(img, 0, sy, img.width, ligne * img.width / L, x, y, L, ligne + 0.5);
      }
    }
    ctx.globalAlpha = 1;
  }

  // À appeler dans le repère du monde, juste après drawRoom (avant les bords de roche, les objets, les plateformes et le singe).
  function dessinerPuits(ctx, cam, room) {
    const Z = ZONE_PUITS;
    if (!room.decorMine || !room.chemin || typeof SALLE1 === 'undefined' || !SALLE1.outline) return;
    if (cam.x > Z.x1 || cam.x + CONFIG.W < Z.x0 || cam.y > Z.y1 || cam.y + CONFIG.H < Z.y0) return;
    const img = images['plateforme.png'] || null;
    const cle = (img ? 1 : 0) + '|' + CONFIG.PUITS_CADRES;
    if (!spritesPuits || spritesPuits.cle !== cle) {
      spritesPuits = { cle, liste: CONFIG.PUITS_CADRES > 0 ? CADRES_PUITS.map(c => fabriquerCadre(c, img)).filter(Boolean) : [] };
    }
    const t = performance.now() / 1000;
    ctx.save();
    ctx.clip(room.chemin, 'evenodd');
    if (CONFIG.PUITS_PAROIS > 0) dessinerParoisPuits(ctx, cam);     // parois peintes, puis filets d'eau, puis cadres et chaînes
    if (CONFIG.PUITS_EAU > 0) dessinerEauPuits(ctx, cam, t);
    // plan lointain d'abord, puis plan proche
    for (const plan of [2, 1]) {
      for (const s of spritesPuits.liste) {
        if (s.c.plan !== plan) continue;
        if (s.y > cam.y + CONFIG.H || s.y + s.cv.height < cam.y - 250) continue;   // visible (les chaînes pendent sous le cadre)
        ctx.globalAlpha = Math.min(1, CONFIG.PUITS_CADRES);
        ctx.drawImage(s.cv, s.x, s.y);
        if (CONFIG.PUITS_CHAINES > 0) {
          const larg = s.p[1] - s.p[0];
          s.c.chaines.forEach((ch, i) => {
            const angle = 0.05 * CONFIG.PUITS_CHAINES * Math.sin(t * 1.1 + s.c.y * 0.01 + i * 2);
            dessinerChaine(ctx, s.p[0] + ch.f * larg, s.c.y + s.ep - 2, ch.l * Math.min(1, CONFIG.PUITS_CHAINES), angle, s.proche);
          });
        }
        ctx.globalAlpha = 1;
      }
    }
    // profondeur : le puits s'assombrit vers le bas (puis s'éclaircit en débouchant dans la chambre) ; lumière froide en haut
    const larg = Z.x1 - Z.x0, haut = Z.y1 - Z.y0;
    if (CONFIG.PUITS_PROFONDEUR > 0) {
      const d = ctx.createLinearGradient(0, Z.y0, 0, Z.y1);
      d.addColorStop(0, 'rgba(0, 0, 0, 0)'); d.addColorStop(0.2, 'rgba(0, 0, 0, 0)');
      d.addColorStop(0.7, 'rgba(0, 0, 0, ' + CONFIG.PUITS_PROFONDEUR + ')'); d.addColorStop(1, 'rgba(0, 0, 0, 0)');
      ctx.fillStyle = d; ctx.fillRect(Z.x0, Z.y0, larg, haut);
    }
    if (CONFIG.PUITS_LUMIERE > 0) {
      const l = ctx.createLinearGradient(0, Z.y0, 0, Z.y0 + 600);
      l.addColorStop(0, 'rgba(170, 200, 230, ' + CONFIG.PUITS_LUMIERE + ')'); l.addColorStop(1, 'rgba(170, 200, 230, 0)');
      ctx.fillStyle = l; ctx.fillRect(Z.x0, Z.y0, larg, 600);
    }
    ctx.restore();
  }

  return { images, DECOR, dessinerPuits, dessinerRoche, dessinerFond, dessinerObjets, dessinerBords, lumieres, degrade, limitesSalle, editeur, tuileBoisage: nom => tuiles[nom] || null };
})();
