// La salle : contour généré depuis le dessin (src/salle1.js). Pas de plateformes pour l'instant.

// Les deux salles sont construites UNE fois (chacune garde son propre chemin de contour en cache).
// Salle de départ : la salle 1 par défaut, la salle 2 avec http://localhost:8000/?salle=2 (pour les tests).
const NUMERO_SALLE = new URLSearchParams(location.search).get('salle') === '2' ? 2 : 1;

function construireSalle(numero) {
  const S = numero === 2 ? SALLE2 : SALLE1;
  const w = S.width, h = S.height, m = 200;
  return {
    numero, width: w, height: h, spawn: S.spawn,
    outline: S.outline, exits: S.exits,
    decorMine: numero === 1,   // puits, rails, caisses, plateformes : décor propre à la salle 1
    fixes: S.solids,
    // murs invisibles autour de la salle : ils bloquent aussi les sorties qui ne sont reliées à aucune salle
    murs: [{ x: -m, y: -m, w: m, h: h + 2 * m }, { x: w, y: -m, w: m, h: h + 2 * m },
           { x: -m, y: -m, w: w + 2 * m, h: m }, { x: -m, y: h, w: w + 2 * m, h: m }],
    solids: []
  };
}

// (Re)construit les collisions d'une salle : contour + escalier de plateformes de la salle 1 (src/plateformes.js) + murs invisibles.
// Rappelée par l'éditeur après chaque modification des plateformes.
function reconstruireSolides(salle) {
  salle.solids = [].concat(salle.fixes, salle.numero === 1 ? PLATEFORMES : [], salle.murs);
}

const SALLES = { 1: construireSalle(1), 2: construireSalle(2) };
reconstruireSolides(SALLES[1]); reconstruireSolides(SALLES[2]);
let ROOM = SALLES[NUMERO_SALLE];   // salle active (variable globale lue par tous les fichiers)

// Liaisons entre salles : salle -> côté de sortie -> { vers: salle d'arrivée, cote: côté d'arrivée }.
// Les sorties absentes de cette table (haut et gauche de la salle 1, droite de la salle 2) restent fermées.
const LIAISONS = {
  1: { droite: { vers: 2, cote: 'gauche' } },
  2: { gauche: { vers: 1, cote: 'droite' } }
};

// Passe dans une autre salle : le singe arrive à ENTREE_RETRAIT px à l'intérieur du bord, à la même hauteur
// de pieds par rapport au sol de la sortie (bord bas de la zone de sortie), avec la même vitesse.
function changerSalle(player, lien, sortieDepart) {
  const vers = SALLES[lien.vers];
  const arrivee = vers.exits.find(e => e.cote === lien.cote);
  if (!arrivee) return false;
  const auDessusDuSol = sortieDepart.fin - (player.y + player.h);   // hauteur des pieds au-dessus du sol de la sortie
  ROOM = vers;
  player.x = lien.cote === 'gauche' ? CONFIG.ENTREE_RETRAIT : vers.width - player.w - CONFIG.ENTREE_RETRAIT;
  player.y = Math.max(arrivee.debut, Math.min(arrivee.fin - player.h, arrivee.fin - auDessusDuSol - player.h));
  // sécurité : si on se retrouve un peu dans le sol, on remonte (au plus 40 px)
  const dans = () => vers.solids.some(s => player.x < s.x + s.w && player.x + player.w > s.x && player.y < s.y + s.h && player.y + player.h > s.y);
  for (let i = 0; i < 40 && dans(); i++) player.y -= 1;
  return true;
}

// Plateformes et piliers : bois de mine peint (réglages PLATEFORME_* dans src/config.js, champs mousse / chaines / jambe dans src/plateformes.js).
// Chaque élément est dessiné UNE fois dans un petit canvas (sprite) ; ensuite, un simple drawImage par image.
// Dessinés dans la grotte seulement (la partie qui entre dans la roche ne se voit pas). Les collisions ne dépendent pas de ce dessin.
const SPRITES_PLATEFORMES = { cle: null, piliers: [], dalles: [] };

