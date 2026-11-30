// Commandes tactiles : joystick flottant (moitié gauche de l'écran), bouton de saut (bas à droite) et bouton « VOL »
// (haut à gauche) qui active / désactive le mode test. Affichées sur appareil tactile en paysage, ou partout avec ?tactile=1.
// Les valeurs sont écrites dans Input.tactile (voir src/input.js) : le jeu les lit comme le clavier et la manette.
const Tactile = (() => {
  const force = new URLSearchParams(location.search).get('tactile') === '1';
  const racine = document.getElementById('tactile');
  if (!racine || !(Ecran.tactile || force) || !(CONFIG.TACTILE_OPACITE > 0)) return {};   // ordinateur : rien

  const zone = document.getElementById('tac-zone'), base = document.getElementById('tac-base'), pouce = document.getElementById('tac-pouce');
  const saut = document.getElementById('tac-saut'), vol = document.getElementById('tac-vol');
  const T = Input.tactile;

  // tailles et opacité (config.js)
  const D = CONFIG.TACTILE_JOYSTICK, R = D / 2;
  base.style.width = base.style.height = D + 'px';
  pouce.style.width = pouce.style.height = D * 0.45 + 'px';
  saut.style.width = saut.style.height = CONFIG.TACTILE_SAUT + 'px';
  racine.style.opacity = Math.min(1, CONFIG.TACTILE_OPACITE);

  // --- joystick flottant ---
  let doigtStick = null, origine = null;
  function placer(el, x, y) { el.style.left = x - el.offsetWidth / 2 + 'px'; el.style.top = y - el.offsetHeight / 2 + 'px'; }
  function lacherStick() {
    doigtStick = null; origine = null; T.x = 0; T.y = 0;
    base.style.display = pouce.style.display = 'none';
  }
  function bougerStick(e) {
    const dx = e.clientX - origine.x, dy = e.clientY - origine.y, longueur = Math.hypot(dx, dy);
    const m = Math.min(1, longueur / R), z = CONFIG.TACTILE_ZONE_MORTE;
    const k = m < z ? 0 : Math.min(1, (m - z) / (1 - z) * 1.2);       // au-delà de la zone morte : de 0 à 1 (un peu plus vif)
    T.x = longueur > 0 ? dx / longueur * k : 0;
    T.y = longueur > 0 ? dy / longueur * k : 0;
    const r = Math.min(longueur, R);                                  // le rond mobile reste dans la base
    placer(pouce, origine.x + (longueur > 0 ? dx / longueur * r : 0), origine.y + (longueur > 0 ? dy / longueur * r : 0));
  }
  zone.addEventListener('pointerdown', e => {
    if (doigtStick !== null) return;
    doigtStick = e.pointerId; origine = { x: e.clientX, y: e.clientY };
    try { zone.setPointerCapture(e.pointerId); } catch (_) { /* non supporté : on continue */ }
    base.style.display = pouce.style.display = 'block';
    placer(base, origine.x, origine.y); placer(pouce, origine.x, origine.y);
    e.preventDefault(); bougerStick(e);
  });
  zone.addEventListener('pointermove', e => { if (e.pointerId === doigtStick) { e.preventDefault(); bougerStick(e); } });
  for (const nom of ['pointerup', 'pointercancel', 'lostpointercapture']) {
    zone.addEventListener(nom, e => { if (e.pointerId === doigtStick) lacherStick(); });
  }

  // --- bouton de saut : tenu = saut tenu ; le doigt qui glisse hors du bouton le relâche (pas de saut « collé ») ---
  let doigtSaut = null;
  const dedans = (e, el, marge) => { const r = el.getBoundingClientRect(); return e.clientX >= r.left - marge && e.clientX <= r.right + marge && e.clientY >= r.top - marge && e.clientY <= r.bottom + marge; };
  function lacherSaut() { doigtSaut = null; T.jump = false; saut.classList.remove('on'); }
  saut.addEventListener('pointerdown', e => {
    if (doigtSaut !== null) return;
    doigtSaut = e.pointerId; T.jump = true; saut.classList.add('on');
    try { saut.setPointerCapture(e.pointerId); } catch (_) { /* non supporté : on continue */ }
    e.preventDefault();
  });
  saut.addEventListener('pointermove', e => { if (e.pointerId === doigtSaut && !dedans(e, saut, 24)) lacherSaut(); });
  for (const nom of ['pointerup', 'pointercancel', 'lostpointercapture']) {
    saut.addEventListener(nom, e => { if (e.pointerId === doigtSaut) lacherSaut(); });
  }

  // --- bouton VOL : un appui = la touche T (mode test) ; reste allumé tant que le mode test est actif ---
  vol.addEventListener('pointerdown', e => { Input.basculerTest(); e.preventDefault(); });

  // --- affichage : seulement en paysage ; tout est relâché quand les commandes se cachent ---
  let visible = false;
  function maj() {
    const doitVoir = !Ecran.enPortrait() && !(typeof Editeur !== 'undefined' && Editeur.actif);   // cachées en portrait et en mode éditeur
    if (doitVoir !== visible) {
      visible = doitVoir;
      racine.style.display = visible ? 'block' : 'none';
      if (!visible) { lacherStick(); lacherSaut(); }
    }
    vol.classList.toggle('on', typeof modeTest !== 'undefined' && modeTest);   // modeTest : variable de src/main.js
  }
  setInterval(maj, 150);
  window.addEventListener('resize', maj);
  window.addEventListener('orientationchange', maj);
  maj();
  return { actif: true };
})();
