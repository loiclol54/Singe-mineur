// Éditeur de décor (version 1) : actif seulement avec ?editeur=1 dans l'adresse.
//  - bouton « ÉDIT » (ou touche E) : jeu en pause, caméra libre (glisser dans le vide, ou flèches du clavier) ;
//  - toucher / cliquer un objet le sélectionne, le glisser le déplace ; boutons : pas de 1 ou 10 px, taille, miroir,
//    devant / derrière, masquer, annuler, remettre ;
//  - panneau des plans : afficher / cacher chaque plan, ou l'afficher « seul » ;
//  - tout est enregistré dans le navigateur (voir Decor.editeur dans src/decor.js) et appliqué au jeu même hors éditeur ;
//  - « Copier le texte » donne la liste des modifications, à coller dans la conversation.
// Sans ?editeur=1, ce fichier ne crée aucun bouton ni panneau et ne fait rien.
const Editeur = (() => {
  const api = { actif: false, majCamera() {}, dessiner() {} };
  if (new URLSearchParams(location.search).get('editeur') !== '1') return api;

  const D = Decor.editeur;
  const canvas = document.getElementById('jeu');
  const PLANS_LISTE = [['roche', 'Roche'], ['fond', 'Mur de fond'], ['boisage', 'Boisage'], ['couches', 'Couches de profondeur'],
                       ['bords', 'Bords de roche'], ['puits', 'Puits (salle 1)'], ['objets', 'Objets'],
                       ['plateformes', 'Plateformes (salle 1)'], ['lumiere', 'Lumière et ambiance']];

  // --- interface (créée ici : rien dans le jeu normal) ---
  const bouton = document.createElement('button');
  bouton.id = 'edi-bouton'; bouton.type = 'button'; bouton.textContent = 'ÉDIT';
  document.body.appendChild(bouton);
  const racine = document.createElement('div');
  racine.id = 'edi';
  racine.innerHTML = `
    <div id="edi-barre">
      <button data-a="salle1">Salle 1</button><button data-a="salle2">Salle 2</button>
      <button data-a="plans">Plans</button><button data-a="objet">Objet</button>
      <span id="edi-compte" style="padding:0 6px">0 modification</span>
      <button data-a="copier">Copier le texte</button><button data-a="reset">Tout réinitialiser</button>
      <button data-a="quitter">Quitter</button>
    </div>
    <div id="edi-plans" class="edi-panneau"></div>
    <div id="edi-objet" class="edi-panneau">
      <select id="edi-liste"></select>
      <div id="edi-info"></div>
      <div class="edi-ligne"><button data-a="pas">Pas : 10 px</button><button data-a="masquer">Masquer</button></div>
      <div class="edi-ligne"><button data-rep="-1,0">◀</button><button data-rep="0,-1">▲</button><button data-rep="0,1">▼</button><button data-rep="1,0">▶</button></div>
      <div class="edi-ligne"><button data-rep="t-">Taille −</button><button data-rep="t+">Taille +</button><button data-a="miroir">Miroir</button></div>
      <div class="edi-ligne"><button data-a="derriere">⬇ Derrière</button><button data-a="devant">⬆ Devant</button></div>
      <div class="edi-ligne"><button data-a="annuler">Annuler</button><button data-a="remettre">Remettre l'objet</button></div>
    </div>
    <textarea id="edi-texte" readonly></textarea>`;
  document.body.appendChild(racine);
  const $ = id => document.getElementById(id);
  const panPlans = $('edi-plans'), panObjet = $('edi-objet'), liste = $('edi-liste'), info = $('edi-info'), texte = $('edi-texte');

  // --- état ---
  let sel = null;            // identifiant de l'objet sélectionné (dans la salle active)
  let pas = 10;              // pas des flèches (1 ou 10 px)
  let solo = null;           // plan affiché seul (ou null)
  const fleches = new Set();
  let geste = null;          // geste en cours sur le canvas
  const numero = () => ROOM.numero;
  const objetSel = () => (sel ? D.liste(numero()).find(o => o.id === sel) || null : null);

  // --- plans ---
  function majPlans() {
    panPlans.innerHTML = PLANS_LISTE.map(([id, nom]) =>
      `<div class="edi-ligne"><button data-plan="${id}" class="${PLANS[id] ? 'on' : ''}">${PLANS[id] ? '👁' : '—'}</button><span>${nom}</span><button data-solo="${id}" class="${solo === id ? 'on' : ''}">seul</button></div>`).join('')
      + '<button data-a="toutafficher" style="width:100%">Tout afficher</button>';
  }
  function toutAfficher() { solo = null; for (const [id] of PLANS_LISTE) PLANS[id] = true; majPlans(); }

  // --- rafraîchissement du panneau « objet » ---
  function rafraichir() {
    const n = numero(), l = D.liste(n);
    $('edi-compte').textContent = D.compter() + ' modification' + (D.compter() > 1 ? 's' : '');
    liste.innerHTML = '<option value="">— choisir un élément —</option>' + l.map((o, i) =>
      `<option value="${o.id}"${o.id === sel ? ' selected' : ''}>${i + 1}. ${o.id}${o.masque ? ' (masqué)' : ''}${D.estBande(o) ? ' [bande]' : ''}</option>`).join('');
    const o = objetSel();
    if (!o) { info.textContent = 'Salle ' + n + ' : touche un objet (ou choisis-le dans la liste).'; return; }
    const bande = D.estBande(o), i = l.indexOf(o);
    info.innerHTML = `<b>${o.image || o.bande}</b> (id ${o.id})<br>` + (bande
      ? 'Bande : seulement masquer / afficher et devant / derrière.<br>'
      : `x ${Math.round(o.x)} · ${o.sur ? 'écart au ' + (o.sur === 'sol' ? 'sol' : 'plafond') + ' ' + Math.round(o.dy || 0) : 'y ' + Math.round(o.y)} · largeur ${Math.round(o.largeur)}${o.miroir ? ' · miroir' : ''}<br>`)
      + `ordre ${i + 1}/${l.length}${o.masque ? ' · MASQUÉ' : ''}`;
    for (const b of panObjet.querySelectorAll('[data-rep],[data-a="miroir"]')) b.disabled = bande;
    panObjet.querySelector('[data-a="pas"]').textContent = 'Pas : ' + pas + ' px';
    panObjet.querySelector('[data-a="masquer"]').textContent = o.masque ? 'Afficher' : 'Masquer';
  }
  function selectionner(id) { sel = id; if (id) panObjet.style.display = 'block'; rafraichir(); }

  // --- actions sur l'objet sélectionné ---
  function modifier(patchDe) {
    const o = objetSel(); if (!o) return;
    D.instantane(numero()); D.modifier(numero(), o.id, patchDe(o)); rafraichir();
  }
  function deplacer(dx, dy) {
    modifier(o => (o.sur ? { x: o.x + dx, dy: (o.dy || 0) + dy } : { x: o.x + dx, y: o.y + dy }));
  }
  function action(a) {
    const o = objetSel(), n = numero();
    if (a === 'quitter') return sortir();
    if (a === 'plans') { panPlans.style.display = panPlans.style.display === 'block' ? 'none' : 'block'; majPlans(); return; }
    if (a === 'objet') { panObjet.style.display = panObjet.style.display === 'block' ? 'none' : 'block'; return; }
    if (a === 'salle1' || a === 'salle2') return allerSalle(a === 'salle1' ? 1 : 2);
    if (a === 'toutafficher') return toutAfficher();
    if (a === 'pas') { pas = pas === 10 ? 1 : 10; return rafraichir(); }
    if (a === 'annuler') { D.annuler(); return rafraichir(); }
    if (a === 'reset') { if (confirm('Tout réinitialiser ? Toutes tes modifications du décor seront perdues.')) { D.reinitialiser(); sel = null; rafraichir(); } return; }
    if (a === 'copier') return copier();
    if (!o) return;
    if (a === 'masquer') return modifier(x => ({ masque: !x.masque }));
    if (a === 'miroir') return modifier(x => ({ miroir: !x.miroir }));
    if (a === 'devant' || a === 'derriere') { D.instantane(n); D.deplacerOrdre(n, o.id, a === 'devant' ? 1 : -1); return rafraichir(); }
    if (a === 'remettre') { D.instantane(n); D.remettre(n, o.id); return rafraichir(); }
  }
  function repeter(code) {          // flèches (déplacement) et taille : ±pas
    if (code === 't-') return modifier(o => ({ largeur: Math.max(8, o.largeur - pas) }));
    if (code === 't+') return modifier(o => ({ largeur: o.largeur + pas }));
    const [dx, dy] = code.split(',').map(Number); deplacer(dx * pas, dy * pas);
  }

  function copier() {
    const t = D.exporter();
    const repli = () => { texte.value = t; texte.style.display = 'block'; texte.focus(); texte.select(); };
    if (navigator.clipboard && navigator.clipboard.writeText) navigator.clipboard.writeText(t).then(() => { texte.value = t; texte.style.display = 'block'; texte.select(); }, repli);
    else repli();
  }
  texte.addEventListener('blur', () => { texte.style.display = 'none'; });

  // --- changement de salle (pour éditer l'autre salle sans la parcourir) ---
  function allerSalle(n) {
    ROOM = SALLES[n];
    Object.assign(player, createPlayer(ROOM.spawn));
    cam.x = cam.y = 0; sel = null; rafraichir();
  }

  // --- entrer / sortir ---
  function entrer() {
    if (api.actif || (typeof passage !== 'undefined' && passage)) return;
    api.actif = true; bouton.style.display = 'none'; racine.style.display = 'block';
    panObjet.style.display = 'block'; panPlans.style.display = 'none';
    majPlans(); rafraichir();
  }
  function sortir() {
    api.actif = false; geste = null; toutAfficher(); texte.style.display = 'none';
    racine.style.display = 'none'; bouton.style.display = 'block';
  }
  bouton.addEventListener('click', entrer);
  window.addEventListener('keydown', e => {
    if (e.target && e.target.tagName === 'TEXTAREA') return;
    if (e.code === 'KeyE' && !e.repeat) { api.actif ? sortir() : entrer(); return; }
    if (api.actif && e.code.startsWith('Arrow')) { fleches.add(e.code); e.preventDefault(); }
  });
  window.addEventListener('keyup', e => fleches.delete(e.code));
  window.addEventListener('blur', () => fleches.clear());

  // --- clics sur les panneaux (délégation) ---
  racine.addEventListener('click', e => {
    const b = e.target.closest('button'); if (!b) return;
    if (b.dataset.a) return action(b.dataset.a);
    if (b.dataset.plan) { PLANS[b.dataset.plan] = !PLANS[b.dataset.plan]; solo = null; return majPlans(); }
    if (b.dataset.solo) {
      const id = b.dataset.solo;
      if (solo === id) toutAfficher(); else { solo = id; for (const [p] of PLANS_LISTE) PLANS[p] = p === id; majPlans(); }
    }
  });
  liste.addEventListener('change', () => selectionner(liste.value || null));
  // maintenir un bouton fléché ou de taille : répétition
  let minuterie = null;
  racine.addEventListener('pointerdown', e => {
    const b = e.target.closest('button[data-rep]'); if (!b || b.disabled) return;
    repeter(b.dataset.rep);
    clearInterval(minuterie); clearTimeout(minuterie);
    minuterie = setTimeout(() => { minuterie = setInterval(() => repeter(b.dataset.rep), 70); }, 380);
  });
  const finRep = () => { clearInterval(minuterie); clearTimeout(minuterie); minuterie = null; };
  window.addEventListener('pointerup', finRep); window.addEventListener('pointercancel', finRep);

  // --- gestes sur le canvas : sélectionner, déplacer un objet, déplacer la vue ---
  const echelle = () => { const r = canvas.getBoundingClientRect(); return CONFIG.ECRAN_W / r.width / CONFIG.ZOOM; };   // px de salle par px de l'écran
  function monde(e) {
    const r = canvas.getBoundingClientRect(), k = echelle();
    return { x: Math.round(cam.x) + (e.clientX - r.left) * k, y: Math.round(cam.y) + (e.clientY - r.top) * k };
  }
  canvas.addEventListener('pointerdown', e => {
    if (!api.actif || geste) return;
    const p = monde(e), sous = PLANS.objets ? D.sous(ROOM, p.x, p.y) : [];
    try { canvas.setPointerCapture(e.pointerId); } catch (_) { /* non supporté */ }
    geste = { id: e.pointerId, cx: e.clientX, cy: e.clientY, bouge: false, sous, mode: 'camera', pret: false };
    if (sous.length) {
      geste.dejaSel = sous.includes(sel);
      if (!geste.dejaSel) selectionner(sous[0]);
      geste.mode = 'objet';
      const o = objetSel();
      geste.orig = o.sur ? { x: o.x, dy: o.dy || 0 } : { x: o.x, y: o.y };
    }
    e.preventDefault();
  });
  canvas.addEventListener('pointermove', e => {
    if (!geste || e.pointerId !== geste.id) return;
    const k = echelle(), dx = e.clientX - geste.cx, dy = e.clientY - geste.cy;
    if (!geste.bouge && Math.hypot(dx, dy) < 6) return;        // sous 6 px : c'est un simple appui
    if (geste.mode === 'objet') {
      const o = objetSel(); if (!o) return;
      if (!geste.pret) { D.instantane(numero()); geste.pret = true; }
      D.modifier(numero(), o.id, o.sur ? { x: Math.round(geste.orig.x + dx * k), dy: Math.round(geste.orig.dy + dy * k) }
                                       : { x: Math.round(geste.orig.x + dx * k), y: Math.round(geste.orig.y + dy * k) });
      rafraichir();
    } else {
      cam.x -= (e.clientX - (geste.px ?? geste.cx)) * k; cam.y -= (e.clientY - (geste.py ?? geste.cy)) * k;
      borner();
    }
    geste.px = e.clientX; geste.py = e.clientY; geste.bouge = true;
  });
  const finGeste = e => {
    if (!geste || e.pointerId !== geste.id) return;
    if (!geste.bouge) {
      if (geste.mode === 'camera') selectionner(null);                       // appui dans le vide : on désélectionne
      else if (geste.dejaSel && geste.sous.length > 1) {                     // appui sur un objet déjà sélectionné, avec d'autres dessous : suivant
        selectionner(geste.sous[(geste.sous.indexOf(sel) + 1) % geste.sous.length]);
      }
    }
    geste = null;
  };
  canvas.addEventListener('pointerup', finGeste); canvas.addEventListener('pointercancel', finGeste);
  canvas.addEventListener('lostpointercapture', finGeste);

  function borner() {
    cam.x = Math.max(0, Math.min(ROOM.width - CONFIG.W, cam.x));
    cam.y = Math.max(0, Math.min(ROOM.height - CONFIG.H, cam.y));
  }
  // appelée à chaque pas de jeu en mode éditeur : flèches du clavier = déplacement de la vue
  api.majCamera = () => {
    const v = 420 * CONFIG.DT;
    if (fleches.has('ArrowLeft')) cam.x -= v; if (fleches.has('ArrowRight')) cam.x += v;
    if (fleches.has('ArrowUp')) cam.y -= v; if (fleches.has('ArrowDown')) cam.y += v;
    borner();
  };

  // --- dessin par-dessus le jeu (coordonnées d'écran avec zoom ; la caméra est appliquée ici) ---
  api.dessiner = (ctx, camera, room) => {
    if (!api.actif) return;
    ctx.save();
    ctx.translate(-Math.round(camera.x), -Math.round(camera.y));
    ctx.lineWidth = 1 / CONFIG.ZOOM * 1.5;
    for (const o of D.liste(room.numero)) {
      const r = D.rect(room, o); if (!r) continue;
      if (r.x > camera.x + CONFIG.W || r.x + r.w < camera.x || r.y > camera.y + CONFIG.H || r.y + r.h < camera.y) continue;
      const choisi = o.id === sel;
      ctx.setLineDash(choisi ? [] : [4, 3]);
      ctx.strokeStyle = choisi ? 'rgba(255, 220, 90, 1)' : (o.masque ? 'rgba(160, 160, 160, 0.9)' : 'rgba(255, 255, 255, 0.35)');
      ctx.lineWidth = (choisi ? 2.5 : 1) / CONFIG.ZOOM;
      ctx.strokeRect(r.x, r.y, r.w, r.h);
      if (choisi) {                                   // croix au point d'attache + nom
        ctx.setLineDash([]);
        ctx.beginPath(); ctx.moveTo(o.x - 6, r.y + r.h / 2); ctx.lineTo(o.x + 6, r.y + r.h / 2); ctx.moveTo(o.x, r.y + r.h / 2 - 6); ctx.lineTo(o.x, r.y + r.h / 2 + 6); ctx.stroke();
        ctx.font = (11 / CONFIG.ZOOM * 1.3) + 'px sans-serif'; ctx.fillStyle = 'rgba(255, 220, 90, 1)';
        ctx.fillText(o.id + (o.masque ? ' (masqué)' : ''), r.x, r.y - 4);
      }
    }
    ctx.restore();
  };

  bouton.style.display = 'block';
  return api;
})();
