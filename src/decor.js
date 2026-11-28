// Décor : fond lointain, roche, objets et premier plan.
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
    img.onload = () => { images[nom] = cle ? retirerVert(img) : img; motifRoche = null; };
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

  charger('fond_mine.png', false);
  charger('roche.png', false);
  charger('lanterne.png', false);
  charger('poutre.png', false);
  charger('rails.png', false);
  charger('wagonnet.png', false);
  charger('caisses.png', false);
  charger('avant_plan_haut.png', false);
  charger('avant_plan_bas.png', false);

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

  // --- Fond lointain : bouge à PARALLAX_FOND de la caméra. Position et taille en coordonnées du monde.
  function placeFond(cam, room, img) {
    const p = CONFIG.PARALLAX_FOND;
    const echelle = Math.max((CONFIG.W + p * (room.width - CONFIG.W)) / img.width,
                             (CONFIG.H + p * (room.height - CONFIG.H)) / img.height);
    return { x: cam.x - cam.x * p, y: cam.y - cam.y * p, w: img.width * echelle, h: img.height * echelle };
  }

  function dessinerFond(ctx, cam, room) {
    const img = images['fond_mine.png'];
    if (img) {
      const f = placeFond(cam, room, img);
      ctx.drawImage(img, f.x, f.y, f.w, f.h);
    } else {
      const g = ctx.createLinearGradient(0, cam.y, 0, cam.y + CONFIG.H);
      g.addColorStop(0, '#15151d'); g.addColorStop(1, '#241b16');
      ctx.fillStyle = g;
      ctx.fillRect(cam.x - 10, cam.y - 10, CONFIG.W + 20, CONFIG.H + 20);
    }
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

  // --- Premier plan : collé aux bords haut et bas de l'écran, défile à PARALLAX_AVANT de la caméra.
  // À appeler SANS le décalage de caméra (en coordonnées d'écran).
  function dessinerAvantPlan(ctx, cam) {
    for (const [nom, bas] of [['avant_plan_haut.png', false], ['avant_plan_bas.png', true]]) {
      const img = images[nom];
      if (!img) continue;
      const w = CONFIG.W, h = img.height * w / img.width;
      const y = bas ? CONFIG.H - h : 0;
      const dx = -((cam.x * CONFIG.PARALLAX_AVANT) % w);
      ctx.drawImage(img, dx, y, w, h);
      ctx.drawImage(img, dx + w, y, w, h);
    }
  }

  // positions des lumières des objets (pour lumiere.js)
  function lumieres() {
    return DECOR.filter(o => o.lumiere).map(o => {
      const r = rectObjet(o);
      return { x: o.x, y: r.y + r.h * 0.55 };
    });
  }

  return { images, DECOR, dessinerRoche, dessinerFond, dessinerObjets, dessinerAvantPlan, lumieres, placeFond };
})();
