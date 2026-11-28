# État du projet

Dernière mise à jour : 2026-11-28

## Lancer le jeu
Dans le dossier du projet : `python3 -m http.server`, puis ouvrir http://localhost:8000 dans le navigateur.
Contrôles : flèches ou Q/D + espace ; manette : stick gauche ou croix + ✕.

## Fait
- Règles de travail (`AGENTS.md`, `CLAUDE.md`), conception (`docs/jeu.md`), `.gitignore`
- v1 : page + canvas 960×540, boucle à pas fixe, clavier + manette, déplacement, saut (hauteur variable, coyote time, buffer), gravité, collisions, caméra douce bornée à la salle
- Salle 1 : dessinée à la main par Loïc (`docs/salles/salle1.jpg`), convertie par `outils/dessin_vers_salle.py` en `src/salle1.js` (3360×3290 px : grande chambre, puits, gros bloc, couloir). Échelle : singe = 54 px
- 3 sorties vers d'autres salles (haut du puits, gauche au sol, couloir à droite) : marquées en doré, mais murs invisibles pour l'instant (les autres salles n'existent pas)
- Plateformes provisoires **supprimées** : sans elles, seul le sol de la grande chambre est accessible à pied
- **Mode test (vol)** : touche T ou bouton Options pour voler partout dans la salle (avec collisions) ; flèches/ZQSD ou stick/croix. Sert à visiter la salle pendant la décoration
- **Système de décor** (sans images pour l'instant, couleurs de remplacement) : `src/decor.js` (fond lointain à 8 % de la caméra dans la grotte, roche en motif répété, liste `DECOR` avec 8 lanternes, premier plan haut/bas à 115 %), `src/lumiere.js` (obscurité 85 %, halo du singe et halos chauds vacillants des lanternes), réglages dans `src/config.js`. Les images vont dans `assets/decor/` (noms dans `docs/decor.md`), le fond vert #00FF00 est retiré par code
- Petites marches du sol (≤ 14 px, `STEP_UP`) franchies sans sauter
- Testé sur l'appareil de Loïc (GitHub Pages) : la v1 fonctionne

## Testé
- Clavier (Playwright, Chromium) : marche sur tout le sol dans les deux sens, rendu du départ, du gros bloc, du puits et du haut, aucune erreur console
- Mode test : vol au clavier (reste dans la salle, retombe en le quittant) et à la manette simulée (Options + stick)
- Décor : sans image (aucune erreur, couleurs de remplacement) et avec images d'essai (fond, roche, lanterne, premiers plans : tout s'affiche, fond vert retiré, parallaxe du fond mesurée à 8 %). À noter : une image absente provoque un message « 404 » dans la console du navigateur, sans conséquence
- Manette : seulement **simulée** (API Gamepad simulée)

## À tester par Loïc
- Salle 1 à la manette : taille de la salle, hauteur des plateformes, sensation du saut et de la caméra (réglages dans `src/config.js`)

## À faire
- [ ] Loïc : générer les 9 images du décor (prompts dans `docs/decor.md`) et me les envoyer
- [ ] Ranger les images dans `assets/decor/`, ajuster le placement des objets (poutres, rails, wagonnet, caisses) et les réglages de lumière
- [ ] Loïc : dessiner les plateformes de la salle 1 et les salles suivantes
- [ ] Salles reliées entre elles (passage par les sorties)
- [ ] Boutons tactiles pour le téléphone (si souhaité)
- [ ] Première capacité : double saut

## Plus tard
Double saut, dash, saut mural, pioche/grappin, combat, ennemis, plusieurs salles, sprites dessinés main.
