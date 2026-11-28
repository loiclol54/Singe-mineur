#!/usr/bin/env python3
"""Ajoute du relief (parois ondulées, plus rocheuses) au contour d'une salle générée.

Usage : python3 outils/ajouter_relief.py ENTREE.js SORTIE.js [GRAINE]
 - ENTREE.js : salle « lisse » (fichier généré par dessin_vers_salle.py), par exemple outils/salle1_lisse.js
 - SORTIE.js : salle avec relief (par exemple src/salle1.js)
 - GRAINE    : change l'aspect de la roche (7 par défaut ; même graine = même résultat)
Le contour est déformé AVANT de recalculer les collisions : ce qu'on voit et ce qui bloque le singe coïncident.
Réglages : voir les constantes ci-dessous (intensité, zones protégées).
"""
import json, os, sys
sys.dont_write_bytecode = True          # pas de dossier __pycache__ dans le dépôt
import numpy as np
from PIL import Image, ImageDraw

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from dessin_vers_salle import decompose, CELL, PLAYER_H      # noqa: E402

# --- Réglages ---
PAS = 16.0                 # le contour est rééchantillonné tous les PAS pixels (augmenté si besoin pour rester sous MAX_POINTS)
GRANDES = (300.0, 120.0)   # longueurs d'onde des grandes ondulations (px)
AMP_GRANDES = 12.0         # amplitude des grandes ondulations (px)
PETITES = (60.0, 30.0)     # longueurs d'onde des petites aspérités (px)
AMP_PETITES = 4.0          # amplitude des petites aspérités (px)
FACTEUR_SOL = 0.25         # le sol (normale vers le haut) est presque lisse : amplitude × 0,25
MARGE_BORD = 150.0         # pas de relief à moins de ce nombre de pixels d'une sortie (les sorties restent inchangées)
TRANSITION = 120.0         # largeur de la transition douce autour des zones protégées
ZONES = [                  # zones protégées (x1, y1, x2, y2) : pas de relief
    (2400, 2400, 99999, 2650),   # couloir de droite
    (-99999, 3050, 300, 99999),  # ouverture de gauche
]
AUTOUR_DEPART = 150.0      # pas de relief autour du point de départ du singe
MAX_POINTS = 1500
SURECH = 4                 # suréchantillonnage pour transformer le contour en cellules

def lire(chemin):
    t = open(chemin, encoding='utf-8').read()
    return json.loads(t[t.index('=') + 1:].strip().rstrip(';'))

def lisse(t):
    t = np.clip(t, 0, 1)
    return t * t * (3 - 2 * t)

def bruit_periodique(n_pts, longueur_totale, longueur_onde, rng):
    """Bruit 1D lisse et continu (valeurs aléatoires interpolées en cosinus), qui se referme sur lui-même."""
    n = max(3, int(round(longueur_totale / longueur_onde)))
    v = rng.uniform(-1, 1, n)
    s = np.arange(n_pts) * (longueur_totale / n_pts) / (longueur_totale / n)
    i0 = np.floor(s).astype(int) % n; i1 = (i0 + 1) % n; f = s - np.floor(s)
    f = (1 - np.cos(f * np.pi)) / 2
    return v[i0] * (1 - f) + v[i1] * f

def reechantillonner(pts, pas):
    pts = np.array(pts, float); fermé = np.vstack([pts, pts[:1]])
    seg = np.hypot(*np.diff(fermé, axis=0).T); cum = np.concatenate([[0], np.cumsum(seg)])
    L = cum[-1]; n = max(8, int(round(L / pas)))
    s = np.linspace(0, L, n, endpoint=False)
    return np.column_stack([np.interp(s, cum, fermé[:, 0]), np.interp(s, cum, fermé[:, 1])]), L

def chaikin(pts):
    nxt = np.roll(pts, -1, axis=0)
    out = np.empty((len(pts) * 2, 2)); out[0::2] = 0.75 * pts + 0.25 * nxt; out[1::2] = 0.25 * pts + 0.75 * nxt
    return out

def dist_rect(p, r):
    dx = np.maximum(np.maximum(r[0] - p[:, 0], p[:, 0] - r[2]), 0); dy = np.maximum(np.maximum(r[1] - p[:, 1], p[:, 1] - r[3]), 0)
    return np.hypot(dx, dy)

