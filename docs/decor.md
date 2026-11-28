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
