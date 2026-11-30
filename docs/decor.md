# Décor : prompts ChatGPT

Copie chaque prompt (bouton « copier » du bloc), colle-le dans ChatGPT (une image par prompt), puis envoie-moi l'image dans la conversation. Je la range dans `assets/decor/` sous le nom indiqué.

Consignes : même conversation ChatGPT pour toutes les images (meilleure cohérence) ; si le résultat n'est pas bon, redemande en décrivant ce qui cloche. Le fond vert est retiré par code.

## 1. Mur de fond (bouge très lentement) — `fond_mur.png` (carré 1024×1024)

```
Génère une image au format carré 1024×1024. Style dessin cartoon fait main pour jeu vidéo 2D, aspect gouache, ambiance de vieille mine sous une montagne. Sans texte, sans personnage, sans filigrane. Texture de grande paroi de roche de mine très sombre, vue de face à plat, en bleu-gris foncé (tons #1c2230, #2a3347 et #3a4560), peu saturée, faible contraste, avec de larges blocs de roche, des fissures discrètes et un léger voile de brume. Aucun objet, aucune lueur, aucun horizon, aucun sol, aucun élément qui se détache du fond : la texture remplit toute l'image de façon uniforme. Motif répétable dans tous les sens, sans raccord visible entre les bords opposés.
```

## 2. Texture de la roche — `roche.png` (carré 1024×1024)

```
Génère une image au format carré 1024×1024. Style dessin cartoon fait main pour jeu vidéo 2D, contours épais brun foncé, couleurs chaudes un peu désaturées, aspect gouache, ambiance de vieille mine sous une montagne. Sans texte, sans personnage, sans filigrane. Texture de roche de mine brun foncé, vue de face à plat, fissures et veines de minerai discrètes, motif répétable sans raccord visible sur les bords, sans perspective, sans éclairage marqué.
```

## 3. Lanterne — `lanterne.png` (carré 1024×1024)

```
Génère une image au format carré 1024×1024. Style dessin cartoon fait main pour jeu vidéo 2D, contours épais brun foncé, couleurs chaudes un peu désaturées, aspect gouache, ambiance de vieille mine sous une montagne. Sans texte, sans personnage, sans filigrane. Une vieille lanterne de mineur en métal avec sa flamme jaune-orangé qui brille, suspendue à une courte chaîne, vue de face, un seul objet centré. Sur fond vert uni #00FF00, sans ombre portée, sans dégradé.
```

## 4. Étai en bois vertical — `poutre.png` (portrait 1024×1536)

```
Génère une image au format portrait 1024×1536. Style dessin cartoon fait main pour jeu vidéo 2D, contours épais brun foncé, couleurs chaudes un peu désaturées, aspect gouache, ambiance de vieille mine sous une montagne. Sans texte, sans personnage, sans filigrane. Un étai de mine vertical en bois brut avec des ferrures et des clous, vue de face, qui occupe toute la hauteur de l'image. Sur fond vert uni #00FF00, sans ombre portée, sans dégradé.
```

## 5. Rails — `rails.png` (paysage 1536×1024)

```
Génère une image au format paysage 1536×1024. Style dessin cartoon fait main pour jeu vidéo 2D, contours épais brun foncé, couleurs chaudes un peu désaturées, aspect gouache, ambiance de vieille mine sous une montagne. Sans texte, sans personnage, sans filigrane. Une bande horizontale de rails de mine avec traverses en bois, vue de côté, qui se prolonge de gauche à droite jusqu'aux bords de l'image, au milieu de l'image. Sur fond vert uni #00FF00, sans ombre portée, sans dégradé.
```

## 6. Wagonnet — `wagonnet.png` (paysage 1536×1024)

```
Génère une image au format paysage 1536×1024. Style dessin cartoon fait main pour jeu vidéo 2D, contours épais brun foncé, couleurs chaudes un peu désaturées, aspect gouache, ambiance de vieille mine sous une montagne. Sans texte, sans personnage, sans filigrane. Un wagonnet de mine en métal et bois, vide, un peu rouillé, vue de côté, un seul objet centré. Sur fond vert uni #00FF00, sans ombre portée, sans dégradé.
```

## 7. Caisses et tonneaux — `caisses.png` (paysage 1536×1024)

