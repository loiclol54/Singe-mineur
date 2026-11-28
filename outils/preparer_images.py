#!/usr/bin/env python3
"""Prépare les images de décor générées (ChatGPT) pour le jeu.

Usage : python3 outils/preparer_images.py DOSSIER_SOURCES [DOSSIER_SORTIE]
 - DOSSIER_SOURCES contient : fond_mine.png, roche.png, lanterne.png, poutre.png, rails.png,
   wagonnet.png, caisses.png (les images absentes du dossier sont simplement ignorées)
 - DOSSIER_SORTIE (par défaut assets/decor)
Ce qui est fait : retrait du fond vert #00FF00 (vraie transparence), rognage des marges vides,
réduction de taille, raccords de la roche adoucis, PNG optimisés sans métadonnées.
Les originaux ne sont pas conservés dans le dépôt.
"""
import os, sys
import numpy as np
from PIL import Image

OBJETS = ['lanterne', 'poutre', 'rails', 'wagonnet', 'caisses']   # plus grande dimension <= 700 px

def retirer_vert(im):
    """Fond vert -> transparent. Bords adoucis, le vert est retiré des pixels de bord."""
    a = np.array(im.convert('RGB')).astype(np.float32)
    r, g, b = a[..., 0], a[..., 1], a[..., 2]
    exces = g - np.maximum(r, b)                       # à quel point le pixel est « vert »
    alpha = np.clip(1 - (exces - 15) / 45, 0, 1)       # <=15 : opaque ; >=60 : transparent
    alpha[exces >= 60] = 0
    # on retire le vert des pixels de bord (le vert ne dépasse pas le plus fort de rouge/bleu)
    a[..., 1] = np.where(exces > 0, np.maximum(r, b), g)
    out = np.dstack([a, alpha * 255]).clip(0, 255).astype(np.uint8)
    return Image.fromarray(out, 'RGBA')

def rogner(im):
    alpha = np.array(im)[..., 3]
    ys, xs = np.nonzero(alpha > 8)
    return im.crop((xs.min(), ys.min(), xs.max() + 1, ys.max() + 1))

def reduire(im, max_dim=None, largeur=None):
    w, h = im.size
    k = (largeur / w) if largeur else min(1.0, max_dim / max(w, h))
    if k >= 1 and not largeur: return im
    im = im.resize((max(1, round(w * k)), max(1, round(h * k))), Image.LANCZOS)
    return retirer_vert_residuel(im) if im.mode == 'RGBA' else im

def retirer_vert_residuel(im):
    """La réduction peut recréer un peu de vert sur les pixels presque transparents : on le retire."""
    a = np.array(im).astype(np.int32)
    a[..., 1] = np.minimum(a[..., 1], np.maximum(a[..., 0], a[..., 2]))
    return Image.fromarray(a.astype(np.uint8), 'RGBA')

def raccords_roche(im):
    """Rend le motif répétable : on mélange l'image avec elle-même décalée de moitié."""
    a = np.array(im.convert('RGB')).astype(np.float32)
    h, w = a.shape[:2]
    u = 1 - np.abs(np.linspace(-1, 1, w)); v = 1 - np.abs(np.linspace(-1, 1, h))
    lisse = lambda t: t * t * (3 - 2 * t)
    poids = (lisse(u)[None, :] * lisse(v)[:, None])[..., None]
    decale = np.roll(a, (h // 2, w // 2), axis=(0, 1))
    return Image.fromarray((a * poids + decale * (1 - poids)).clip(0, 255).astype(np.uint8))

def ecart_bords(im):
    a = np.array(im.convert('RGB')).astype(int)
    return (np.abs(a[:, 0] - a[:, -1]).mean(), np.abs(a[0] - a[-1]).mean(),
            np.abs(a[:, 0] - a[:, 1]).mean(), np.abs(a[0] - a[1]).mean())

def enregistrer(im, chemin):
    im.save(chemin, 'PNG', optimize=True)               # aucune métadonnée n'est ajoutée
    return os.path.getsize(chemin)

def main(sources, sortie='assets/decor'):
    os.makedirs(sortie, exist_ok=True)
    total = 0
    def sortir(nom, im):
        nonlocal total
        taille = enregistrer(im, os.path.join(sortie, nom + '.png'))
        total += taille
        print('%-18s %5d x %-5d %6.0f Ko' % (nom + '.png', im.size[0], im.size[1], taille / 1024))

    def source(nom):
        chemin = os.path.join(sources, nom + '.png')
        if os.path.exists(chemin): return chemin
        print('%-18s absente du dossier source : ignorée' % (nom + '.png'))
        return None

    if source('fond_mine'):
        sortir('fond_mine', Image.open(source('fond_mine')).convert('RGB'))

    if source('roche'):
        roche = reduire(Image.open(source('roche')).convert('RGB'), 640)
        roche = roche.resize((640, 640), Image.LANCZOS)
        avant = ecart_bords(roche)
        roche = raccords_roche(roche)
        apres = ecart_bords(roche)
        print('roche : écart bords gauche/droite %.1f -> %.1f ; haut/bas %.1f -> %.1f (pixels voisins : %.1f et %.1f)'
              % (avant[0], apres[0], avant[1], apres[1], apres[2], apres[3]))
        sortir('roche', roche)

    for nom in OBJETS:
        if source(nom):
            sortir(nom, reduire(rogner(retirer_vert(Image.open(source(nom)))), max_dim=700))
    print('TOTAL %.2f Mo' % (total / 1024 / 1024))

if __name__ == '__main__':
    if len(sys.argv) < 2: sys.exit(__doc__)
    main(*sys.argv[1:3])
