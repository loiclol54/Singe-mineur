#!/usr/bin/env python3
"""Prépare l'image du singe une seule fois (au lieu de la détourer à chaque chargement du jeu).

Usage : python3 outils/preparer_singe.py [ENTREE] [SORTIE] [ECLAIRCIR]
 - ENTREE    : image d'origine, fond blanc (par défaut assets/player/source/singe_original.png)
 - SORTIE    : PNG transparent préparé (par défaut assets/player/singe.png)
 - ECLAIRCIR : remplace la constante ci-dessous (0 = aucun éclaircissement)

L'outil reproduit EXACTEMENT les étapes de makeIllustration (src/player.js) :
  a. réduction à 1080 px maximum sur le plus grand côté (échantillonnage bilinéaire, comme drawImage du navigateur) ;
  b. détourage du fond depuis les bords : remplissage (4 voisins) des pixels dont min(R, G, B) >= 207 ;
  c. pour chaque pixel de fond : alpha = max(0, (249 - min(R, G, B)) / 150) et couleur = 249 + (canal - 249) / alpha ;
  d. boîte englobante des pixels d'alpha > 160, puis recadrage [gauche - 2, droite + 3) x [haut - 2, bas + 3).
Puis un éclaircissement fin (teinte et saturation conservées). Le jeu détecte l'image préparée (coins transparents)
et saute alors le détourage et le recadrage.
"""
import os, sys
import numpy as np
from PIL import Image

ECLAIRCIR = 0.20          # 0 = aucun éclaircissement. 0,20 : luminance +32 %, saturation conservée, volume et contours préservés.
                          # (0,35 donnait +56 % mais un singe grisâtre et aplati ; 0,15 : +24 %, 0,25 : +40 %)
MAX_COTE = 1080           # réduction : même valeur que dans makeIllustration

def reduire(rgb):
    """Comme drawImage(image, 0, 0, w', h') du navigateur : échantillonnage bilinéaire aux centres des pixels."""
    h, w = rgb.shape[:2]
    echelle = min(1.0, MAX_COTE / max(w, h))
    w2, h2 = max(1, round(w * echelle)), max(1, round(h * echelle))
    if (w2, h2) == (w, h): return rgb.astype(np.float32)
    xs = (np.arange(w2) + 0.5) * (w / w2) - 0.5
    ys = (np.arange(h2) + 0.5) * (h / h2) - 0.5
    x0 = np.clip(np.floor(xs).astype(int), 0, w - 1); x1 = np.clip(x0 + 1, 0, w - 1); fx = np.clip(xs - np.floor(xs), 0, 1)
    y0 = np.clip(np.floor(ys).astype(int), 0, h - 1); y1 = np.clip(y0 + 1, 0, h - 1); fy = np.clip(ys - np.floor(ys), 0, 1)
    a = rgb.astype(np.float32)
    haut = a[y0][:, x0] * (1 - fx)[None, :, None] + a[y0][:, x1] * fx[None, :, None]
    bas = a[y1][:, x0] * (1 - fx)[None, :, None] + a[y1][:, x1] * fx[None, :, None]
    return haut * (1 - fy)[:, None, None] + bas * fy[:, None, None]

def fond_depuis_les_bords(rgb):
    """Pixels de fond : min(R, G, B) >= 207 ET reliés au bord de l'image (4 voisins)."""
    clair = rgb.min(axis=2) >= 207
    h, w = clair.shape
    fond = np.zeros_like(clair)
    fond[0, :] = clair[0, :]; fond[-1, :] = clair[-1, :]; fond[:, 0] |= clair[:, 0]; fond[:, -1] |= clair[:, -1]
    while True:
        nouveau = fond.copy()
        nouveau[1:] |= fond[:-1]; nouveau[:-1] |= fond[1:]; nouveau[:, 1:] |= fond[:, :-1]; nouveau[:, :-1] |= fond[:, 1:]
        nouveau &= clair
        if (nouveau == fond).all(): return fond
        fond = nouveau

def arrondi_canvas(v):
    """Uint8ClampedArray : arrondi au plus proche (pair en cas d'égalité) puis écrêtage."""
    return np.clip(np.rint(v), 0, 255)

def detourer(rgb):
    """Étapes b et c : renvoie un tableau (h, w, 4) float, alpha et couleurs comme dans makeIllustration."""
    h, w = rgb.shape[:2]
    fond = fond_depuis_les_bords(rgb)
    lumin = rgb.min(axis=2)
    alpha = np.where(fond, np.maximum(0, (249 - lumin) / 150), 1.0)
    out = np.empty((h, w, 4), np.float32)
    couleur = rgb.copy()
    pos = fond & (alpha > 0)
    couleur[pos] = 249 + (rgb[pos] - 249) / alpha[pos][:, None]
    out[..., :3] = arrondi_canvas(couleur)
    out[..., 3] = arrondi_canvas(255 * alpha)
    return out

