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
- **Décor avec les vraies images** (9 images ChatGPT dans `assets/decor/`, préparées par `outils/preparer_images.py` : fond vert retiré, marges rognées, réduites, total 3,6 Mo). Fond lointain à 8 % de la caméra, roche en motif répété (carreau ≈ 400 px, raccords adoucis), premiers plans haut/bas **fixes à l'écran** (`PARALLAX_AVANT` = 0 : 0 = fixe, 1 = suit la caméra), lumière (halos du singe et des lanternes, `LUMIERE_LANTERNE` = 300). Objets placés dans la grande chambre (`DECOR` dans `src/decor.js`) : rails sur 2100 px, caisses, wagonnet, 4 étais avec une lanterne chacun ; 3 lanternes dans le puits
- **Ambiance en code** (`src/ambiance.js`, réglages dans `src/config.js`, chacun à 0 coupe l'effet) : ombre douce le long du contour (`OMBRE_CONTOUR`), vignettage (`VIGNETTE`), poussière et braises avec parallaxe (`POUSSIERES`, `BRAISES`), 4 faisceaux de lumière (`FAISCEAUX`, liste `FAISCEAUX` dans `src/ambiance.js`), lanternes qui se balancent de ±3° (`BALANCEMENT`, option `balancement` dans `DECOR`)
- **Paysage sur téléphone** (`src/ecran.js`, `index.html`) : plein écran sans défilement ni zoom ni menu d'appui long, image 16:9 toujours entière (bandes noires si l'écran est plus allongé, marges d'encoche), message « Tourne ton téléphone en mode paysage » en portrait avec jeu en pause (sans saut au retour), bouton « Plein écran » (tente aussi de verrouiller le paysage). Rien ne change sur ordinateur
- Petites marches du sol (≤ 14 px, `STEP_UP`) franchies sans sauter
- Testé sur l'appareil de Loïc (GitHub Pages) : la v1 fonctionne

## Testé
- Clavier (Playwright, Chromium) : marche sur tout le sol dans les deux sens, rendu du départ, du gros bloc, du puits et du haut, aucune erreur console
- Mode test : vol au clavier (reste dans la salle, retombe en le quittant) et à la manette simulée (Options + stick)
- Décor : sans image (couleurs de remplacement) puis avec les 9 vraies images : aucune erreur de console, aucun 404, aucun pixel vert résiduel, parallaxe du fond mesurée à 8 %, raccords de la roche mesurés (écart des bords opposés 3,1 → 2,2, contre 1,9 entre pixels voisins). Captures vérifiées : départ, chambre, wagonnet, puits, gros bloc
- Écran (simulation tactile, navigateur sans interface) : paysage 844×390, 915×412, 740×360 et tablette 1180×820 : image 16:9 entière, aucun défilement, message caché, bouton présent ; portrait 390×844 : message visible, singe immobile après 2 s de touche droite ; retour en paysage : reprise sans saut ; ordinateur 1280×720 et fenêtre étroite : ni message ni bouton, jeu normal ; aucune erreur de console. **Non testé** : verrouillage réel de l'orientation, comportement sur iPhone (le plein écran n'y existe pas sur Safari iPhone) et vrai téléphone Android
- Ambiance : aucune erreur de console ; chaque réglage à 0 coupe son effet ; vitesse 60,3 images/s contre 60,7 avant, dessin 2,17 ms contre 2,07 ms par image (navigateur sans interface, donc à confirmer sur téléphone) ; les 7 lanternes oscillent bien entre −3° et +3°, immobiles quand `BALANCEMENT` = 0 ; captures avant/après aux 4 endroits, singe lisible
- Premier plan fixe : position mesurée à l'écran pour 4 positions de caméra (x = 318, 918, 1518, 1768) : toujours (0, 0) pour le haut et (0, 333) pour le bas, contre un décalage variable avant ; captures à x = 700 et x = 1900 identiques pour le premier plan ; aucune erreur de console
- Manette : seulement **simulée** (API Gamepad simulée)

## À tester par Loïc
- Sur ton téléphone : le message en portrait, le jeu plein écran en paysage, le bouton « Plein écran » (et si le verrouillage en paysage fonctionne sur ton appareil)
- Salle 1 à la manette : taille de la salle, hauteur des plateformes, sensation du saut et de la caméra (réglages dans `src/config.js`)

## À faire
- [ ] Rails : couture visible tous les 440 px (traverses coupées ou doublées au raccord) ; à corriger en régénérant l'image avec un motif répétable, ou en ajustant la largeur d'un élément
- [ ] Premier plan du bas : les rochers montent assez haut et passent devant le singe et le wagonnet ; à réduire si gênant
- [ ] Faisceaux de lumière : bords un peu nets, positions estimées (à ajuster dans la liste `FAISCEAUX` de `src/ambiance.js`) ; à vérifier sur téléphone pour la vitesse
- [ ] Zones sombres (puits, près du gros bloc) : peu de lumière loin des lanternes ; ajuster `OBSCURITE` ou ajouter des lanternes si besoin
- [ ] Loïc : dessiner les plateformes de la salle 1 et les salles suivantes
- [ ] Salles reliées entre elles (passage par les sorties)
- [ ] Boutons tactiles pour le téléphone (si souhaité)
- [ ] Première capacité : double saut
- [ ] Feuille de route de l'ambiance (inspirée de Hollow Knight / Silksong, voir `docs/jeu.md`), dans l'ordre :
  1. [x] Ambiance en code : vignettage, ombre douce le long du contour, poussière, faisceaux de lumière, lanternes qui se balancent
  2. [ ] 2 couches de fond supplémentaires (silhouettes à ~20 % et ~45 % de la caméra)
  3. [ ] Bords de roche peints qui suivent le contour de la grotte
  4. [ ] Premier plan avec éléments épars plus rapides que la caméra (option)
  5. [ ] Éditeur de placement des objets (mode test)
  6. [ ] Regard haut/bas de la caméra

## Plus tard
Double saut, dash, saut mural, pioche/grappin, combat, ennemis, plusieurs salles, sprites dessinés main.