// Petit générateur aléatoire à graine (mêmes plateformes à chaque lancement)
function aleaPlateforme(graine) {
  let a = graine >>> 0;
  return () => { a = (a + 0x6D2B79F5) >>> 0; let t = Math.imul(a ^ (a >>> 15), 1 | a); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
}

// Rectangle aux bords légèrement tremblés (±amp px) ; chemin seulement, sans remplir.
function cheminTremble(g, x, y, w, h, alea, amp) {
  const pts = [], pas = 14, j = () => (alea() * 2 - 1) * amp;
  for (let t = 0; t < w; t += pas) pts.push([x + t, y + (t ? j() : 0)]);
  for (let t = 0; t < h; t += pas) pts.push([x + w + (t ? j() : 0), y + t]);
  for (let t = 0; t < w; t += pas) pts.push([x + w - t, y + h + (t ? j() : 0)]);
  for (let t = 0; t < h; t += pas) pts.push([x + (t ? j() : 0), y + h - t]);
  g.beginPath();
  pts.forEach(([px, py], i) => (i ? g.lineTo(px, py) : g.moveTo(px, py)));
  g.closePath();
}

// Fabrique un sprite pour la boîte visuelle (bx, by, bw, bh) ; dessiner(g) travaille en coordonnées de la salle.
function spritePlateforme(bx, by, bw, bh, dessiner) {
  const M = 40, cv = document.createElement('canvas');
  cv.width = Math.ceil(bw + 2 * M); cv.height = Math.ceil(bh + 2 * M);
  const g = cv.getContext('2d');
  g.translate(M - bx, M - by);
  dessiner(g);
  return { cv, x: bx - M, y: by - M };
}

function remplirBois(g, bois, rotation, repli) {
  if (!bois) return repli;                                  // sans la texture : couleur unie
  const m = g.createPattern(bois, 'repeat');
  if (m.setTransform) m.setTransform(new DOMMatrix().rotate(rotation).scale(0.3));
  return m;
}

function clou(g, x, y) {
  g.fillStyle = '#241810'; g.beginPath(); g.arc(x, y, 2.2, 0, 7); g.fill();
  g.fillStyle = 'rgba(255, 225, 170, 0.55)'; g.beginPath(); g.arc(x - 0.6, y - 0.7, 0.9, 0, 7); g.fill();
}

function ombrePlateforme(g, trace) {                        // ombre douce posée sur le mur de fond
  const o = CONFIG.PLATEFORME_OMBRE;
  if (!(o > 0)) return;
  g.save();
  g.shadowColor = 'rgba(0, 0, 0, ' + (0.6 * Math.min(1, o)) + ')'; g.shadowBlur = 12; g.shadowOffsetY = 10;
  g.fillStyle = '#000'; trace(); g.fill();
  g.restore();
}

// Bande de l'image plateforme.png répétée sur `len` px, épaisseur `ep` ; une copie sur deux est retournée (pas de coupure visible).
// vertical = vrai : la bande est tournée (pilier). Le dessin est coupé exactement à la longueur voulue.
function bandeImage(g, img, x, y, len, ep, vertical, decalage) {
  const k = ep / img.height, pas = img.width * k;
  g.save();
  if (vertical) g.transform(0, 1, 1, 0, x, y); else g.translate(x, y);   // vertical : (u, v) -> (x + v, y + u)
  g.beginPath(); g.rect(0, 0, len, ep); g.clip();
  let i = 0;
  for (let u = -decalage; u < len; u += pas, i++) {
    g.save();
    if (i % 2) { g.translate(u + pas, 0); g.scale(-1, 1); } else g.translate(u, 0);
    g.drawImage(img, 0, 0, pas, ep);
    g.restore();
  }
  g.restore();
}

function fabriquerDalle(p, graine, bois, img) {
  const alea = aleaPlateforme(graine);
  const T = img ? 30 : p.h;                                  // épaisseur dessinée (l'image est un peu plus épaisse que la collision de 20 px)
  const chaine = p.chaines && CONFIG.PLATEFORME_CHAINES > 0 ? Math.round(44 * CONFIG.PLATEFORME_CHAINES) : 0;
  return spritePlateforme(p.x - 4, p.y - 12, p.w + 8, T + 30 + chaine, g => {
    const trace = () => cheminTremble(g, p.x, p.y, p.w, T, aleaPlateforme(graine + 1), 1);
    ombrePlateforme(g, trace);
    // chaînes qui pendent sous la dalle (derrière le bois)
    if (chaine) {
      for (const f of p.chaines) {
        const cx = p.x + f * p.w;
        for (let y = p.y + T - 2, k = 0; y < p.y + T + chaine; y += 7, k++) {
          g.lineWidth = 2; g.strokeStyle = '#25252a'; g.beginPath();
          g.ellipse(cx, y + 4, k % 2 ? 1.6 : 3, 4.5, 0, 0, 7); g.stroke();
          g.lineWidth = 0.8; g.strokeStyle = 'rgba(190, 190, 200, 0.45)'; g.beginPath();
          g.ellipse(cx - 0.4, y + 3.6, k % 2 ? 1.2 : 2.4, 3.8, 0, 3.5, 5.2); g.stroke();
        }
      }
    }
    if (img) {                                              // image peinte (bois des étais, plus sombre) : rivets, mousse et contour sont dans l'image
      bandeImage(g, img, p.x, p.y, p.w, T, false, alea() * img.width * (T / img.height));
      g.fillStyle = '#1d130c'; g.fillRect(p.x, p.y + 1, 3, T - 2); g.fillRect(p.x + p.w - 3, p.y + 1, 3, T - 2);   // bouts de la dalle
      return;
    }
    // planches (repli sans l'image)
    trace(); g.fillStyle = remplirBois(g, bois, 90, '#6b5236'); g.fill();
    g.save(); trace(); g.clip();
    g.fillStyle = 'rgba(70, 40, 18, 0.30)'; g.fillRect(p.x, p.y, p.w, p.h);                 // teinte brune
    const deg = g.createLinearGradient(0, p.y, 0, p.y + p.h);                                // dessus clair, dessous sombre
    deg.addColorStop(0, 'rgba(255, 225, 165, 0.38)'); deg.addColorStop(0.35, 'rgba(255, 225, 165, 0)');
    deg.addColorStop(1, 'rgba(0, 0, 0, 0.5)');
    g.fillStyle = deg; g.fillRect(p.x, p.y, p.w, p.h);
    g.fillStyle = 'rgba(255, 220, 160, 0.35)'; g.fillRect(p.x, p.y, p.w, 3);                // liseré du dessus
    g.fillStyle = 'rgba(25, 15, 8, 0.7)'; g.fillRect(p.x, p.y + p.h / 2 - 0.7, p.w, 1.4);   // joint entre deux planches
    // joints verticaux irréguliers
    for (let x = p.x + 30 + alea() * 30; x < p.x + p.w - 20; x += 50 + alea() * 40) g.fillRect(x, p.y + 1, 1.2, p.h / 2 - 1);
    g.restore();
    for (let x = p.x + 9; x < p.x + p.w - 6; x += 44) clou(g, x, p.y + 15);                  // clous
    clou(g, p.x + p.w - 8, p.y + 15);
    trace(); g.lineJoin = 'round'; g.lineWidth = 4; g.strokeStyle = '#2b1d11'; g.stroke();   // contour brun très sombre
    // mousse sur le dessus
    if (p.mousse && CONFIG.PLATEFORME_MOUSSE > 0) {
      const n = Math.max(1, Math.round(p.w / 18 * CONFIG.PLATEFORME_MOUSSE * p.mousse));
      for (let i = 0; i < n; i++) {
        const x = p.x + 4 + alea() * (p.w - 8), rx = 4 + alea() * 8, ry = 2.5 + alea() * 2.5;
        g.fillStyle = alea() < 0.5 ? '#4b6a2c' : '#688a3a';
        g.beginPath(); g.ellipse(x, p.y, rx, ry, 0, Math.PI, 0); g.fill();                   // touffe sur le dessus
        if (alea() < 0.4) g.fillRect(x - rx * 0.6, p.y, 2, 3 + alea() * 4);                  // petite coulure sur le côté
      }
    }
  });
}

function fabriquerPilier(p, graine, bois, img) {
  const alea = aleaPlateforme(graine);
  const jambe = p.jambe || 0, L = Math.min(52, p.h * 0.6);
  const bx = jambe < 0 ? p.x - L : p.x, bw = p.w + (jambe ? L : 0);
  return spritePlateforme(bx - 4, p.y - 4, bw + 8, p.h + 8, g => {
    if (jambe) {                                            // jambe de force en biais (du milieu du poteau vers le dessous de la dalle)
      const ex = jambe > 0 ? p.x + p.w : p.x, fx = ex + jambe * L, e = 9;
      const trace = () => { g.beginPath(); g.moveTo(ex, p.y + L); g.lineTo(ex, p.y + L - e); g.lineTo(fx - jambe * 2, p.y); g.lineTo(fx, p.y); g.lineTo(fx, p.y + 1); g.closePath(); };
      ombrePlateforme(g, trace);
      trace(); g.fillStyle = remplirBois(g, bois, 45 * jambe, '#5a4030'); g.fill();
      g.fillStyle = img ? 'rgba(20, 10, 5, 0.5)' : 'rgba(60, 35, 15, 0.3)'; g.fill();
      g.lineJoin = 'round'; g.lineWidth = 4; g.strokeStyle = '#2b1d11'; g.stroke();
    }
    const trace = () => cheminTremble(g, p.x, p.y, p.w, p.h, aleaPlateforme(graine + 1), 1);
    ombrePlateforme(g, trace);
    if (img) {                                              // pilier dans la même image que les dalles
      bandeImage(g, img, p.x, p.y, p.h, p.w, true, 0);
      g.fillStyle = 'rgba(0, 0, 0, 0.18)'; g.fillRect(p.x, p.y, p.w, p.h);
      return;
    }
    trace(); g.fillStyle = remplirBois(g, bois, 0, '#5a4030'); g.fill();
    g.save(); trace(); g.clip();
    g.fillStyle = 'rgba(60, 35, 15, 0.32)'; g.fillRect(p.x, p.y, p.w, p.h);
    const deg = g.createLinearGradient(p.x, 0, p.x + p.w, 0);                                // clair à gauche, sombre à droite
    deg.addColorStop(0, 'rgba(255, 220, 160, 0.30)'); deg.addColorStop(0.4, 'rgba(255, 220, 160, 0)'); deg.addColorStop(1, 'rgba(0, 0, 0, 0.45)');
    g.fillStyle = deg; g.fillRect(p.x, p.y, p.w, p.h);
    g.restore();
    for (const y of [p.y + 4, p.y + p.h - 18]) {            // bandes de fer à rivets
      if (y + 12 > p.y + p.h) continue;
      g.fillStyle = '#3a393e'; g.fillRect(p.x - 1, y, p.w + 2, 12);
      g.fillStyle = 'rgba(200, 200, 215, 0.35)'; g.fillRect(p.x - 1, y, p.w + 2, 2);
      g.fillStyle = '#1c1b1f'; g.strokeRect(p.x - 1, y, p.w + 2, 12);
      g.fillStyle = '#9a8f80'; g.beginPath(); g.arc(p.x + 4, y + 6.5, 1.3, 0, 7); g.arc(p.x + p.w - 4, y + 6.5, 1.3, 0, 7); g.fill();
    }
    trace(); g.lineJoin = 'round'; g.lineWidth = 4; g.strokeStyle = '#2b1d11'; g.stroke();
  });
}

// Appelée par src/main.js APRÈS les objets du décor : les plateformes sont un plan devant le décor (étais, caisses, lanternes), derrière le singe.
function dessinerPlateformes(ctx, room) {
  if (!(CONFIG.PLATEFORME_OPACITE > 0)) return;
  const cible = SPRITES_PLATEFORMES, bois = (Decor.images || {})['bois_planches.png'] || null;
  const img = (Decor.images || {})['plateforme.png'] || null;
  const cle = [PlateformesEdit.version, bois ? 1 : 0, img ? 1 : 0, CONFIG.PLATEFORME_OMBRE, CONFIG.PLATEFORME_MOUSSE, CONFIG.PLATEFORME_CHAINES].join('|');
  if (cible.cle !== cle) {                                   // préparés une seule fois (refaits si la texture arrive ou si un réglage change)
    cible.cle = cle;
    cible.piliers = PILIERS.map((p, i) => fabriquerPilier(p, 100 + i, bois, img));
    cible.dalles = PLATEFORMES.map((p, i) => fabriquerDalle(p, 200 + i, bois, img));
  }
  ctx.save();
  ctx.clip(room.chemin, 'evenodd');
  ctx.globalAlpha = Math.min(1, CONFIG.PLATEFORME_OPACITE);
  for (const s of cible.piliers) ctx.drawImage(s.cv, s.x, s.y);   // piliers (derrière les dalles)
  for (const s of cible.dalles) ctx.drawImage(s.cv, s.x, s.y);
  ctx.restore();
}

function drawRoom(ctx, room, cam) {
  // rocher (texture ou couleur de remplacement)
  if (PLANS.roche) Decor.dessinerRoche(ctx, cam);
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
  // contour de la grotte (trait brun foncé ; invisible par défaut, voir CONTOUR_EPAISSEUR dans src/config.js)
  if (CONFIG.CONTOUR_EPAISSEUR > 0) {
    ctx.strokeStyle = '#3d2d1c'; ctx.lineWidth = CONFIG.CONTOUR_EPAISSEUR; ctx.lineJoin = 'round';
    ctx.stroke(room.chemin);
  }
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
