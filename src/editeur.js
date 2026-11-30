// Éditeur de décor (version 2a) : actif seulement avec ?editeur=1 dans l'adresse.
//  - bouton « ÉDIT » (ou touche E) : jeu en pause, caméra libre (glisser dans le vide, ou flèches du clavier) ;
//  - toucher / cliquer un objet ou une bande le sélectionne, le glisser le déplace ; boutons : pas de 1 ou 10 px, taille,
//    miroir, devant / derrière, couche (arrière / normal / avant), plus / moins sombre, sol ↔ plafond, ajouter, dupliquer,
//    supprimer, masquer, annuler, remettre ; bandes (rails, racines) : début, fin, décalage, échelle ;
//  - zoom − / + (et molette) pour voir toute la salle ;
//  - panneau des plans : afficher / cacher chaque plan, ou l'afficher « seul » ; réglages des plans sans objets ;
//  - tout est enregistré dans le navigateur (voir Decor.editeur dans src/decor.js et CLE_REGLAGES dans src/config.js) et
//    appliqué au jeu même hors éditeur ;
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
  // réglages existants de src/config.js modifiables en direct : [clé, plan, libellé, pas, min, max]
  const REGLAGES = [
    ['PARALLAX_FOND', 'Mur de fond', 'Défilement du fond', 0.01, 0, 1], ['OPACITE_BRUME', 'Mur de fond', 'Brume', 0.05, 0, 1],
    ['OPACITE_BOISAGE_1', 'Boisage', 'Boisage lointain', 0.05, 0, 1], ['OPACITE_BOISAGE_2', 'Boisage', 'Boisage proche', 0.05, 0, 1],
    ['OPACITE_COUCHE_1', 'Couches', 'Couche lointaine : opacité', 0.05, 0, 1], ['OPACITE_COUCHE_2', 'Couches', 'Couche moyenne : opacité', 0.05, 0, 1],
    ['PARALLAX_COUCHE_1', 'Couches', 'Couche lointaine : défilement', 0.01, 0, 1], ['PARALLAX_COUCHE_2', 'Couches', 'Couche moyenne : défilement', 0.01, 0, 1],
    ['BORD_OPACITE', 'Bords de roche', 'Opacité', 0.05, 0, 1], ['BORD_PROFONDEUR', 'Bords de roche', 'Épaisseur (px)', 4, 20, 200],
    ['CONTOUR_EPAISSEUR', 'Bords de roche', 'Trait de contour (px)', 1, 0, 16],
    ['PUITS_CADRES', 'Puits', 'Cadres : opacité', 0.05, 0, 1], ['PUITS_PROFONDEUR', 'Puits', 'Assombrissement du bas', 0.05, 0, 1],
    ['OBSCURITE', 'Lumière', 'Obscurité', 0.05, 0, 1], ['LUMIERE_SINGE', 'Lumière', 'Rayon autour du singe', 20, 0, 600],
    ['LUMIERE_LANTERNE', 'Lumière', 'Rayon des lanternes', 20, 0, 600], ['VIGNETTE', 'Lumière', 'Vignettage', 0.05, 0, 1],
    ['POUSSIERES', 'Lumière', 'Grains de poussière', 5, 0, 200], ['LUCIOLES', 'Lumière', 'Lucioles (salle 2)', 2, 0, 60],
    ['FORET_X0', 'Forêt', 'Début du dégradé', 50, 0, 1790], ['FORET_X1', 'Forêt', 'Fin du dégradé', 50, 0, 1790],
    ['FORET_ASSOMBRIR', 'Forêt', 'Assombrissement des images', 0.05, 0, 1]
  ].filter(r => typeof CONFIG[r[0]] === 'number');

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
      <button data-a="zoom-">Zoom −</button><span id="edi-zoom" style="padding:0 2px">×1,5</span><button data-a="zoom+">Zoom +</button>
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
      <div class="edi-ligne" data-bande="1"><button data-rep="d-">Début ◀</button><button data-rep="d+">Début ▶</button></div>
      <div class="edi-ligne" data-bande="1"><button data-rep="f-">Fin ◀</button><button data-rep="f+">Fin ▶</button></div>
      <div class="edi-ligne"><button data-rep="t-" id="edi-t-">Taille −</button><button data-rep="t+" id="edi-t+">Taille +</button><button data-a="miroir">Miroir</button></div>
      <div class="edi-ligne"><button data-a="derriere">⬇ Derrière</button><button data-a="devant">⬆ Devant</button></div>
      <div class="edi-ligne"><button data-couche="arriere">Arrière</button><button data-couche="normal">Normal</button><button data-couche="avant">Avant</button></div>
      <div class="edi-ligne"><button data-a="plussombre">Plus sombre</button><button data-a="moinssombre">Moins sombre</button></div>
      <div class="edi-ligne"><button data-a="solplafond">Sol ↔ Plafond</button><button data-a="dupliquer">Dupliquer</button></div>
      <div class="edi-ligne"><select id="edi-modele"></select><button data-a="ajouter">Ajouter</button></div>
      <div class="edi-ligne"><button data-a="supprimer">Supprimer</button><button data-a="annuler">Annuler</button></div>
      <div class="edi-ligne"><button data-a="remettre" style="width:100%">Remettre l'objet comme dans le code</button></div>
    </div>
    <textarea id="edi-texte" readonly></textarea>`;
  document.body.appendChild(racine);
  const $ = id => document.getElementById(id);
  const panPlans = $('edi-plans'), panObjet = $('edi-objet'), liste = $('edi-liste'), info = $('edi-info'), texte = $('edi-texte'), modele = $('edi-modele');
  modele.innerHTML = D.modeles.map((m, i) => `<option value="${i}">${m.nom}</option>`).join('');

  // --- état ---
  let sel = null;            // identifiant de l'objet sélectionné (dans la salle active)
  let pas = 10;              // pas des flèches (1 ou 10 px)
  let solo = null;           // plan affiché seul (ou null)
  const fleches = new Set();
  let geste = null;          // geste en cours sur le canvas
  const numero = () => ROOM.numero;
  const objetSel = () => (sel ? D.liste(numero()).find(o => o.id === sel) || null : null);

  // --- annuler : une seule pile pour le décor (instantanés dans Decor.editeur) et les réglages (ancienne valeur) ---
  const pile = [];
  function empiler(entree) {
    pile.push(entree);
    if (pile.length > 200) { const e = pile.shift(); if (e.t === 'D') D.oublierAncien(); }
  }
  function inst() { empiler({ t: 'D' }); D.instantane(numero()); }
  function annuler() {
    const e = pile.pop(); if (!e) return;
    if (e.t === 'D') D.annuler(); else { CONFIG[e.cle] = e.avant; sauverReglages(); majPlans(); }
    rafraichir();
  }

  // --- zoom (voir toute la salle) : CONFIG.ZOOM, W et H changent ensemble ---
  const ZOOM0 = CONFIG.ZOOM, NIVEAUX = [ZOOM0, 1, 0.5];
  let niveau = 0, lumiereAvant = null;
  const dezoome = () => CONFIG.ZOOM !== ZOOM0;
  function appliquerZoom(z) {
    const cx = cam.x + CONFIG.W / 2, cy = cam.y + CONFIG.H / 2;
    CONFIG.ZOOM = z; CONFIG.W = CONFIG.ECRAN_W / z; CONFIG.H = CONFIG.ECRAN_H / z;
    cam.x = cx - CONFIG.W / 2; cam.y = cy - CONFIG.H / 2; borner();
    if (dezoome()) { if (lumiereAvant === null) lumiereAvant = PLANS.lumiere; PLANS.lumiere = false; }   // ses calques sont à la taille normale
    else if (lumiereAvant !== null) { PLANS.lumiere = lumiereAvant; lumiereAvant = null; }
    $('edi-zoom').textContent = '×' + String(z).replace('.', ',');
    majPlans();
  }
  function changerNiveau(d) {
    const n = Math.max(0, Math.min(NIVEAUX.length - 1, niveau + d));
    if (n !== niveau) { niveau = n; appliquerZoom(NIVEAUX[niveau]); }
  }

  // --- réglages des plans sans objets (enregistrés dans le navigateur, appliqués par src/config.js au chargement) ---
  function sauverReglages() {
    const diff = {};
    for (const [cle] of REGLAGES) if (CONFIG[cle] !== CONFIG_DEFAUT[cle]) diff[cle] = CONFIG[cle];
    try { Object.keys(diff).length ? localStorage.setItem(CLE_REGLAGES, JSON.stringify(diff)) : localStorage.removeItem(CLE_REGLAGES); } catch (e) { /* stockage refusé */ }
  }
  const nombre = v => String(Math.round(v * 1000) / 1000).replace('.', ',');
  function changerReglage(cle, delta) {
    const r = REGLAGES.find(x => x[0] === cle); if (!r) return;
    const [, , , p, mn, mx] = r, avant = CONFIG[cle];
    const v = Math.max(mn, Math.min(mx, Math.round((avant + delta * p) / p * 1) * p));
    if (v === avant) return;
    empiler({ t: 'R', cle, avant }); CONFIG[cle] = +v.toFixed(4); sauverReglages(); majPlans(); rafraichir();
  }
  function remettreReglage(cle) {
    if (CONFIG[cle] === CONFIG_DEFAUT[cle]) return;
    empiler({ t: 'R', cle, avant: CONFIG[cle] }); CONFIG[cle] = CONFIG_DEFAUT[cle]; sauverReglages(); majPlans(); rafraichir();
  }
  const reglagesModifies = () => REGLAGES.filter(([cle]) => CONFIG[cle] !== CONFIG_DEFAUT[cle]);

  // --- plans ---
  function majPlans() {
    let groupe = '';
    panPlans.innerHTML = PLANS_LISTE.map(([id, nom]) =>
      `<div class="edi-ligne"><button data-plan="${id}" class="${PLANS[id] ? 'on' : ''}">${PLANS[id] ? '👁' : '—'}</button><span>${nom}</span><button data-solo="${id}" class="${solo === id ? 'on' : ''}">seul</button></div>`).join('')
      + '<button data-a="toutafficher" style="width:100%">Tout afficher</button>'
      + '<div style="margin:6px 2px 2px;font-weight:bold">Réglages</div>'
      + REGLAGES.map(([cle, g, nom]) => {
          const titre = g !== groupe ? `<div style="margin:5px 2px 0;opacity:.7;font-size:12px">${g}</div>` : ''; groupe = g;
          const modif = CONFIG[cle] !== CONFIG_DEFAUT[cle];
          return titre + `<div class="edi-ligne"><span style="font-size:12px${modif ? ';color:#ffd36b' : ''}">${nom} : ${nombre(CONFIG[cle])}</span>`
            + `<button data-reg="${cle}" data-d="-1">−</button><button data-reg="${cle}" data-d="1">+</button><button data-regr="${cle}">↺</button></div>`;
        }).join('');
  }
  function toutAfficher() {
    solo = null; for (const [id] of PLANS_LISTE) PLANS[id] = true;
    if (dezoome()) PLANS.lumiere = false;
    majPlans();
  }

  // --- rafraîchissement du panneau « objet » ---
  function rafraichir() {
    const n = numero(), l = D.liste(n);
    $('edi-compte').textContent = D.compter() + ' modification' + (D.compter() > 1 ? 's' : '') + (reglagesModifies().length ? ' + ' + reglagesModifies().length + ' réglage' + (reglagesModifies().length > 1 ? 's' : '') : '');
    liste.innerHTML = '<option value="">— choisir un élément —</option>' + l.map((o, i) =>
      `<option value="${o.id}"${o.id === sel ? ' selected' : ''}>${i + 1}. ${o.id}${o.masque ? ' (masqué)' : ''}${D.estBande(o) ? ' [bande]' : ''}</option>`).join('');
    const o = objetSel();
    const bloquer = (sel, oui) => { for (const b of panObjet.querySelectorAll(sel)) b.disabled = oui; };
    if (!o) {
      info.textContent = 'Salle ' + n + ' : touche un objet (ou choisis-le dans la liste).';
      bloquer('[data-rep],[data-a="miroir"],[data-couche],[data-a="masquer"],[data-a="derriere"],[data-a="devant"],[data-a="plussombre"],[data-a="moinssombre"],[data-a="solplafond"],[data-a="dupliquer"],[data-a="supprimer"],[data-a="remettre"]', true);
      for (const d of panObjet.querySelectorAll('[data-bande]')) d.style.display = 'none';
      for (const b of panObjet.querySelectorAll('[data-couche]')) b.classList.remove('on');
      return;
    }
    const t = D.typeDe(o), i = l.indexOf(o), couche = o.couche || 'normal', ajout = D.estAjout(n, o.id);
    const sombre = typeof o.assombrir === 'number' ? o.assombrir : (o.sur || o.bande ? CONFIG.FORET_ASSOMBRIR : 0);
    let geom;
    if (t === 'objet') geom = `x ${Math.round(o.x)} · ${o.sur ? 'écart au ' + (o.sur === 'sol' ? 'sol' : 'plafond') + ' ' + Math.round(o.dy || 0) : 'y ' + Math.round(o.y)} · largeur ${Math.round(o.largeur)}${o.miroir ? ' · miroir' : ''}`;
    else if (t === 'bande') geom = `début ${Math.round(o.x0)} · fin ${Math.round(o.x1)} · décalage ${Math.round(o.dy || 0)} · motif ${Math.round(o.largeur)}`;
    else geom = 'Rails de la salle 1 : seulement masquer, couche, ordre.';
    info.innerHTML = `<b>${o.image || o.bande}</b> (id ${o.id}${ajout ? ', ajouté' : ''})<br>${geom}<br>couche ${couche === 'arriere' ? 'arrière' : couche} · sombre ${nombre(sombre)}<br>ordre ${i + 1}/${l.length}${o.masque ? ' · MASQUÉ' : ''}`;
    for (const b of panObjet.querySelectorAll('[data-couche]')) b.classList.toggle('on', b.dataset.couche === couche);
    bloquer('[data-a="masquer"],[data-a="derriere"],[data-a="devant"],[data-couche],[data-a="remettre"]', false);
    bloquer('[data-rep]', t === 'fixe');
    bloquer('[data-a="miroir"]', t !== 'objet');
    bloquer('[data-a="plussombre"],[data-a="moinssombre"]', t === 'fixe');
    bloquer('[data-a="solplafond"]', !(t === 'objet' && o.sur));
    bloquer('[data-a="dupliquer"]', t === 'fixe');
    bloquer('[data-a="supprimer"]', false);
    for (const d of panObjet.querySelectorAll('[data-bande]')) d.style.display = t === 'bande' ? 'flex' : 'none';
    $('edi-t-').textContent = t === 'bande' ? 'Échelle −' : 'Taille −'; $('edi-t+').textContent = t === 'bande' ? 'Échelle +' : 'Taille +';
    panObjet.querySelector('[data-a="pas"]').textContent = 'Pas : ' + pas + ' px';
    panObjet.querySelector('[data-a="masquer"]').textContent = o.masque ? 'Afficher' : 'Masquer';
  }
  function selectionner(id) { sel = id; if (id) panObjet.style.display = 'block'; rafraichir(); }

  // --- actions sur l'objet sélectionné ---
  function modifier(patchDe) {
    const o = objetSel(); if (!o) return;
    inst(); D.modifier(numero(), o.id, patchDe(o)); rafraichir();
  }
  function deplacer(dx, dy) {
    modifier(o => {
      const t = D.typeDe(o);
      if (t === 'bande') return { x0: o.x0 + dx, x1: o.x1 + dx, dy: (o.dy || 0) + dy };
      return o.sur ? { x: o.x + dx, dy: (o.dy || 0) + dy } : { x: o.x + dx, y: o.y + dy };
    });
  }
  const sombrer = d => modifier(o => {
    const cur = typeof o.assombrir === 'number' ? o.assombrir : (o.sur || o.bande ? CONFIG.FORET_ASSOMBRIR : 0);
    return { assombrir: Math.max(0, Math.min(0.8, Math.round((cur + d) * 100) / 100)) };
  });
  function action(a) {
    const o = objetSel(), n = numero();
    if (a === 'quitter') return sortir();
    if (a === 'plans') { panPlans.style.display = panPlans.style.display === 'block' ? 'none' : 'block'; majPlans(); return; }
    if (a === 'objet') { panObjet.style.display = panObjet.style.display === 'block' ? 'none' : 'block'; return; }
    if (a === 'salle1' || a === 'salle2') return allerSalle(a === 'salle1' ? 1 : 2);
    if (a === 'zoom-') return changerNiveau(1);
    if (a === 'zoom+') return changerNiveau(-1);
    if (a === 'toutafficher') return toutAfficher();
    if (a === 'pas') { pas = pas === 10 ? 1 : 10; return rafraichir(); }
    if (a === 'annuler') return annuler();
    if (a === 'reset') {
      if (confirm('Tout réinitialiser ? Toutes tes modifications du décor ET tes réglages seront perdus.')) {
        D.reinitialiser(); pile.length = 0; sel = null;
        for (const [cle] of REGLAGES) CONFIG[cle] = CONFIG_DEFAUT[cle];
        sauverReglages(); majPlans(); rafraichir();
      }
      return;
    }
    if (a === 'copier') return copier();
    if (a === 'ajouter') {
      inst(); const id = D.ajouter(ROOM, +modele.value, cam.x + CONFIG.W / 2, cam.y + CONFIG.H / 2);
      return selectionner(id);
    }
    if (!o) return;
    if (a === 'masquer') return modifier(x => ({ masque: !x.masque }));
    if (a === 'miroir') return modifier(x => ({ miroir: !x.miroir }));
    if (a === 'plussombre') return sombrer(0.1);
    if (a === 'moinssombre') return sombrer(-0.1);
    if (a === 'solplafond') return modifier(x => ({ sur: x.sur === 'sol' ? 'plafond' : 'sol', dy: 0 }));
    if (a === 'devant' || a === 'derriere') { inst(); D.deplacerOrdre(n, o.id, a === 'devant' ? 1 : -1); return rafraichir(); }
    if (a === 'remettre') { inst(); D.remettre(n, o.id); return rafraichir(); }
    if (a === 'dupliquer') {
      if (D.typeDe(o) === 'fixe') return;
      inst(); return selectionner(D.dupliquer(ROOM, o.id));
    }
    if (a === 'supprimer') {
      if (!D.estAjout(n, o.id)) { alert('Cet objet vient du code : utilise « Masquer » pour le cacher (on ne supprime que les objets ajoutés).'); return; }
      inst(); D.supprimer(n, o.id); sel = null; return rafraichir();
    }
  }
  function repeter(code) {          // flèches (déplacement), taille / échelle, début / fin de bande : ±pas
    const o = objetSel(); if (!o) return;
    if (code === 't-' || code === 't+') {
      const s = code === 't+' ? 1 : -1;
      return D.typeDe(o) === 'bande' ? modifier(x => ({ largeur: Math.max(40, x.largeur + 8 * s) })) : modifier(x => ({ largeur: Math.max(8, x.largeur + pas * s) }));
    }
    if (code === 'd-') return modifier(x => ({ x0: Math.min(x.x1 - 40, x.x0 - pas) }));
    if (code === 'd+') return modifier(x => ({ x0: Math.min(x.x1 - 40, x.x0 + pas) }));
    if (code === 'f-') return modifier(x => ({ x1: Math.max(x.x0 + 40, x.x1 - pas) }));
    if (code === 'f+') return modifier(x => ({ x1: Math.max(x.x0 + 40, x.x1 + pas) }));
    const [dx, dy] = code.split(',').map(Number); deplacer(dx * pas, dy * pas);
  }

  // --- export : décor + réglages ---
  function texteExport() {
    const dec = D.exporter(), regs = reglagesModifies();
    const lignes = regs.map(([cle]) => `${cle} : ${nombre(CONFIG_DEFAUT[cle])} → ${nombre(CONFIG[cle])}`);
    if (!lignes.length) return dec;
    return (dec === 'Aucune modification.' ? '' : dec + '\n\n') + 'RÉGLAGES (src/config.js) — ancienne valeur → nouvelle valeur\n' + lignes.join('\n');
  }
  function copier() {
    const t = texteExport();
    const repli = () => { texte.value = t; texte.style.display = 'block'; texte.focus(); texte.select(); };
    if (navigator.clipboard && navigator.clipboard.writeText) navigator.clipboard.writeText(t).then(() => { texte.value = t; texte.style.display = 'block'; texte.select(); }, repli);
    else repli();
  }
  texte.addEventListener('blur', () => { texte.style.display = 'none'; });

  // --- changement de salle (pour éditer l'autre salle sans la parcourir) ---
  function allerSalle(n) {
    ROOM = SALLES[n];
    Object.assign(player, createPlayer(ROOM.spawn));
    cam.x = cam.y = 0; borner(); sel = null; rafraichir();
  }

  // --- entrer / sortir ---
  function entrer() {
    if (api.actif || (typeof passage !== 'undefined' && passage)) return;
    api.actif = true; bouton.style.display = 'none'; racine.style.display = 'block';
    panObjet.style.display = 'block'; panPlans.style.display = 'none';
    majPlans(); rafraichir();
  }
  function sortir() {
    niveau = 0; appliquerZoom(ZOOM0);
    api.actif = false; geste = null; toutAfficher(); texte.style.display = 'none';
    racine.style.display = 'none'; bouton.style.display = 'block';
  }
  bouton.addEventListener('click', entrer);
  window.addEventListener('keydown', e => {
    if (e.target && (e.target.tagName === 'TEXTAREA' || e.target.tagName === 'SELECT')) return;
    if (e.code === 'KeyE' && !e.repeat) { api.actif ? sortir() : entrer(); return; }
    if (api.actif && e.code.startsWith('Arrow')) { fleches.add(e.code); e.preventDefault(); }
  });
  window.addEventListener('keyup', e => fleches.delete(e.code));
  window.addEventListener('blur', () => fleches.clear());

  // --- clics sur les panneaux (délégation) ---
  racine.addEventListener('click', e => {
    const b = e.target.closest('button'); if (!b) return;
    if (b.dataset.a) return action(b.dataset.a);
    if (b.dataset.couche) return modifier(() => ({ couche: b.dataset.couche }));
    if (b.dataset.reg) return changerReglage(b.dataset.reg, +b.dataset.d);
    if (b.dataset.regr) return remettreReglage(b.dataset.regr);
    if (b.dataset.plan) { if (b.dataset.plan === 'lumiere' && dezoome()) return; PLANS[b.dataset.plan] = !PLANS[b.dataset.plan]; solo = null; return majPlans(); }
    if (b.dataset.solo) {
      const id = b.dataset.solo;
      if (id === 'lumiere' && dezoome()) return;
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
      geste.orig = D.typeDe(o) === 'bande' ? { x0: o.x0, x1: o.x1, dy: o.dy || 0 } : (o.sur ? { x: o.x, dy: o.dy || 0 } : { x: o.x, y: o.y });
    }
    e.preventDefault();
  });
  canvas.addEventListener('pointermove', e => {
    if (!geste || e.pointerId !== geste.id) return;
    const k = echelle(), dx = e.clientX - geste.cx, dy = e.clientY - geste.cy;
    if (!geste.bouge && Math.hypot(dx, dy) < 6) return;        // sous 6 px : c'est un simple appui
    if (geste.mode === 'objet') {
      const o = objetSel(); if (!o) return;
      if (!geste.pret) { inst(); geste.pret = true; }
      const g = geste.orig, ddx = Math.round(dx * k), ddy = Math.round(dy * k);
      D.modifier(numero(), o.id, D.typeDe(o) === 'bande' ? { x0: g.x0 + ddx, x1: g.x1 + ddx, dy: g.dy + ddy }
                               : (o.sur ? { x: g.x + ddx, dy: g.dy + ddy } : { x: g.x + ddx, y: g.y + ddy }));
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
  let derniereMolette = 0;
  canvas.addEventListener('wheel', e => {                                   // molette : zoom
    if (!api.actif) return;
    e.preventDefault();
    const t = performance.now(); if (t - derniereMolette < 180) return; derniereMolette = t;
    changerNiveau(e.deltaY > 0 ? 1 : -1);
  }, { passive: false });

  function borner() {
    cam.x = Math.max(0, Math.min(ROOM.width - CONFIG.W, cam.x));
    cam.y = Math.max(0, Math.min(ROOM.height - CONFIG.H, cam.y));
  }
  // appelée à chaque pas de jeu en mode éditeur : flèches du clavier = déplacement de la vue
  api.majCamera = () => {
    const v = 420 * CONFIG.DT / CONFIG.ZOOM * ZOOM0;
    if (fleches.has('ArrowLeft')) cam.x -= v; if (fleches.has('ArrowRight')) cam.x += v;
    if (fleches.has('ArrowUp')) cam.y -= v; if (fleches.has('ArrowDown')) cam.y += v;
    borner();
  };

  // --- dessin par-dessus le jeu (coordonnées d'écran avec zoom ; la caméra est appliquée ici) ---
  api.dessiner = (ctx, camera, room) => {
    if (!api.actif) return;
    ctx.save();
    ctx.translate(-Math.round(camera.x), -Math.round(camera.y));
    for (const o of D.liste(room.numero)) {
      const r = D.rect(room, o); if (!r) continue;
      if (r.x > camera.x + CONFIG.W || r.x + r.w < camera.x || r.y > camera.y + CONFIG.H || r.y + r.h < camera.y) continue;
      const choisi = o.id === sel;
      ctx.setLineDash(choisi ? [] : [4 / CONFIG.ZOOM * 1.5, 3 / CONFIG.ZOOM * 1.5]);
      ctx.strokeStyle = choisi ? 'rgba(255, 220, 90, 1)' : (o.masque ? 'rgba(160, 160, 160, 0.9)' : 'rgba(255, 255, 255, 0.35)');
      ctx.lineWidth = (choisi ? 2.5 : 1) / CONFIG.ZOOM;
      ctx.strokeRect(r.x, r.y, r.w, r.h);
      if (choisi) {                                   // croix au point d'attache + nom
        ctx.setLineDash([]);
        const cx = D.typeDe(o) === 'bande' ? r.x + r.w / 2 : o.x;
        ctx.beginPath(); ctx.moveTo(cx - 6, r.y + r.h / 2); ctx.lineTo(cx + 6, r.y + r.h / 2); ctx.moveTo(cx, r.y + r.h / 2 - 6); ctx.lineTo(cx, r.y + r.h / 2 + 6); ctx.stroke();
        ctx.font = (11 / CONFIG.ZOOM * 1.3) + 'px sans-serif'; ctx.fillStyle = 'rgba(255, 220, 90, 1)';
        ctx.fillText(o.id + (o.masque ? ' (masqué)' : ''), r.x, r.y - 4 / CONFIG.ZOOM);
      }
    }
    ctx.restore();
  };

  bouton.style.display = 'block';
  return api;
})();