def eclaircir(img, e):
    """Éclaircissement fin : relève la clarté (HLS) des tons sombres en gardant teinte et saturation ; les noirs profonds
    (contours) et les tons clairs (yeux, reflets) bougent à peine."""
    if e <= 0: return img
    rgb = img[..., :3] / 255.0
    mx, mn = rgb.max(axis=2), rgb.min(axis=2)
    L = (mx + mn) / 2; d = mx - mn
    S = np.where(d == 0, 0, d / np.maximum(1e-9, 1 - np.abs(2 * L - 1)))
    r, g, b = rgb[..., 0], rgb[..., 1], rgb[..., 2]
    H = np.zeros_like(L)
    m = d > 0
    H = np.where(m & (mx == r), ((g - b) / np.where(m, d, 1)) % 6, H)
    H = np.where(m & (mx == g), (b - r) / np.where(m, d, 1) + 2, H)
    H = np.where(m & (mx == b), (r - g) / np.where(m, d, 1) + 4, H)
    # courbe : poids nul sous L = 0,04 (contours), maximal vers 0,2 à 0,4, décroissant vers les clairs
    t = np.clip((L - 0.04) / 0.18, 0, 1); protege = t * t * (3 - 2 * t)
    L2 = np.clip(L + e * 0.8 * protege * (1 - L) ** 2.2, 0, 1)
    C = (1 - np.abs(2 * L2 - 1)) * S
    X = C * (1 - np.abs(H % 2 - 1)); m0 = L2 - C / 2
    z = np.zeros_like(L)
    cas = [(C, X, z), (X, C, z), (z, C, X), (z, X, C), (X, z, C), (C, z, X)]
    sel = np.floor(H).astype(int) % 6
    R = np.choose(sel, [c[0] for c in cas]); G = np.choose(sel, [c[1] for c in cas]); B = np.choose(sel, [c[2] for c in cas])
    out = img.copy()
    out[..., 0] = np.clip((R + m0) * 255, 0, 255); out[..., 1] = np.clip((G + m0) * 255, 0, 255); out[..., 2] = np.clip((B + m0) * 255, 0, 255)
    return out

def stats(img):
    """Luminance (Rec. 709) et saturation (HSV) moyennes sur les pixels du singe (alpha > 160)."""
    vis = img[..., 3] > 160
    c = img[vis][:, :3] / 255.0
    lum = (0.2126 * c[:, 0] + 0.7152 * c[:, 1] + 0.0722 * c[:, 2]).mean() * 255
    mx, mn = c.max(axis=1), c.min(axis=1)
    sat = np.where(mx == 0, 0, (mx - mn) / np.maximum(mx, 1e-9)).mean()
    return lum, sat

def main(entree, sortie, ecl):
    original = Image.open(entree).convert('RGB')
    rgb = reduire(np.array(original))
    h, w = rgb.shape[:2]
    img = detourer(rgb)
    vis = img[..., 3] > 160
    ys, xs = np.nonzero(vis)
    gauche, droite, haut, bas = xs.min(), xs.max(), ys.min(), ys.max()
    x0, y0 = gauche - 2, haut - 2; lw, lh = droite - gauche + 5, bas - haut + 5
    rogne = np.zeros((lh, lw, 4), np.float32)                       # recadrage (le bord hors de l'image reste transparent)
    sx0, sy0 = max(0, x0), max(0, y0); sx1, sy1 = min(w, x0 + lw), min(h, y0 + lh)
    rogne[sy0 - y0:sy1 - y0, sx0 - x0:sx1 - x0] = img[sy0:sy1, sx0:sx1]
    avant = stats(rogne)
    final = eclaircir(rogne, ecl)
    apres = stats(final)
    os.makedirs(os.path.dirname(os.path.abspath(sortie)), exist_ok=True)
    Image.fromarray(np.rint(final).astype(np.uint8), 'RGBA').save(sortie, 'PNG', optimize=True)   # aucune métadonnée
    print('image d\'origine : %d x %d, %.0f Ko' % (original.size[0], original.size[1], os.path.getsize(entree) / 1024))
    print('après réduction : %d x %d (échelle %.5f)' % (w, h, w / original.size[0]))
    print('sprite recadré : %d x %d  (boîte du singe : x %d à %d, y %d à %d)' % (lw, lh, gauche, droite, haut, bas))
    print('PNG préparé : %s, %.0f Ko, éclaircissement %.2f' % (sortie, os.path.getsize(sortie) / 1024, ecl))
    print('luminance moyenne du singe : %.1f -> %.1f (%+.0f %%) ; saturation moyenne : %.3f -> %.3f (%.0f %% conservée)'
          % (avant[0], apres[0], 100 * (apres[0] / avant[0] - 1), avant[1], apres[1], 100 * apres[1] / avant[1]))

if __name__ == '__main__':
    arg = sys.argv[1:]
    main(arg[0] if len(arg) > 0 else 'assets/player/source/singe_original.png',
         arg[1] if len(arg) > 1 else 'assets/player/singe.png',
         float(arg[2]) if len(arg) > 2 else ECLAIRCIR)
