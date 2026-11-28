# Décor : prompts ChatGPT

Copie chaque prompt (bouton « copier » du bloc), colle-le dans ChatGPT (une image par prompt), puis envoie-moi l'image dans la conversation. Je la range dans `assets/decor/` sous le nom indiqué.

Consignes : même conversation ChatGPT pour toutes les images (meilleure cohérence) ; si le résultat n'est pas bon, redemande en décrivant ce qui cloche. Le fond vert est retiré par code.

## 1. Fond lointain (bouge très lentement) — `fond_mine.png` (paysage 1536×1024)

```
Génère une image au format paysage 1536×1024. Style dessin cartoon fait main pour jeu vidéo 2D, contours épais brun foncé, couleurs chaudes un peu désaturées, aspect gouache, ambiance de vieille mine sous une montagne. Sans texte, sans personnage, sans filigrane. Vue lointaine de l'intérieur d'une immense galerie de mine : étais et poutres en bois dans l'ombre, rails qui s'éloignent, minuscules lueurs lointaines, brume légère. Couleurs très sombres et peu contrastées (brun et bleu-gris foncé), composition étalée sans point d'attention au centre.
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

## 8. Couche de fond lointaine — `fond_milieu_1.png` (carré 1024×1024, bouge à 20 %)

```
Génère une image au format carré 1024×1024. Style dessin cartoon fait main pour jeu vidéo 2D, contours épais brun foncé, couleurs chaudes un peu désaturées, aspect gouache, ambiance de vieille mine sous une montagne. Sans texte, sans personnage, sans filigrane. Silhouettes lointaines et floues de cadres d'étais de mine en bois et d'arches de roche, en bleu-gris foncé très peu contrasté, avec beaucoup d'espace vide entre les formes, motif répétable dans tous les sens sans raccord visible. Sur fond vert uni #00FF00, sans ombre portée, sans dégradé.
```

Note : ChatGPT a peint ces silhouettes en vert plus foncé sur le vert (et non en bleu-gris). L'outil utilise donc l'obscurité du vert comme opacité et recolore les silhouettes en bleu-gris foncé par code (`COULEUR_SILHOUETTE` dans `outils/preparer_images.py`).

## 9. Couche de fond plus proche — `fond_milieu_2.png` (carré 1024×1024, bouge à 45 %)

```
Génère une image au format carré 1024×1024. Style dessin cartoon fait main pour jeu vidéo 2D, contours épais brun foncé, couleurs chaudes un peu désaturées, aspect gouache, ambiance de vieille mine sous une montagne. Sans texte, sans personnage, sans filigrane. Silhouettes plus proches de poutres en bois, de piliers de roche et de chaînes qui pendent, en brun-noir, un peu plus contrastées que le fond lointain, avec beaucoup d'espace vide entre les formes, motif répétable dans tous les sens sans raccord visible. Sur fond vert uni #00FF00, sans ombre portée, sans dégradé.
```

## 10. Bord de roche peint — `bord_roche.png` (paysage 1536×1024)

```
Génère une image au format paysage 1536×1024. Style dessin cartoon fait main pour jeu vidéo 2D, contours épais brun foncé, couleurs chaudes un peu désaturées, aspect gouache, ambiance de vieille mine sous une montagne. Sans texte, sans personnage, sans filigrane. Une bande horizontale de bord de roche de mine, vue de profil comme le dessus d'un sol rocheux, qui s'étend sur toute la largeur de l'image, de gauche à droite, au milieu de l'image, et fait environ 350 pixels de haut. En haut de la bande : un bord irrégulier avec de petits cailloux, des pierres qui dépassent, un peu de mousse sèche et des fissures, avec un fin liseré plus clair de teinte chaude sur le bord supérieur. En dessous : de la roche brun foncé avec des veines et des fissures, sur environ quatre fois la hauteur du bord irrégulier. Le motif doit se répéter à l'horizontale sans raccord visible entre le bord gauche et le bord droit. Sur fond vert uni #00FF00, sans ombre portée, sans dégradé.
```

Note : cette image contient de la mousse jaune-verte. L'outil la retire du fond vert par **distance à la couleur du fond** (et non par excès de vert) pour conserver la mousse, puis rend la bande répétable par un fondu de recouvrement de 12 % de la largeur.
