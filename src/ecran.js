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

  window.addEventListener('resize', maj);
  window.addEventListener('orientationchange', maj);
  document.addEventListener('fullscreenchange', maj);
  document.addEventListener('webkitfullscreenchange', maj);
  document.addEventListener('contextmenu', e => { if (tactile) e.preventDefault(); });  // pas de menu au appui long
  document.addEventListener('gesturestart', e => e.preventDefault());                     // pas de zoom au pincement (iOS)
  maj();

  return { enPortrait, tactile };
})();