```
Génère une image au format paysage 1536×1024. Style dessin cartoon fait main pour jeu vidéo 2D, contours épais brun foncé, couleurs chaudes un peu désaturées, aspect gouache, ambiance de vieille mine sous une montagne. Sans texte, sans personnage, sans filigrane. Un petit tas de caisses en bois et de tonneaux de mine, vue de face, un seul groupe centré. Sur fond vert uni #00FF00, sans ombre portée, sans dégradé.
```

## 8. Texture de bois (boisage de mine) — `bois_planches.png` (carré 1024×1024)

```
Génère une image au format carré 1024×1024. Style dessin cartoon fait main pour jeu vidéo 2D, aspect gouache, ambiance de vieille mine sous une montagne. Sans texte, sans personnage, sans filigrane. Texture de vieux bois de mine : planches et rondins verticaux serrés, grain visible, fentes, nœuds et quelques taches sombres, en brun moyen (tons #4a3220, #6b4a2e et #8a6240), vue de face à plat. Aucun objet, aucune ferrure, aucun clou, aucun contour de forme : la texture remplit toute l'image de façon uniforme. Motif répétable dans tous les sens, sans raccord visible entre les bords opposés.
```

Note : les 2 couches de boisage (poteaux, poutres, jambes de force) ne sont PAS des images : elles sont fabriquées par `src/decor.js` à partir de cette texture. Ainsi tout est relié et rien ne flotte.

## 9. Bord de roche peint — `bord_roche.png` (paysage 1536×1024)

```
Génère une image au format paysage 1536×1024. Style dessin cartoon fait main pour jeu vidéo 2D, contours épais brun foncé, couleurs chaudes un peu désaturées, aspect gouache, ambiance de vieille mine sous une montagne. Sans texte, sans personnage, sans filigrane. Une bande horizontale de bord de roche de mine, vue de profil comme le dessus d'un sol rocheux, qui s'étend sur toute la largeur de l'image, de gauche à droite, au milieu de l'image, et fait environ 350 pixels de haut. En haut de la bande : un bord irrégulier avec de petits cailloux, des pierres qui dépassent, un peu de mousse sèche et des fissures, avec un fin liseré plus clair de teinte chaude sur le bord supérieur. En dessous : de la roche brun foncé avec des veines et des fissures, sur environ quatre fois la hauteur du bord irrégulier. Le motif doit se répéter à l'horizontale sans raccord visible entre le bord gauche et le bord droit. Sur fond vert uni #00FF00, sans ombre portée, sans dégradé.
```

Note : cette image contient de la mousse jaune-verte. L'outil la retire du fond vert par **distance à la couleur du fond** (et non par excès de vert) pour conserver la mousse, puis rend la bande répétable par un fondu de recouvrement de 12 % de la largeur.

---

# Couches de profondeur (technique Hollow Knight)