def protection(pts, largeur, hauteur, depart, sorties):
    """Facteur de protection (0 = intouchable, 1 = relief complet) pour des points (x, y) quelconques."""
    f = np.ones(len(pts))
    dist_bord = np.minimum.reduce([pts[:, 0], largeur - pts[:, 0], pts[:, 1], hauteur - pts[:, 1]])
    f *= lisse(dist_bord / 40.0)                         # les points sur le bord de la salle (ou au-delà) ne bougent pas
    for e in sorties:                                     # les sorties et leurs abords ne bougent pas
        a, b = e['debut'], e['fin']
        r = {'haut': (a, 0, b, 0), 'bas': (a, hauteur, b, hauteur), 'gauche': (0, a, 0, b), 'droite': (largeur, a, largeur, b)}[e['cote']]
        f *= lisse((dist_rect(pts, r) - MARGE_BORD) / TRANSITION)
    for z in ZONES:                                       # couloir de droite, ouverture de gauche
        f *= lisse(dist_rect(pts, z) / TRANSITION)
    f *= lisse(dist_rect(pts, (depart['x'] - AUTOUR_DEPART, depart['y'] - AUTOUR_DEPART, depart['x'] + 36 + AUTOUR_DEPART, depart['y'] + PLAYER_H + AUTOUR_DEPART)) / TRANSITION)
    return f

def appliquer_relief(boucle, largeur, hauteur, depart, sorties, graine):
    rng = np.random.default_rng(graine)
    L = float(np.hypot(*np.diff(np.vstack([boucle, boucle[:1]]), axis=0).T).sum())
    pas = max(PAS, 2.04 * L / MAX_POINTS)            # après lissage les points doublent : on reste sous MAX_POINTS
    pts, L = reechantillonner(boucle, pas)
    n = len(pts)
    # tangente et normale vers l'intérieur de la salle (le contour est orienté avec la salle à droite : y vers le bas)
    tang = np.roll(pts, -2, axis=0) - np.roll(pts, 2, axis=0)
    tang /= np.maximum(np.hypot(*tang.T), 1e-9)[:, None]
    normale = np.column_stack([-tang[:, 1], tang[:, 0]])
    # bruit le long du contour
    g = 0.6 * bruit_periodique(n, L, GRANDES[0], rng) + 0.4 * bruit_periodique(n, L, GRANDES[1], rng)
    p = 0.5 * bruit_periodique(n, L, PETITES[0], rng) + 0.5 * bruit_periodique(n, L, PETITES[1], rng)
    d = AMP_GRANDES * g + AMP_PETITES * p
    # sol presque lisse (normale vers le haut)
    d_sol = lisse((-normale[:, 1] - 0.4) / 0.4)
    facteur = 1 - (1 - FACTEUR_SOL) * d_sol
    # zones protégées
    facteur *= protection(pts, largeur, hauteur, depart, sorties)
    depl = d * facteur
    nouveaux = pts + normale * depl[:, None]
    nouveaux = chaikin(nouveaux)
    if len(nouveaux) > MAX_POINTS: raise SystemExit('trop de points (%d) : augmenter PAS' % len(nouveaux))
    zones = {'sol': normale[:, 1] < -0.7, 'plafond': normale[:, 1] > 0.7}
    zones['murs'] = ~(zones['sol'] | zones['plafond'])
    stats = {k: float(np.abs(depl[m]).max()) if m.any() else 0.0 for k, m in zones.items()}   # puis 'pas' ajouté
    stats['pas'] = pas
    stats['actifs'] = pts[facteur > 0.01]               # points où le relief est actif
    return nouveaux, stats

def cellules_libres(boucle, largeur, hauteur):
    nx, ny = int(round(largeur / CELL)), int(round(hauteur / CELL))
    k = SURECH * 1.0 / CELL
    im = Image.new('L', (nx * SURECH, ny * SURECH), 0)
    ImageDraw.Draw(im).polygon([(x * k, y * k) for x, y in boucle], fill=255)
    a = np.array(im, float).reshape(ny, SURECH, nx, SURECH).mean(axis=(1, 3))
    return a >= 127.5

