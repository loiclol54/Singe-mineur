# Singe mineur — Conception

## Pitch
Un petit singe mineur explore d'anciennes mines et grottes sous la montagne, pioche à la main. Metroidvania 2D : monde connecté, zones fermées par des capacités à débloquer, retours en arrière.

## Univers et ton
Mines abandonnées, cavernes, vieux rails, lanternes. Ton aventure, un peu mystérieux, accessible.

## Technique
- HTML + JavaScript pur + Canvas, sans bibliothèque.
- Entrées : DualSense via l'API Gamepad ; clavier en secours.
- Style visuel final : dessiné main / cartoon. En v1, formes colorées simples en attendant les sprites.

## Mouvements
| Capacité | Quand |
|---|---|
| Déplacement gauche/droite | v1 |
| Saut (hauteur variable) | v1 |
| Double saut | plus tard (à débloquer) |
| Dash (esquive) | plus tard (à débloquer) |
| Saut mural | plus tard (à débloquer) |
| Grappin / pioche (s'accrocher, casser des blocs) | plus tard (à débloquer) |

## Combat
Mêlée à la pioche : coups rapprochés, ennemis simples, puis boss. Pas avant la v1.

## Contrôles prévus (DualSense)
- Stick gauche / croix : se déplacer
- Croix (✕) : sauter
- Carré : attaque pioche (plus tard)
- Rond : dash (plus tard)
- Clavier : flèches ou Q/D + espace
- Mode test (vol, pour visiter les salles) : T ou bouton Options, puis flèches/ZQSD ou stick/croix

## Salles
Chaque salle est dessinée à la main par Loïc : un trait noir qui est le **contour de la grotte** (rocher de l'autre côté du trait, singe dessiné à l'échelle). Là où le trait touche le bord de la photo, c'est une **sortie vers une autre salle**. Les petits traits ou points collés au contour sont des arrêts de crayon, ignorés.

Claude convertit la photo avec `outils/dessin_vers_salle.py` (contour lissé + collisions par rectangles, dans un fichier généré `src/salleN.js`). Pas de grille de tuiles dessinée à la main. Les plateformes sont ajoutées à part dans `src/room.js`.

## Références visuelles
Le style et la mise en scène des salles s'inspirent de l'ambiance et des techniques de **Hollow Knight** et **Hollow Knight : Silksong** (inspiration seulement : aucune copie d'images ni de personnages). Points à retenir :
- **Plusieurs couches de profondeur** qui défilent à des vitesses différentes (fond très lointain presque immobile, plan de jeu, premier plan).
- **Décor sombre et peu saturé**, pour que le personnage reste toujours lisible.
- **Une palette par zone**, avec des touches chaudes (lanternes, braises) qui ressortent sur des fonds froids.
- **Lumière dessinée**, complétée par des halos, des faisceaux de lumière et un vignettage sur les bords de l'écran.
- **Premier plan sombre et flou**, qui donne de la profondeur.
- **Atmosphère animée** : poussière, braises, chaînes, lanternes qui vacillent. Presque rien n'est parfaitement immobile.
- **Salles composées à partir d'éléments réutilisables** (rochers, poutres, stalactites) avec des **bords de roche peints** au sol, au plafond et sur les murs.
- **Caméra douce**, avec possibilité de regarder en haut ou en bas.

## Première version jouable (v1)
Une salle plus grande que l'écran avec :
- déplacement gauche/droite
- saut avec gravité
- collisions avec sol, murs et plateformes
- caméra qui suit le singe en douceur, bornée aux limites de la salle
- manette DualSense + clavier

Hors v1 : combat, ennemis, capacités, plusieurs salles, sauvegarde, son.

## Idées pour la suite
Capacités dans l'ordre : double saut → dash → saut mural → pioche/grappin ; puis plusieurs salles, ennemis, premier boss.
