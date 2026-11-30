// Écran : paysage obligatoire sur téléphone (message en portrait + jeu en pause) et bouton plein écran.
// Rien ne s'affiche sur ordinateur.
const Ecran = (() => {
  const tactile = window.matchMedia('(pointer: coarse)').matches;   // appareil tactile (téléphone, tablette)
  const message = document.getElementById('ecran-portrait');
  const bouton = document.getElementById('btn-plein-ecran');
  const racine = document.documentElement;

  const demanderPleinEcran = racine.requestFullscreen || racine.webkitRequestFullscreen;
  const pleinEcranDispo = !!(demanderPleinEcran && (document.fullscreenEnabled || document.webkitFullscreenEnabled));
  const enPleinEcran = () => !!(document.fullscreenElement || document.webkitFullscreenElement);

  // vrai si le jeu doit être en pause : appareil tactile tenu en portrait
  function enPortrait() { return tactile && window.innerHeight > window.innerWidth; }

  function maj() {
    message.style.display = enPortrait() ? 'flex' : 'none';
    bouton.style.display = tactile && pleinEcranDispo && !enPleinEcran() && !enPortrait() ? 'block' : 'none';
  }

  bouton.addEventListener('click', async () => {
    try {
      await demanderPleinEcran.call(racine);
      // verrouillage en paysage : non supporté partout (par exemple iPhone), donc sans erreur
      if (screen.orientation && screen.orientation.lock) await screen.orientation.lock('landscape');
    } catch (e) { /* non supporté : on ignore */ }
    maj();
  });

  // Plein écran automatique au PREMIER appui ou clic (un navigateur l'exige après un geste de l'utilisateur).
  // Un seul essai par chargement de page ; échec ou refus : sans erreur, le bouton reste en secours.
  // Pas d'essai avec ?editeur=1 (pour ne pas gêner l'édition à la souris).
  const modeEditeur = new URLSearchParams(location.search).get('editeur') === '1';
  if (pleinEcranDispo && !modeEditeur) {
    const premierAppui = async () => {
      if (enPortrait()) return;                       // pas de plein écran en portrait sur tactile ; l'essai reste disponible
      window.removeEventListener('pointerdown', premierAppui, true);   // un seul essai
      if (enPleinEcran()) return;
      try {
        await demanderPleinEcran.call(racine);
        if (screen.orientation && screen.orientation.lock) await screen.orientation.lock('landscape');
      } catch (e) { /* refusé ou non supporté : on ignore */ }
      maj();
    };
    window.addEventListener('pointerdown', premierAppui, true);
  }

  window.addEventListener('resize', maj);
  window.addEventListener('orientationchange', maj);
  document.addEventListener('fullscreenchange', maj);
  document.addEventListener('webkitfullscreenchange', maj);
  document.addEventListener('contextmenu', e => { if (tactile) e.preventDefault(); });  // pas de menu au appui long
  document.addEventListener('gesturestart', e => e.preventDefault());                     // pas de zoom au pincement (iOS)
  maj();

  return { enPortrait, tactile };
})();
