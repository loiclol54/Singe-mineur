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
- **Décor avec les vraies images** (7 images ChatGPT dans `assets/decor/`, préparées par `outils/preparer_images.py` : fond vert retiré, marges rognées, réduites, total 3,2 Mo). Fond lointain à 8 % de la caméra, roche en motif répété (carreau ≈ 400 px, raccords adoucis), lumière (halos du singe et des lanternes, `LUMIERE_LANTERNE` = 300). Objets placés dans la grande chambre (`DECOR` dans `src/decor.js`) : rails sur 2100 px, caisses, wagonnet, 4 étais avec une lanterne chacun ; 3 lanternes dans le puits
- **Ambiance en code** (`src/ambiance.js`, réglages dans `src/config.js`, chacun à 0 coupe l'effet) : ombre douce le long du contour (`OMBRE_CONTOUR`), vignettage (`VIGNETTE`), poussière et braises avec parallaxe (`POUSSIERES`, `BRAISES`), 4 faisceaux de lumière (`FAISCEAUX`, liste `FAISCEAUX` dans `src/ambiance.js`), lanternes qui se balancent de ±3° (`BALANCEMENT`, option `balancement` dans `DECOR`)
- **Paysage sur téléphone** (`src/ecran.js`, `index.html`) : plein écran sans défilement ni zoom ni menu d'appui long, image 16:9 toujours entière (bandes noires si l'écran est plus allongé, marges d'encoche), message « Tourne ton téléphone en mode paysage » en portrait avec jeu en pause (sans saut au retour), bouton « Plein écran » (tente aussi de verrouiller le paysage). Rien ne change sur ordinateur
- **Nouveaux arrière-plans cohérents** (remplacent le fond lointain et les 2 anciennes couches « silhouettes », qui flottaient dans le vide) : un **mur de fond** (`fond_mur.png`, roche bleu-gris froid, motif répété, 8 % de la caméra) puis **2 couches de boisage de mine** (poteaux, poutres, jambes de force, bandes de fer) fabriquées par code dans `src/decor.js` à partir de la texture `bois_planches.png` : tuiles de 2×2 cellules où chaque poteau traverse toute la hauteur et chaque poutre toute la largeur, donc rien ne flotte et les raccords sont parfaits (lointaine bleu-gris à 20 %, proche brun sombre à 45 %). Réglages dans `src/config.js` : `PARALLAX_FOND`, `PARALLAX_MILIEU_1`, `PARALLAX_MILIEU_2`, `OPACITE_MILIEU`, `OPACITE_BOISAGE_1`, `OPACITE_BOISAGE_2` ; tailles, teintes et graines dans `BOISAGES` de `src/decor.js`. Sans les textures : dégradé et bois en couleur unie
- **Salle 1 ondulée** (parois et plafond rocheux, sol presque lisse) : `outils/ajouter_relief.py` déforme le contour de `outils/salle1_lisse.js` (version lisse conservée) puis recalcule les collisions, et écrit `src/salle1.js` (graine 7, ondulations ±12 px, aspérités ±4 px, sol ×0,25 ; sorties, couloir de droite, ouverture de gauche et départ protégés). Pour rejouer : `python3 outils/ajouter_relief.py outils/salle1_lisse.js src/salle1.js [graine]` ; l'intensité se règle avec `AMP_GRANDES` et `AMP_PETITES` en tête de l'outil
- **Bords de roche peints** (`bord_roche.png`, fonction `dessinerBords` dans `src/decor.js`, appelée dans `src/main.js` juste après `drawRoom`) : un ruban de roche suit tout le contour de la grotte côté roche ; il est retourné au plafond et tourné sur les murs ; il s'estompe vers la roche (fondu du bas) ; mousse conservée. Réglages dans `src/config.js` : `BORD_PROFONDEUR` (72 px), `BORD_DECALAGE` (4 px), `BORD_OPACITE` (0 coupe l'effet). Sans l'image, rien n'est dessiné. L'outil `outils/preparer_images.py` traite l'image (retrait du fond vert par distance pour garder la mousse, raccord par fondu de recouvrement)
- Testé sur l'appareil de Loïc (GitHub Pages) : la v1 fonctionne

