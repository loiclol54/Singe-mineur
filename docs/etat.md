# État du projet

Dernière mise à jour : 2026-11-28

## Lancer le jeu
Dans le dossier du projet : `python3 -m http.server`, puis ouvrir http://localhost:8000 dans le navigateur.
Contrôles : flèches ou Q/D + espace ; manette : stick gauche ou croix + ✕.

## Fait
- Règles de travail (`AGENTS.md`, `CLAUDE.md`), conception (`docs/jeu.md`), `.gitignore`
- v1 : page + canvas 960×540, boucle à pas fixe, clavier + manette, déplacement, saut (hauteur variable, coyote time, buffer), gravité, collisions par rectangles, caméra douce bornée à la salle
- Salle **provisoire** (rectangles dans `src/room.js`) en attendant le schéma dessiné à la main

## Testé
- Clavier (Playwright, Chromium) : déplacement, saut, collisions murs/plafond/plateformes, bornes de caméra, aucune erreur console
- Manette : seulement **simulée** (API Gamepad simulée : stick + ✕ fonctionnent dans le code)

## À tester par Loïc
- Manette DualSense réelle : sensation du stick, de la zone morte, du bouton ✕, réglages dans `src/config.js`

## À faire
- [ ] Remplacer la salle provisoire par la salle du schéma dessiné à la main (Loïc l'envoie ; je reporte les rectangles dans `src/room.js`)
- [ ] Ajuster la sensation (vitesse, saut, caméra) après essai à la manette

## Plus tard
Double saut, dash, saut mural, pioche/grappin, combat, ennemis, plusieurs salles, sprites dessinés main.
