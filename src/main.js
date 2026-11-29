// Boucle de jeu à pas de temps fixe + dessin.
const canvas = document.getElementById('jeu');
const ctx = canvas.getContext('2d');
const player = createPlayer(ROOM.spawn);
const cam = createCamera();
updateCamera(cam, player, ROOM, true);

let modeTest = false;

function step() {
  Input.update();
  if (Input.state.testPressed) { modeTest = !modeTest; player.vx = player.vy = 0; }
  if (modeTest) updatePlayerFly(player, Input.state, ROOM);
  else updatePlayer(player, Input.state, ROOM);
  if (player.y > ROOM.height + 200) { // sécurité : tombé hors de la salle
    Object.assign(player, createPlayer(ROOM.spawn));
  }
  updateCamera(cam, player, ROOM, false);
}

function draw() {
  ctx.clearRect(0, 0, CONFIG.ECRAN_W, CONFIG.ECRAN_H);
  ctx.save();
  ctx.scale(CONFIG.ZOOM, CONFIG.ZOOM);     // zoom : la vue W × H (pixels de salle) remplit tout le canvas
  ctx.save();
  ctx.translate(-Math.round(cam.x), -Math.round(cam.y));
  drawRoom(ctx, ROOM, cam);
  Decor.dessinerPuits(ctx, cam, ROOM);     // arrière-plan du puits (cadres, chaînes, profondeur)
  Decor.dessinerBords(ctx, cam, ROOM);
  Ambiance.ombreContour(ctx, ROOM);
  Decor.dessinerObjets(ctx, cam, ROOM);
  if (ROOM.decorMine) dessinerPlateformes(ctx, ROOM);   // plan devant le décor, derrière le singe
  SingeLisibilite.preparer(player);
  SingeLisibilite.dessinerMonde(ctx);
  ctx.restore();
  Ambiance.particules(ctx, cam);
  Lumiere.dessiner(ctx, cam, player, performance.now() / 1000);
  SingeLisibilite.dessinerAutoeclairage(ctx, cam);
  Ambiance.faisceaux(ctx, cam, ROOM);
  Ambiance.vignette(ctx);
  ctx.restore();                           // fin du zoom : le texte de debug garde sa taille à l'écran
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
window.__game = { player, cam, ROOM, step }; // pour les tests