## Testé
- Clavier (Playwright, Chromium) : marche sur tout le sol dans les deux sens, rendu du départ, du gros bloc, du puits et du haut, aucune erreur console
- Mode test : vol au clavier (reste dans la salle, retombe en le quittant) et à la manette simulée (Options + stick)
- Décor : sans image (couleurs de remplacement) puis avec les 9 vraies images : aucune erreur de console, aucun 404, aucun pixel vert résiduel, parallaxe du fond mesurée à 8 %, raccords de la roche mesurés (écart des bords opposés 3,1 → 2,2, contre 1,9 entre pixels voisins). Captures vérifiées : départ, chambre, wagonnet, puits, gros bloc
- Écran (simulation tactile, navigateur sans interface) : paysage 844×390, 915×412, 740×360 et tablette 1180×820 : image 16:9 entière, aucun défilement, message caché, bouton présent ; portrait 390×844 : message visible, singe immobile après 2 s de touche droite ; retour en paysage : reprise sans saut ; ordinateur 1280×720 et fenêtre étroite : ni message ni bouton, jeu normal ; aucune erreur de console. **Non testé** : verrouillage réel de l'orientation, comportement sur iPhone (le plein écran n'y existe pas sur Safari iPhone) et vrai téléphone Android
- Ambiance : aucune erreur de console ; chaque réglage à 0 coupe son effet ; vitesse 60,3 images/s contre 60,7 avant, dessin 2,17 ms contre 2,07 ms par image (navigateur sans interface, donc à confirmer sur téléphone) ; les 7 lanternes oscillent bien entre −3° et +3°, immobiles quand `BALANCEMENT` = 0 ; captures avant/après aux 4 endroits, singe lisible
- Bords de roche : outil : aucun pixel de fond vert résiduel, raccord 5,4 → 2,2 (voisins 2,3) ; aucune erreur de console ; sans l'image : le jeu fonctionne normalement (seul le 404 du fichier absent) ; orientation vérifiée par captures : sol (mousse vers la grotte), plafond (retourné), murs gauche et droit, courbe de gauche, puits, couloir ; agrandissements ×3 du mur courbe et de 3 coins serrés (gros bloc, marche du plafond, entrée du couloir) : aucune fente ; temps de dessin d'une image : +0,45 ms au maximum (6 endroits, médiane de 5 séries, 130 à 246 tranches dessinées par image) ; images/s : −3 % à −13 % selon l'endroit (mesure bruitée, −2,7 % même sans l'image), sous la limite de 20 %
- Relief de la salle 1 : cohérence contour affiché/collisions : écart moyen 1,8 px, max 7 px, aucun point > 8 px (version lisse : max 5 px) ; sol de x = 250 à 2350 entre y = 3160 et 3200 comme avant ; passages avec la vraie physique : marche du départ au gros bloc (x = 2384), ouverture de gauche (x = 0), couloir de droite (x = 3324), puits jusqu'en haut (vol) : tout passe ; départ posé au sol ; temps de dessin 2,25 ms contre 2,24 ms ; aucune erreur de console, aucun 404. Essai non retenu : relief ×2 (26 px / 9 px) : mêmes passages, écart non mesuré
- Nouveaux arrière-plans : parallaxe mesurée à 8 %, 20 % et 45 % (horizontal et vertical, caméra de 0 à 2400 px) ; chaque tuile de boisage est UNE SEULE forme connexe en tenant compte du raccord des bords (rien ne flotte) ; raccords des bords opposés identiques à ceux entre pixels voisins ; fabrication des tuiles 2 à 6 ms, mémoire 2,2 + 5,1 Mo ; aucune erreur de console, aucun 404 ; sans les textures le jeu fonctionne (seuls les 404 attendus) ; vitesse 2,45 ms et 58,7 images/s contre 2,67 ms et 54,4 avant (moyenne de 4 endroits, navigateur sans interface) ; raccords des textures : mur 2,1 → 0,8, bois 15,1 → 3,8 (mélange gardé : sans lui le bois avait un raccord net, et aucun fantôme visible)
- Suppression du premier plan (silhouettes haut/bas) : plus de référence dans le code ni de 404 ; l'outil `outils/preparer_images.py` tourne avec 7 images (résultats identiques aux images du dépôt) et ignore les images absentes ; captures avant/après : milieu de l'image identique (écart 0,3 à 0,7), changement seulement en haut et en bas
- Manette : seulement **simulée** (API Gamepad simulée)

## À tester par Loïc
- Sur ton téléphone : le message en portrait, le jeu plein écran en paysage, le bouton « Plein écran » (et si le verrouillage en paysage fonctionne sur ton appareil)
- Salle 1 à la manette : taille de la salle, hauteur des plateformes, sensation du saut et de la caméra (réglages dans `src/config.js`)

## À faire
- [ ] Rails : couture visible tous les 440 px (traverses coupées ou doublées au raccord) ; à corriger en régénérant l'image avec un motif répétable, ou en ajustant la largeur d'un élément
- [ ] Arrière-plans : le boisage est cohérent mais plus plat et plus simple que l'ancien fond peint (poteaux et poutres unis) ; pistes : plus de variété (cellules plus grandes, pièces cassées), ombres douces, brume entre les couches ; les valeurs (tailles, teintes, opacités) se règlent à l'œil
- [ ] Bords de roche : le motif se répète toutes les ~316 px (mousse reconnaissable) ; dans les zones non éclairées la bande est très sombre ; piste : une 2e image variante, ou des éléments de bord (stalactites, tas de cailloux)
- [ ] Relief de la salle 1 discret (parois sombres, contour peu contrasté) : augmenter `AMP_GRANDES` / `AMP_PETITES` dans `outils/ajouter_relief.py` (essai ×2 sans blocage), ou passer à l'étape « bords de roche peints »
- [ ] Faisceaux de lumière : bords un peu nets, positions estimées (à ajuster dans la liste `FAISCEAUX` de `src/ambiance.js`) ; à vérifier sur téléphone pour la vitesse
- [ ] Zones sombres (puits, près du gros bloc) : peu de lumière loin des lanternes ; ajuster `OBSCURITE` ou ajouter des lanternes si besoin
- [ ] Loïc : dessiner les plateformes de la salle 1 et les salles suivantes
- [ ] Salles reliées entre elles (passage par les sorties)
- [ ] Boutons tactiles pour le téléphone (si souhaité)
- [ ] Première capacité : double saut
- [ ] Feuille de route de l'ambiance (inspirée de Hollow Knight / Silksong, voir `docs/jeu.md`), dans l'ordre :
  1. [x] Ambiance en code : vignettage, ombre douce le long du contour, poussière, faisceaux de lumière, lanternes qui se balancent
  2. [x] Couches de fond supplémentaires (refaites : boisage de mine à ~20 % et ~45 % de la caméra)
  3. [x] Bords de roche peints qui suivent le contour de la grotte
  4. [ ] Nouveau premier plan (remplace l'ancien, supprimé) : éléments épars plus rapides que la caméra (option)
  5. [ ] Éditeur de placement des objets (mode test)
  6. [ ] Regard haut/bas de la caméra

## Plus tard
Double saut, dash, saut mural, pioche/grappin, combat, ennemis, plusieurs salles, sprites dessinés main.
