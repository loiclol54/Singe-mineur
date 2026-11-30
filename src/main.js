// Boucle de jeu à pas de temps fixe + dessin.
const canvas = document.getElementById('jeu');
const ctx = canvas.getContext('2d');
const player = createPlayer(ROOM.spawn);
const cam = createCamera();
updateCamera(cam, player, ROOM, true);

let modeTest = false;
// Passage entre deux salles : null (aucun) ou { phase: 'sortant' | 'noir' | 'entrant', t, lien, sortie }.
// Pendant 'sortant' et 'noir', le singe ne répond plus aux commandes ; il les retrouve dès que l'écran s'éclaircit.
let passage = null;
const COMMANDES_NEUTRES = { x: 0, y: 0, jumpHeld: false, jumpPressed: false, testPressed: false, gamepad: false };

// Le singe touche le bord de la salle dans une sortie reliée ET pousse vers l'extérieur : on change de salle.
// (Le mur invisible remet vx à 0 : le sens se lit donc sur la touche de direction.)
function verifierSortie() {
  const liens = LIAISONS[ROOM.numero] || {};
  for (const e of ROOM.exits) {
    const lien = liens[e.cote];
    if (!lien) continue;
    const milieu = player.y + player.h / 2;
    if (milieu < e.debut || milieu > e.fin) continue;
    const touche = e.cote === 'droite' ? player.x + player.w >= ROOM.width - 1 && Input.state.x > 0
                 : e.cote === 'gauche' ? player.x <= 1 && Input.state.x < 0 : false;
    if (touche) { passage = { phase: 'sortant', t: 0, lien, sortie: e }; return; }   // un seul déclenchement par passage
  }
}

// Fait avancer le passage d'un pas ; le changement de salle se fait à l'écran noir. Une durée à 0 supprime sa phase.
function avancerPassage() {
  const P = passage;
  P.t += CONFIG.DT;
  if (P.phase === 'sortant' && P.t >= CONFIG.FONDU_SORTANT) {
    changerSalle(player, P.lien, P.sortie);
    updateCamera(cam, player, ROOM, true);   // caméra recalée d'un coup
    P.phase = 'noir'; P.t = 0;
  }
  if (P.phase === 'noir' && P.t >= CONFIG.PAUSE_NOIRE) { P.phase = 'entrant'; P.t = 0; }
  if (P.phase === 'entrant' && P.t >= CONFIG.FONDU_ENTRANT) passage = null;
}

// Opacité du noir à l'écran (0 = rien, 1 = tout noir)
function opaciteNoir() {
  if (!passage) return 0;
  if (passage.phase === 'sortant') return CONFIG.FONDU_SORTANT > 0 ? passage.t / CONFIG.FONDU_SORTANT : 1;
  if (passage.phase === 'noir') return 1;
  return CONFIG.FONDU_ENTRANT > 0 ? 1 - passage.t / CONFIG.FONDU_ENTRANT : 0;
}

let editeurAvant = false;   // l'éditeur était actif au pas précédent (pour recaler la caméra sur le singe à la sortie)

function step() {
  Input.update();
  if (Editeur.actif) {   // éditeur (?editeur=1) : jeu en pause, caméra libre
    editeurAvant = true;
    Editeur.majCamera(cam, ROOM);
    return;
  }
  if (editeurAvant) { editeurAvant = false; updateCamera(cam, player, ROOM, true); }
  const gele = passage && passage.phase !== 'entrant';   // singe immobile pendant l'assombrissement et à l'écran noir
  const commandes = gele ? COMMANDES_NEUTRES : Input.state;
  if (commandes.testPressed) { modeTest = !modeTest; player.vx = player.vy = 0; }
  if (modeTest) updatePlayerFly(player, commandes, ROOM);
  else updatePlayer(player, commandes, ROOM);
  if (player.y > ROOM.height + 200) { // sécurité : tombé hors de la salle
    Object.assign(player, createPlayer(ROOM.spawn));
  }
  if (passage) avancerPassage(); else verifierSortie();
  updateCamera(cam, player, ROOM, false);
}

function draw() {
  ctx.clearRect(0, 0, CONFIG.ECRAN_W, CONFIG.ECRAN_H);
  ctx.save();
  ctx.scale(CONFIG.ZOOM, CONFIG.ZOOM);     // zoom : la vue W × H (pixels de salle) remplit tout le canvas
  ctx.save();
  ctx.translate(-Math.round(cam.x), -Math.round(cam.y));
  drawRoom(ctx, ROOM, cam);
  if (PLANS.puits) Decor.dessinerPuits(ctx, cam, ROOM);     // arrière-plan du puits (cadres, chaînes, profondeur)
  if (PLANS.objets) Decor.dessinerObjets(ctx, cam, ROOM, 'arriere');   // objets mis « arrière » dans l'éditeur : derrière les bords de roche
  if (PLANS.bords) { Decor.dessinerBords(ctx, cam, ROOM); Ambiance.ombreContour(ctx, ROOM); }
  if (PLANS.objets) Decor.dessinerObjets(ctx, cam, ROOM, 'normal');
  if (ROOM.decorMine && PLANS.plateformes) dessinerPlateformes(ctx, ROOM);   // plan devant le décor, derrière le singe
  SingeLisibilite.preparer(player);
  SingeLisibilite.dessinerMonde(ctx);
  if (PLANS.objets) Decor.dessinerObjets(ctx, cam, ROOM, 'avant');   // objets mis « avant » dans l'éditeur : devant les plateformes et le singe
  ctx.restore();
  if (PLANS.lumiere) {                     // lumière et ambiance (un seul plan pour l'éditeur)
    Ambiance.particules(ctx, cam, ROOM);
    Lumiere.dessiner(ctx, cam, player, performance.now() / 1000);
    SingeLisibilite.dessinerAutoeclairage(ctx, cam);
    Ambiance.faisceaux(ctx, cam, ROOM);
    Ambiance.lucioles(ctx, cam, ROOM);     // salle 2 : lucioles de la forêt, brillantes même dans l'obscurité
    Ambiance.vignette(ctx);
  }
  Editeur.dessiner(ctx, cam, ROOM);        // éditeur : cadres des objets, par-dessus la lumière (rien si l'éditeur est inactif)
  ctx.restore();                           // fin du zoom : le texte de debug garde sa taille à l'écran
  const noir = opaciteNoir();   // fondu noir du changement de salle
  if (noir > 0) {
    ctx.fillStyle = 'rgba(0, 0, 0, ' + noir + ')';
    ctx.fillRect(0, 0, CONFIG.ECRAN_W, CONFIG.ECRAN_H);
  }
  ctx.fillStyle = '#fff'; ctx.font = '16px sans-serif';
  if (modeTest) ctx.fillText('MODE TEST (vol) : touche T ou bouton Options pour quitter', 12, 48);
  ctx.fillText(Input.state.gamepad ? 'Manette détectée' : 'Clavier (appuie sur un bouton de la manette pour l\'activer)', 12, 24);
}

let last = performance.now(), acc = 0;
function frame(now) {
  if (Ecran.enPortrait()) {            // téléphone en portrait : jeu en pause, sans saut au retour
    last = now; acc = 0;
    requestAnimationFrame(frame);
    return;
  }
  acc += Math.min((now - last) / 1000, 0.1);
  last = now;
  while (acc >= CONFIG.DT) { step(); acc -= CONFIG.DT; }
  draw();
  requestAnimationFrame(frame);
}
requestAnimationFrame(frame);
window.__game = { player, cam, get ROOM() { return ROOM; }, get passage() { return passage; }, step, changerSalle }; // pour les tests
