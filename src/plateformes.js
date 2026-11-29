// Plateformes de la salle 1 (escalier le long du mur de droite de la grande chambre, jusqu'au couloir de droite).
// Données seulement : modifie les nombres à la main pour déplacer ou redimensionner une plateforme.
// Coordonnées en pixels de la salle (voir le plan). Apparence provisoire (dessinée dans src/room.js).

// Champs de décor facultatifs (sans effet sur les collisions) : mousse = quantité sur le dessus (0 ou absent = aucune),
// chaines = positions (0 à 1 le long de la dalle) de chaînes qui pendent dessous ; piliers : jambe = 1 / -1 (jambe de force à droite / gauche).
// Plateformes PLEINES : x = bord gauche, y = DESSUS de la dalle, w = largeur, h = épaisseur (20 px).
const PLATEFORMES = [
  { x: 2160, y: 3080, w: 270, h: 20, mousse: 1 },   // 1 : dessus d'un « bloc » à ~105 px du sol, sur piliers
  { x: 2300, y: 2980, w: 110, h: 20, chaines: [0.7] },   // 2
  { x: 2170, y: 2880, w: 150, h: 20, mousse: 0.7, chaines: [0.3, 0.75] },   // 3 (élargie à 150 px)
  { x: 2260, y: 2790, w: 150, h: 20, chaines: [0.5] },   // 4 (élargie à 150 px)
  { x: 2060, y: 2690, w: 170, h: 20, mousse: 1 },   // 5
  { x: 2280, y: 2595, w: 150, h: 20, mousse: 0.6 }    // 6 : de plain-pied avec le couloir de droite
];

// Piliers en bois : VISUELS seulement (jamais de collision, on passe devant).
const PILIERS = [
  { x: 2152, y: 3100, w: 16, h: 100, jambe: 1 },   // sous la plateforme 1, jusqu'au sol (coupé par le contour de la grotte)
  { x: 2297, y: 3000, w: 16, h: 80, jambe: 1 }     // entre les plateformes 2 et 1
];
