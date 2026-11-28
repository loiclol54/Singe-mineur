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
- Plateformes **provisoires** (`PLATEFORMES` dans `src/room.js`) : escalier jusqu'au gros bloc puis zigzag dans le puits. À remplacer par celles que Loïc dessinera
- Petites marches du sol (≤ 14 px, `STEP_UP`) franchies sans sauter
- Testé sur l'appareil de Loïc (GitHub Pages) : la v1 fonctionne

## Testé
- Clavier (Playwright, Chromium) : marche sur tout le sol dans les deux sens, rendu du départ, du gros bloc, du puits et du haut, aucune erreur console
- Robot de saut (vraie physique du jeu) : haut du puits, sortie gauche et couloir droit atteignables
- Manette : seulement **simulée** (API Gamepad simulée)

## À tester par Loïc
- Salle 1 à la manette : taille de la salle, hauteur des plateformes, sensation du saut et de la caméra (réglages dans `src/config.js`)

## À faire
- [ ] Loïc : dessiner les vraies plateformes de la salle 1 et les salles suivantes
- [ ] Salles reliées entre elles (passage par les sorties)
- [ ] Boutons tactiles pour le téléphone (si souhaité)
- [ ] Première capacité : double saut

## Plus tard
Double saut, dash, saut mural, pioche/grappin, combat, ennemis, plusieurs salles, sprites dessinés main.
