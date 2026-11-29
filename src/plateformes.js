// Plateformes de la salle 1 (escalier le long du mur de droite de la grande chambre, jusqu'au couloir de droite).
// Données seulement : modifie les nombres à la main pour déplacer ou redimensionner une plateforme.
// Coordonnées en pixels de la salle (voir le plan). Apparence provisoire (dessinée dans src/room.js).

// Plateformes PLEINES : x = bord gauche, y = DESSUS de la dalle, w = largeur, h = épaisseur (20 px).
const PLATEFORMES = [
  { x: 2160, y: 3080, w: 270, h: 20 },   // 1 : dessus d'un « bloc » à ~105 px du sol, sur piliers
  { x: 2300, y: 2980, w: 110, h: 20 },   // 2
  { x: 2170, y: 2880, w: 150, h: 20 },   // 3 (élargie à 150 px)
  { x: 2260, y: 2790, w: 150, h: 20 },   // 4 (élargie à 150 px)
  { x: 2060, y: 2690, w: 170, h: 20 },   // 5
  { x: 2280, y: 2595, w: 150, h: 20 }    // 6 : de plain-pied avec le couloir de droite
];

// Piliers en bois : VISUELS seulement (jamais de collision, on passe devant).
const PILIERS = [
  { x: 2152, y: 3100, w: 16, h: 100 },   // sous la plateforme 1, jusqu'au sol (coupé par le contour de la grotte)
  { x: 2297, y: 3000, w: 16, h: 80 }     // entre les plateformes 2 et 1
];
