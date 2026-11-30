// Réglages du jeu : modifie ces valeurs pour changer la sensation.
const CONFIG = {
  ZOOM: 1.5,               // zoom sur le personnage : 1 = vue d'origine (960 × 540 px de salle), 1,5 = 640 × 360 px de salle, etc.
  ECRAN_W: 960, ECRAN_H: 540,   // taille de l'image réellement dessinée (le canvas), inchangée
  W: 960 / 1.5, H: 540 / 1.5,   // taille de la VUE en pixels de salle = ECRAN / ZOOM (à garder cohérente avec ZOOM ci-dessus)
  DT: 1 / 60,              // pas de temps fixe

  PLAYER_W: 36, PLAYER_H: 54,
  SPEED: 300,              // vitesse max horizontale (px/s)
  ACCEL: 2400,             // accélération au sol
  FRICTION: 3000,          // freinage au sol
  AIR_CONTROL: 0.8,        // contrôle en l'air (1 = comme au sol)

  STEP_UP: 14,             // petites marches du sol franchies sans sauter (px)

  GRAVITY: 2200,           // px/s²
  MAX_FALL: 900,           // vitesse de chute max
  JUMP_V: 760,             // force du saut
  JUMP_CUT: 0.45,          // si on relâche tôt, la montée est réduite
  COYOTE: 0.1,             // temps (s) pour sauter juste après avoir quitté un bord
  BUFFER: 0.12,            // temps (s) où un appui trop tôt est retenu

  FLY_SPEED: 700,          // vitesse du mode test (vol)

  DEADZONE: 0.25,          // zone morte du stick
  CAM_SMOOTH: 6,           // douceur de la caméra
  CAM_LOOKAHEAD: 80,       // avance de la caméra dans le sens du déplacement

  PARALLAX_FOND: 0.08,     // le mur de fond bouge de 8 % du mouvement de la caméra
  PARALLAX_MILIEU_1: 0.2,  // boisage lointain : 20 % du mouvement de la caméra
  PARALLAX_MILIEU_2: 0.45, // boisage plus proche : 45 %
  OPACITE_MILIEU: 1,       // multiplicateur d'opacité des deux boisages (0 = cachés)
  OPACITE_BOISAGE_1: 0,    // opacité du boisage lointain (0 = caché : remplacé par la couche de profondeur lointaine)
  OPACITE_BOISAGE_2: 0.5,  // opacité du boisage plus proche
  PARALLAX_COUCHE_1: 0.2,  // couche de profondeur lointaine (silhouettes bleu-gris) : 20 % du mouvement de la caméra
  PARALLAX_COUCHE_2: 0.45, // couche de profondeur moyenne (plus sombre) : 45 %
  OPACITE_COUCHE_1: 0.85,  // opacité de la couche lointaine
  OPACITE_COUCHE_2: 0.95,  // opacité de la couche moyenne
  OPACITE_BRUME: 0.5,      // opacité de la brume (fond_mur.png) posée sur la roche du mur de fond
  BORD_PROFONDEUR: 72,     // hauteur (px) de la bande de roche peinte le long du contour
  BORD_DECALAGE: 4,        // la bande déborde de ce nombre de px vers l'intérieur de la grotte
  BORD_OPACITE: 1,         // opacité de la bande (0 = cachée)
  COUCHE_OUVERTURE_FONDU: 110, // à l'embouchure du puits : le dessin des couches plafond n'apparaît que sur ce nombre de px sous la ligne du plafond (0 = coupé)
  COUCHE_OUVERTURE_X0: 1550,   // zone de l'embouchure du puits (abscisses de la salle) : début
  COUCHE_OUVERTURE_X1: 2250,   // fin
  COUCHE_OUVERTURE_RACCORD: 120, // largeur (px) du raccord progressif de chaque côté de la zone
  COUCHE_POUTRE: 0.9,       // poutre collée aux couches plafond, qui cache leur ligne à l'embouchure du puits (opacité, 0 = coupée)
  COUCHE_POUTRE_EPAISSEUR_1: 28, // épaisseur (px) de la poutre de la couche lointaine
  COUCHE_POUTRE_EPAISSEUR_2: 46, // épaisseur (px) de la poutre de la couche moyenne
  COUCHE_FONDU_PLAFOND: 260, // longueur (px) du fondu au-dessus du plafond des couches de profondeur (visible à l'embouchure du puits ; 0 = ancien rendu)
  PUITS_PAROIS: 1,         // opacité des parois de roche peintes du puits (0 = cachées)
  PUITS_PAROI_LARGEUR: 120, // largeur dessinée (px) des parois : environ la moitié dépasse dans la roche, hors de la vue
  PUITS_EAU: 1,            // opacité des filets d'eau du puits (0 = cachés)
  PUITS_EAU_VITESSE: 1,    // vitesse de l'écoulement de l'eau (0 = immobile)
  PUITS_CADRES: 1,         // opacité des cadres de boisage du puits (0 = cachés)
  PUITS_CHAINES: 1,        // chaînes du puits : 1 = normales, 0 = coupées (valeur entre les deux : plus courtes et plus calmes)
  PUITS_PROFONDEUR: 0.4,   // assombrissement du puits vers le bas (0 = coupé)
  PUITS_LUMIERE: 0.18,     // lumière froide en haut du puits (0 = coupée)
  RAILS_LISSAGE: 16,       // les rails suivent le sol, lissé de ± ce nombre de px (0 = suit chaque aspérité)
  RAILS_ENFONCEMENT: 7,    // les rails s'enfoncent de ce nombre de px dans le sol
  PLATEFORME_OPACITE: 1,   // opacité des plateformes et piliers en bois (0 = cachés ; les collisions restent)
  PLATEFORME_OMBRE: 1,     // ombre douce sous les plateformes et piliers (0 = coupée)
  PLATEFORME_MOUSSE: 1,    // quantité de mousse sur les plateformes concernées (0 = coupée)
  PLATEFORME_CHAINES: 1,   // longueur des chaînes sous les plateformes concernées (1 = normale, 0 = coupées)
  SINGE_LUEUR: 0,          // lueur chaude douce derrière le singe, comme une lampe de mineur : opacité au centre (0 = coupée)
  SINGE_LUEUR_RAYON: 62,   // rayon (px) de la lueur
  SINGE_LUEUR_COULEUR: '255, 205, 140',   // couleur de la lueur (rouge, vert, bleu)
  SINGE_LISERE: 0,         // liseré DUR autour du singe : épaisseur en px (0 = coupé ; 2 donne un effet « autocollant »)
  SINGE_LISERE_FLOU: 0,    // liseré DOUX : flou en px (0 = coupé ; essayer 6 à 9)
  SINGE_LISERE_COULEUR: 'rgba(255, 214, 150, 0.6)',   // couleur des liserés
  SINGE_AUTOECLAIRAGE: 0,  // opacité de la copie du singe redessinée par-dessus l'obscurité (0 = coupé ; presque sans effet tant que le dessin du singe est sombre)
  LAMPE_FRONTALE: 1,       // lampe frontale du singe : 1 = activée, 0 = coupée
  LAMPE_PORTEE: 240,       // portée du cône de lumière (px) ; 0 coupe le cône
  LAMPE_ANGLE: 26,         // ouverture du cône (degrés) ; 0 coupe le cône
  LAMPE_INCLINAISON: 8,    // le cône penche vers le bas de ce nombre de degrés
  LAMPE_COULEUR: '255, 214, 150',   // couleur de la lampe (rouge, vert, bleu)
  LAMPE_VACILLE: 0.05,     // vacillement de la portée et de l'intensité (0 = lumière fixe)
  OBSCURITE: 0.85,         // 0 = tout est éclairé, 1 = noir complet
  LUMIERE_SINGE: 260,      // rayon de lumière autour du singe (px)
  LUMIERE_LANTERNE: 300,   // rayon de lumière autour d'une lanterne (px)

  // Ambiance (chaque réglage à 0 coupe l'effet)
  OMBRE_CONTOUR: 0.35,     // ombre douce le long du contour de la grotte
  VIGNETTE: 0.45,          // assombrissement des bords de l'écran
  POUSSIERES: 60,          // nombre de grains de poussière
  BRAISES: 12,             // nombre de braises
  FAISCEAUX: 0.12,         // intensité des faisceaux de lumière
  BALANCEMENT: 3,          // balancement des lanternes (degrés ; chaque lanterne a le sien dans DECOR)
  FONDU_SORTANT: 0.35,     // changement de salle : durée de l'assombrissement (secondes ; 0 = pas de cette phase)
  PAUSE_NOIRE: 0.15,       // changement de salle : pause à l'écran noir (secondes)
  FONDU_ENTRANT: 0.5,      // changement de salle : durée de l'éclaircissement (secondes)
  ENTREE_RETRAIT: 40,      // distance (px) entre le bord de la salle et le singe à son arrivée
  CONTOUR_EPAISSEUR: 0,    // trait brun foncé le long du contour de la grotte (px ; 0 = invisible, 8 = ancien aspect)
  FORET_DECOR: 1,          // décor de la forêt dans la salle 2 (1 = affiché, 0 = caché)
  FORET_ASSOMBRIR: 0.35,   // les images de la forêt sont plus vives que la grotte : part de teinte sombre ajoutée (0 = images telles quelles)
  FORET_TEINTE: '8, 18, 14',   // couleur (R, V, B) de cette teinte sombre
  CHAMPIGNON_RAYON: 140,   // rayon de la lumière turquoise des champignons (px)
  CHAMPIGNON_COULEUR: '80, 230, 200',  // couleur de cette lumière (R, V, B)
  // Dégradé mine → forêt de la salle 2 : entre FORET_X0 (100 % mine) et FORET_X1 (100 % forêt), en pixels de la salle
  FORET_DEGRADE: 1,        // 0 = pas de dégradé (la salle 2 reste en décor de mine pour le fond et les bords)
  FORET_X0: 650,           // début du dégradé
  FORET_X1: 1350,          // fin du dégradé
  FORET_FOND_ECHELLE: 1.25,    // taille du mur de fond de la forêt (1 = taille de l'image, 512 px)
  FORET_FOND_OPACITE: 1,   // opacité maximale du mur de fond de la forêt (à droite du dégradé)
  FORET_TEINTE_FOND: '24, 70, 54',   // teinte vert-turquoise qui gagne le fond (R, V, B)
  FORET_TEINTE_FOND_OPACITE: 0.2,    // opacité maximale de cette teinte (0 = aucune)
  OBSCURITE_FORET: '2, 9, 7',  // couleur de l'obscurité au bout de la salle 2 (R, V, B) ; elle passe de la teinte chaude de la mine à celle-ci
  // Brèche de la salle 2 : la mine s'arrête sur un bord déchiré, la forêt commence derrière (sans fondu de fond)
  BRECHE_X: 1000,          // position du bord (px de la salle) ; 0 = ancien fondu entre FORET_X0 et FORET_X1
  BRECHE_IRREGULARITE: 26, // amplitude du bord déchiré (px ; 0 = bord droit)
  COUCHE_ANCRAGE_VERTICAL: 1,  // couches de profondeur (salle 1) : 1 = collées au vrai sol / plafond à toute hauteur (plus de fondu vertical) ; 0 = ancien décalage de parallaxe verticale
  // Arrière-plan de forêt de la salle 2 (arbres lointains et proches à parallaxe, entre FORET_X0 et FORET_X1 puis jusqu'au bout)
  ARRIERE_FORET: 1,                // 0 = coupé (la salle 2 retrouve exactement l'ancien rendu)
  ARRIERE_FORET_OPACITE_1: 0.75,   // arbres lointains (brumeux) : opacité maximale (0 = cachés)
  ARRIERE_FORET_OPACITE_2: 0.8,    // arbres proches : opacité maximale (0 = cachés)
  ARRIERE_FORET_PARALLAX_1: 0.25,  // vitesse des arbres lointains par rapport à la caméra (0 = collés à l'écran, 1 = collés au monde)
  ARRIERE_FORET_PARALLAX_2: 0.45,  // vitesse des arbres proches
  ARRIERE_FORET_ASSOMBRIR_1: 0.1,  // part de teinte sombre (FORET_TEINTE) ajoutée aux arbres lointains
  ARRIERE_FORET_ASSOMBRIR_2: 0.5,  // idem pour les arbres proches (image vive : à assombrir pour garder le singe lisible)
  ARRIERE_FORET_ECHELLE: 1,        // taille des arbres (1 = un peu plus hauts que la salle)
  LUCIOLES: 16,            // nombre de lucioles dans la forêt de la salle 2 (0 = aucune)
  LUCIOLES_COULEUR: '200, 255, 150',  // couleur des lucioles (R, V, B)
  // Commandes tactiles (téléphone) : voir src/tactile.js
  TACTILE_OPACITE: 0.55,   // opacité des commandes tactiles (0 = cachées et désactivées)
  TACTILE_JOYSTICK: 130,   // diamètre du joystick (px de l'écran)
  TACTILE_ZONE_MORTE: 0.2, // part du rayon du joystick sans effet (0 à 0,9)
  TACTILE_SAUT: 100        // diamètre du bouton de saut (px de l'écran)
};

// Plans du décor affichés (true) ou cachés (false) : pilotés par l'éditeur (src/editeur.js, avec ?editeur=1). Tous visibles dans le jeu.
const PLANS = { roche: true, fond: true, boisage: true, couches: true, bords: true, puits: true, objets: true, plateformes: true, lumiere: true };

// Valeurs d'origine des réglages (pour « remettre » et pour l'export de l'éditeur) puis réglages enregistrés par l'éditeur
// (src/editeur.js, panneau « Plans » > Réglages) : stockés dans le navigateur, appliqués ici même sans ?editeur=1.
const CONFIG_DEFAUT = Object.assign({}, CONFIG);
const CLE_REGLAGES = 'singe-mineur-reglages-v1';
(function appliquerReglagesEnregistres() {
  try {
    const j = JSON.parse(localStorage.getItem(CLE_REGLAGES));
    if (j && typeof j === 'object') for (const k in j) if (typeof CONFIG[k] === 'number' && typeof j[k] === 'number' && isFinite(j[k])) CONFIG[k] = j[k];
  } catch (e) { /* stockage indisponible ou illisible : réglages d'origine */ }
})();