Quatre bandes de roche peintes, ancrées au sol et au plafond de la salle. Chaque bande se répète à l'horizontale ; une masse de roche continue occupe le bord d'ancrage (bas pour « sol », haut pour « plafond »), pour que rien ne flotte. L'outil retire le fond vert, rend la bande répétable, vérifie qu'elle est d'une seule pièce et prolonge le bord d'ancrage de 400 px (en s'estompant).

## 10. Couche lointaine, sol — `couche_lointaine_sol.png` (paysage 1536×1024)

```
Génère une image au format paysage 1536×1024. Style dessin cartoon fait main pour jeu vidéo 2D, aspect gouache, ambiance de vieille mine sous une montagne, vue lointaine, silhouettes peintes aux contours souples et peu marqués. Sans texte, sans personnage, sans filigrane. Une longue bande de formations rocheuses de grotte vues de loin, qui monte du bord BAS de l'image et s'étend sur toute la largeur : une masse de roche continue occupe tout le bas de l'image (environ 40 % de la hauteur), et sur cette masse se dressent des piliers, des arches, des pics de stalagmites, des éboulis et parfois un vieux cadre d'étai de mine en bois posé sur la roche. Tout est relié à la masse du bas, rien ne flotte. Couleurs bleu-gris froid (#2b3446 à #46526e), peu saturées, faible contraste, avec un effet de brume : les formes sont légèrement floues et les plus éloignées plus claires. La bande doit se répéter à l'horizontale sans raccord visible entre le bord gauche et le bord droit. Sur fond vert uni #00FF00 au-dessus des formations, sans ombre portée, sans dégradé.
```

## 11. Couche lointaine, plafond — `couche_lointaine_plafond.png` (paysage 1536×1024)

```
Génère une image au format paysage 1536×1024. Style dessin cartoon fait main pour jeu vidéo 2D, aspect gouache, ambiance de vieille mine sous une montagne, vue lointaine, silhouettes peintes aux contours souples et peu marqués. Sans texte, sans personnage, sans filigrane. Une longue bande de formations rocheuses de grotte vues de loin, qui descend du bord HAUT de l'image et s'étend sur toute la largeur : une masse de roche continue occupe tout le haut de l'image (environ 40 % de la hauteur), et de cette masse pendent des stalactites, des masses de roche, des racines et parfois de vieilles poutres de mine cassées. Tout est relié à la masse du haut, rien ne flotte. Couleurs bleu-gris froid (#2b3446 à #46526e), peu saturées, faible contraste, avec un effet de brume : les formes sont légèrement floues et les plus éloignées plus claires. La bande doit se répéter à l'horizontale sans raccord visible entre le bord gauche et le bord droit. Sur fond vert uni #00FF00 sous les formations, sans ombre portée, sans dégradé.
```

## 12. Couche moyenne, sol — `couche_moyenne_sol.png` (paysage 1536×1024)

```
Génère une image au format paysage 1536×1024. Style dessin cartoon fait main pour jeu vidéo 2D, aspect gouache, ambiance de vieille mine sous une montagne, vue à moyenne distance, contours un peu plus marqués. Sans texte, sans personnage, sans filigrane. Une longue bande de roche de grotte qui monte du bord BAS de l'image et s'étend sur toute la largeur : une masse de roche continue occupe tout le bas de l'image (environ 40 % de la hauteur), et sur cette masse se dressent de gros rochers, des tas d'éboulis, des piliers de roche, des poutres de mine cassées et des rails tordus. Tout est relié à la masse du bas, rien ne flotte. Couleurs sombres bleu-brun (#2a2833 à #3d3340), un peu de mousse sèche, contraste modéré, plus sombre et plus net que le fond lointain. La bande doit se répéter à l'horizontale sans raccord visible entre le bord gauche et le bord droit. Sur fond vert uni #00FF00 au-dessus de la roche, sans ombre portée, sans dégradé.
```

## 13. Couche moyenne, plafond — `couche_moyenne_plafond.png` (paysage 1536×1024)

```
Génère une image au format paysage 1536×1024. Style dessin cartoon fait main pour jeu vidéo 2D, aspect gouache, ambiance de vieille mine sous une montagne, vue à moyenne distance, contours un peu plus marqués. Sans texte, sans personnage, sans filigrane. Une longue bande de roche de grotte qui descend du bord HAUT de l'image et s'étend sur toute la largeur : une masse de roche continue occupe tout le haut de l'image (environ 40 % de la hauteur), et de cette masse pendent de grosses stalactites, des racines épaisses, des chaînes et des poutres de mine cassées. Tout est relié à la masse du haut, rien ne flotte. Couleurs sombres bleu-brun (#2a2833 à #3d3340), un peu de mousse sèche, contraste modéré, plus sombre et plus net que le fond lointain. La bande doit se répéter à l'horizontale sans raccord visible entre le bord gauche et le bord droit. Sur fond vert uni #00FF00 sous la roche, sans ombre portée, sans dégradé.
```

---

# Salle 2 : transition mine → forêt (toujours dans une grotte)

Objectif : passer de la mine à une forêt souterraine **sans brutalité**. La forêt reste dans une grotte : pas de ciel, pas de soleil, pas d'horizon ; la lumière vient des lanternes, de champignons lumineux et de quelques lucioles. Le décor de la salle 1 (roche, bois, étais, lanternes, rails) est **réutilisé et envahi progressivement** par la végétation (mousse, racines, lianes, champignons), d'ouest en est. Le code fait le dégradé : il fond l'image « mine » vers l'image « forêt » selon la position dans la salle.

**Important : fond MAGENTA pour les plantes.** Ces images contiennent beaucoup de vert : le fond vert `#00FF00` les abîmerait. Pour les images 14, 16, 17, 18, 19, 20, 21 et 22, utilise un **fond magenta uni `#FF00FF`** (écrit dans le prompt). Je ferai évoluer `outils/preparer_images.py` pour retirer le magenta quand les images arriveront. Les images 15 est une texture opaque (pas de fond).

Palette de la forêt : vert mousse sombre et peu saturé (`#2f4a2a`, `#4f6b2f`, `#7a9a3a`), bleu-gris froid de la roche (comme la salle 1), **un peu de bois brun chaud** (`#4a3220`, `#6b4a2e`) pour garder la parenté avec la mine, et **turquoise lumineux** (`#3fd6b5`) seulement pour les champignons lumineux.

Même conversation ChatGPT que les images précédentes si possible (cohérence du style). **Priorité : images 14 à 19** (indispensables). Les images 20 à 22 sont des bonus.

## 14. Bord de roche forêt — `bord_foret.png` (paysage 1536×1024)

```
Génère une image au format paysage 1536×1024. Style dessin cartoon fait main pour jeu vidéo 2D, contours épais brun foncé, couleurs un peu désaturées, aspect gouache, ambiance de forêt souterraine dans une grotte (aucun ciel, aucune lumière du jour). Sans texte, sans personnage, sans filigrane. Une bande horizontale de bord de roche de grotte envahie par la végétation, vue de profil comme le dessus d'un sol rocheux, qui s'étend sur toute la largeur de l'image, de gauche à droite, au milieu de l'image, et fait environ 350 pixels de haut. Même construction que le bord de roche de mine : en haut de la bande, un bord irrégulier avec de petits cailloux, des pierres qui dépassent et des fissures, mais ici recouvert d'une épaisse mousse vert sombre (tons #2f4a2a, #4f6b2f, #7a9a3a), de petites touffes d'herbe de grotte, de fines racines qui rampent et de minuscules champignons ; un fin liseré plus clair sur le bord supérieur. En dessous : de la roche brun foncé et gris-bleu avec des veines, des fissures et des racines, sur environ quatre fois la hauteur du bord irrégulier. Le motif doit se répéter à l'horizontale sans raccord visible entre le bord gauche et le bord droit. Sur fond magenta uni #FF00FF, sans ombre portée, sans dégradé.
```

## 15. Mur de fond forêt — `fond_foret.png` (carré 1024×1024)

```
Génère une image au format carré 1024×1024. Style dessin cartoon fait main pour jeu vidéo 2D, aspect gouache, ambiance de forêt souterraine dans une grotte, très sombre. Sans texte, sans personnage, sans filigrane. Texture de grande paroi de grotte vue de face à plat, en bleu-gris foncé (tons #1c2230, #2a3347 et #3a4560) avec une légère teinte vert-bleu, peu saturée, faible contraste, sur laquelle de très grosses racines et de vieux troncs sombres, flous et lointains, descendent à la verticale, avec un voile de brume. Aucune lueur, aucun ciel, aucun horizon, aucun sol, aucun élément qui se détache nettement du fond : la texture remplit toute l'image de façon uniforme et doit rester discrète. Motif répétable dans tous les sens, sans raccord visible entre les bords opposés.
```

## 16. Étai de mine envahi — `etai_envahi.png` (portrait 1024×1536)

```
Génère une image au format portrait 1024×1536. Style dessin cartoon fait main pour jeu vidéo 2D, contours épais brun foncé, couleurs un peu désaturées, aspect gouache, ambiance de forêt souterraine dans une grotte. Sans texte, sans personnage, sans filigrane. Un étai de mine vertical en bois brut avec des ferrures et des clous (même style qu'un étai de vieille mine : poteau en bois, bandes de fer rouillé à rivets), vue de face, qui occupe toute la hauteur de l'image, mais ENVAHI par la forêt : de la mousse vert sombre sur le haut et sur les côtés, des racines qui s'enroulent autour du poteau et descendent au sol, quelques lianes fines, et un petit groupe de champignons au pied. Le bois et le fer restent bien visibles : c'est encore un étai de mine, qui se fait avaler par la nature. Sur fond magenta uni #FF00FF, sans ombre portée, sans dégradé.
```

## 17. Racines qui pendent du plafond — `racines_plafond.png` (paysage 1536×1024)

```
Génère une image au format paysage 1536×1024. Style dessin cartoon fait main pour jeu vidéo 2D, contours épais brun foncé, couleurs un peu désaturées, aspect gouache, ambiance de forêt souterraine dans une grotte. Sans texte, sans personnage, sans filigrane. Un enchevêtrement de grosses racines brunes, de fines racines et de lianes qui pendent du bord HAUT de l'image et s'étendent sur toute la largeur : elles sont toutes attachées à une masse continue de racines et de roche en haut de l'image (environ 25 % de la hauteur) et descendent à des longueurs différentes, certaines avec de la mousse vert sombre et de petites feuilles. Rien ne flotte : tout part du bord haut. La bande doit se répéter à l'horizontale sans raccord visible entre le bord gauche et le bord droit. Sur fond magenta uni #FF00FF sous les racines, sans ombre portée, sans dégradé.
```

## 18. Racines et mousse au sol — `racines_sol.png` (paysage 1536×1024)

```
Génère une image au format paysage 1536×1024. Style dessin cartoon fait main pour jeu vidéo 2D, contours épais brun foncé, couleurs un peu désaturées, aspect gouache, ambiance de forêt souterraine dans une grotte. Sans texte, sans personnage, sans filigrane. Une bande basse de végétation de sol qui s'étend sur toute la largeur de l'image, posée sur le bord BAS de l'image : de grosses racines qui rampent et s'arquent, des tapis de mousse vert sombre, de petites touffes d'herbe de grotte et quelques cailloux, le tout d'environ 250 pixels de haut au maximum, vue de côté. Tout repose sur le bord bas, rien ne flotte. La bande doit se répéter à l'horizontale sans raccord visible entre le bord gauche et le bord droit. Sur fond magenta uni #FF00FF au-dessus de la végétation, sans ombre portée, sans dégradé.
```

## 19. Champignons lumineux — `champignons.png` (carré 1024×1024)

```
Génère une image au format carré 1024×1024. Style dessin cartoon fait main pour jeu vidéo 2D, contours épais brun foncé, couleurs un peu désaturées, aspect gouache, ambiance de forêt souterraine dans une grotte. Sans texte, sans personnage, sans filigrane. Un groupe de champignons de grotte lumineux de tailles différentes (un grand, deux moyens, quelques petits) posés sur un petit tas de mousse et de racines, vus de face. Les chapeaux sont turquoise lumineux (#3fd6b5) avec des points clairs et un dessous plus pâle, les pieds sont crème pâle ; un seul groupe centré. Dessine seulement les champignons eux-mêmes, sans halo ni aura autour (la lueur sera ajoutée par le jeu). Sur fond magenta uni #FF00FF, sans ombre portée, sans dégradé.
```

## 20. Fougères et plantes de grotte (bonus) — `fougeres.png` (carré 1024×1024)

```
Génère une image au format carré 1024×1024. Style dessin cartoon fait main pour jeu vidéo 2D, contours épais brun foncé, couleurs un peu désaturées, aspect gouache, ambiance de forêt souterraine dans une grotte. Sans texte, sans personnage, sans filigrane. Un bouquet de grandes fougères et de larges feuilles de plantes de grotte vert sombre (tons #2f4a2a, #4f6b2f, #7a9a3a), qui sortent d'un petit tas de mousse et de racines posé au bas de l'image, vu de face, un seul groupe centré. Sur fond magenta uni #FF00FF, sans ombre portée, sans dégradé.
```

## 21. Rails envahis (bonus) — `rails_envahis.png` (paysage 1536×1024)

```
Génère une image au format paysage 1536×1024. Style dessin cartoon fait main pour jeu vidéo 2D, contours épais brun foncé, couleurs un peu désaturées, aspect gouache, ambiance de forêt souterraine dans une grotte. Sans texte, sans personnage, sans filigrane. Une bande horizontale de vieux rails de mine avec traverses en bois (même style que des rails de mine), vue de côté, qui se prolonge de gauche à droite jusqu'aux bords de l'image, au milieu de l'image, mais cassée et envahie : traverses pourries, rails rouillés tordus par endroits, mousse vert sombre, racines qui passent par-dessus et petites touffes d'herbe. Le motif doit se répéter à l'horizontale sans raccord visible entre le bord gauche et le bord droit. Sur fond magenta uni #FF00FF, sans ombre portée, sans dégradé.
```

## 22. Lanterne moussue (bonus) — `lanterne_mousse.png` (carré 1024×1024)

```
Génère une image au format carré 1024×1024. Style dessin cartoon fait main pour jeu vidéo 2D, contours épais brun foncé, couleurs un peu désaturées, aspect gouache, ambiance de forêt souterraine dans une grotte. Sans texte, sans personnage, sans filigrane. La même vieille lanterne de mineur en métal que dans la mine, avec sa flamme jaune-orangé qui brille, suspendue à une courte chaîne, vue de face, mais couverte de mousse vert sombre sur le dessus, avec une racine fine enroulée autour de la chaîne et un petit champignon turquoise sur le toit ; un seul objet centré. Sur fond magenta uni #FF00FF, sans ombre portée, sans dégradé.
```

## Ce que fera le code (étape 3, après réception des images)

- Dégradé le long de la salle 2 (entrée = mine, sortie = forêt) : fondu de `bord_roche` vers `bord_foret`, de `fond_mur` vers `fond_foret`, teinte et lumière qui passent du bleu-gris au vert-turquoise.
- Au début de la salle : étais et lanternes de la mine ; au milieu : `etai_envahi`, `lanterne_mousse`, rails envahis, racines qui commencent à pendre ; à la fin : racines, mousse, fougères et champignons lumineux (qui éclairent), lucioles.
- L'outil `outils/preparer_images.py` est adapté au fond magenta (fait). Les images de la forêt sont dans `assets/decor/` mais ne sont pas encore utilisées par le jeu (étape 3b).

## Images de la forêt préparées (étape 3a)

Outil : `python3 outils/preparer_images.py DOSSIER_SOURCES DOSSIER_SORTIE` avec les 9 originaux nommés comme ci-dessus (les originaux ne sont pas dans le dépôt). Traitement propre au fond magenta : retrait par distance à la couleur du fond, retrait du rose mélangé aux bords (seul l'excès commun au rouge et au bleu est retiré : les oranges et les bruns ne bougent pas), réduction avec couleurs pré-multipliées, PNG en **palette de 256 couleurs** avec transparence (5 fois plus léger). Tailles finales (total 0,83 Mo) : `etai_envahi` 390×700, `champignons` 700×616, `fougeres` 700×622, `lanterne_mousse` 316×700, `bord_foret` 901×278 (bas estompé comme `bord_roche`), `racines_plafond` 901×389, `racines_sol` 901×158, `rails_envahis` 901×179 (les 4 bandes sont répétables, fondu de recouvrement de 12 %), `fond_foret` 512×512 (texture opaque répétable ; 512 px car le bruit de l'image alourdit trop le PNG au-delà). Les couleurs d'origine sont plus vives que la grotte : le jeu les assombrira et les teintera par le code.


# Salle 2 : arrière-plan de forêt (images de Loïc, fond magenta #FF00FF)
Images utilisées par le jeu (préparées par `outils/preparer_images.py`, 0,55 Mo en tout ; les originaux ne sont pas dans le dépôt) :
- `arbres_lointains.png` (23) : rangée de grands troncs brumeux bleu-vert, 2ᵉ couche de parallaxe lente (`ARRIERE_FORET_PARALLAX_1`)
- `arbres_proches.png` (24) : gros troncs noueux avec mousse et lianes, assombris (`ARRIERE_FORET_ASSOMBRIR_2`), parallaxe plus rapide
- `feuillage_haut.png` (25) : voûte de feuillage et lianes, bande accrochée au plafond (`feuillage-plafond-1`)
- `buissons.png` (26) : sous-bois posé au sol (`buissons-sol-1`)
- `arbre_isole.png` (27) : grand arbre isolé, 2 exemplaires derrière le bord de roche (`arbre-1`, `arbre-2`)
Les prompts sont ceux donnés dans la conversation : format paysage 1536×1024 (portrait 1024×1536 pour l'arbre), style cartoon fait main, contours brun foncé, gouache, ambiance de forêt souterraine, bandes répétables à l'horizontale, fond magenta uni #FF00FF.