def main(entree, sortie, graine='7'):
    graine = int(graine)
    d = lire(entree)
    W, H = d['width'], d['height']
    assert len(d['outline']) == 1, 'une seule boucle de contour attendue'
    nouveau, stats = appliquer_relief(np.array(d['outline'][0]), W, H, d['spawn'], d['exits'], graine)
    # Collisions : on part des collisions EXACTES de la salle lisse et on n'applique que la différence due au relief
    # (la rasterisation d'un contour fait perdre des cellules aux sorties et dans les passages étroits).
    nx, ny = int(round(W / CELL)), int(round(H / CELL))
    solide0 = np.zeros((ny, nx), bool)
    for r in d['solids']:
        solide0[int(round(r['y'] / CELL)):int(round((r['y'] + r['h']) / CELL)), int(round(r['x'] / CELL)):int(round((r['x'] + r['w']) / CELL))] = True
    libres0 = ~solide0
    zone = np.zeros((ny, nx), bool)                      # cellules proches d'un point où le relief est actif
    for x, y in stats['actifs']:
        i, j = int(x / CELL), int(y / CELL)
        zone[max(0, j - 3):j + 4, max(0, i - 3):i + 4] = True
    jj, ii = np.mgrid[0:ny, 0:nx]
    centres = np.column_stack([(ii.ravel() + 0.5) * CELL, (jj.ravel() + 0.5) * CELL])
    zone &= (protection(centres, W, H, d['spawn'], d['exits']) > 0.3).reshape(ny, nx)   # jamais dans les zones protégées
    # dans la zone : le nouveau contour est rasterisé directement (écart ≤ 5 px) ; ailleurs : collisions d'origine inchangées
    libres = np.where(zone, cellules_libres(nouveau, W, H), libres0)
    print('cellules modifiées par le relief : %d (en roche : %d, en salle : %d)'
          % ((libres != libres0).sum(), (libres0 & ~libres).sum(), (~libres0 & libres).sum()))
    solides = decompose(~libres)
    # sorties : on vérifie qu'elles n'ont pas bougé (bord de salle)
    for e in d['exits']:
        a, b = int(e['debut'] / CELL), int(e['fin'] / CELL)
        bande = {'haut': libres[0, a:b], 'gauche': libres[a:b, 0], 'droite': libres[a:b, -1], 'bas': libres[-1, a:b]}[e['cote']]
        assert bande.all(), 'sortie %s modifiée : relief trop fort près du bord' % e['cote']
    # départ : sol sous le singe (le plus haut des appuis sous ses pieds)
    c0, c1 = int(d['spawn']['x'] / CELL), int((d['spawn']['x'] + 35) / CELL)
    cj = int(d['spawn']['y'] / CELL)
    sols = []
    for c in range(c0, c1 + 1):
        j = cj
        while j < libres.shape[0] - 1 and libres[j + 1, c]: j += 1
        sols.append(j)
    depart = {'x': d['spawn']['x'], 'y': round((min(sols) + 1) * CELL - PLAYER_H - 1, 1)}
    out = dict(d)
    out['spawn'] = depart
    out['solids'] = solides
    out['outline'] = [[[round(float(x), 1), round(float(y), 1)] for x, y in nouveau]]
    with open(sortie, 'w', encoding='utf-8') as f:
        f.write('// FICHIER GÉNÉRÉ par outils/dessin_vers_salle.py puis outils/ajouter_relief.py : ne pas modifier à la main.\n')
        f.write('const SALLE1 = %s;\n' % json.dumps(out, separators=(',', ':')))
    print('graine %d | contour : %d -> %d points | rectangles : %d -> %d | départ : %s -> %s'
          % (graine, len(d['outline'][0]), len(nouveau), len(d['solids']), len(solides), d['spawn'], depart))
    stats.pop('actifs', None)
    print('pas de rééchantillonnage : %.1f px' % stats['pas'])
    print('déplacement maximal avant lissage : sol %.1f px, murs %.1f px, plafond %.1f px' % (stats['sol'], stats['murs'], stats['plafond']))

if __name__ == '__main__':
    if len(sys.argv) < 3: sys.exit(__doc__)
    main(*sys.argv[1:4])
