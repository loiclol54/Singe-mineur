#!/usr/bin/env python3
"""Prépare les images de décor générées (ChatGPT) pour le jeu.

Usage : python3 outils/preparer_images.py DOSSIER_SOURCES [DOSSIER_SORTIE]
 - DOSSIER_SOURCES contient : roche.png, lanterne.png, poutre.png, rails.png, wagonnet.png, caisses.png,
   bord_roche.png, fond_mur.png, bois_planches.png (les images absentes du dossier sont simplement ignorées)
 - DOSSIER_SORTIE (par défaut assets/decor)
Ce qui est fait : retrait du fond vert #00FF00 (vraie transparence), rognage des marges vides,
réduction de taille, raccords des textures (roche, mur de fond, bois) adoucis, PNG optimisés sans métadonnées.
Les originaux ne sont pas conservés dans le dépôt.
"""
import os, sys
import numpy as np
from PIL import Image

OBJETS = ['lanterne', 'poutre', 'rails', 'wagonnet', 'caisses']   # plus grande dimension <= 700 px
# Textures répétables (images carrées opaques, sans fond vert) : taille finale en pixels
TEXTURES = {'fond_mur': 768, 'bois_planches': 512}
# Rendre une texture répétable par mélange avec l'image décalée de moitié. Option : à désactiver si le mélange crée
# des doubles fantômes (voir la comparaison affichée par l'outil).
RACCORDS_TEXTURES = True
# Bande de bord de roche (suit le contour de la grotte) : largeur finale, fondu du bas, fondu de recouvrement
BANDE_LARGEUR = 1024
BANDE_FONDU_BAS = 1 / 3                  # le tiers inférieur de la bande s'estompe en transparence
BANDE_RECOUVREMENT = 0.12                # part de la largeur mélangée pour rendre la bande répétable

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

def rogner_vertical(im):
    """Comme rogner(), mais seulement en hauteur : on garde toute la largeur (la bande doit rester répétable)."""
    alpha = np.array(im)[..., 3]
    ys = np.nonzero((alpha > 8).any(axis=1))[0]
    return im.crop((0, ys.min(), im.size[0], ys.max() + 1))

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

def ecart_bords_rgba(im):
    """Comme ecart_bords, mais sur couleurs pré-multipliées par la transparence (RGBA)."""
    a = np.array(im).astype(np.float32); a[..., :3] *= a[..., 3:] / 255
    return (np.abs(a[:, 0] - a[:, -1]).mean(), np.abs(a[0] - a[-1]).mean(),
            np.abs(a[:, 0] - a[:, 1]).mean(), np.abs(a[0] - a[1]).mean())

def retirer_vert_prudent(im):
    """Retrait du fond vert par DISTANCE à la couleur du fond (garde la mousse jaune-verte, que le retrait habituel,
    basé sur l'excès de vert, effacerait). Les pixels de bord sont « démélangés » du vert au lieu d'être écrêtés."""
    a = np.array(im.convert('RGB')).astype(np.float32)
    pur = (a[..., 1] > 235) & (a[..., 0] < 40) & (a[..., 2] < 40)
    fond = np.median(a[pur], axis=0) if pur.any() else np.array([2, 250, 3], np.float32)
    d = np.sqrt(((a - fond) ** 2).sum(-1))
    alpha = np.clip((d - 60) / 80, 0, 1)                           # d <= 60 : transparent ; d >= 140 : opaque
    rgb = (a - (1 - alpha[..., None]) * fond) / np.maximum(alpha[..., None], 0.08)   # retire le vert mélangé au bord
    rgb[alpha == 0] = 0
    return Image.fromarray(np.dstack([rgb.clip(0, 255), alpha * 255]).round().astype(np.uint8), 'RGBA'), fond

def nettoyer_fond_residuel(im, fond):
    """Après réduction : les pixels presque transparents qui ressemblent encore au vert du fond sont supprimés."""
    a = np.array(im)
    d = np.sqrt(((a[..., :3].astype(np.float32) - fond) ** 2).sum(-1))
    a[(a[..., 3] < 200) & (d < 90)] = 0
    return Image.fromarray(a, 'RGBA')

def fondu_bas(im, part):
    """Estompe en transparence (dégradé linéaire) la partie basse de l'image."""
    a = np.array(im).astype(np.float32); h = a.shape[0]
    y = np.arange(h, dtype=np.float32); debut = h * (1 - part)
    a[..., 3] *= np.clip(1 - (y - debut) / (h - debut), 0, 1)[:, None]
    return Image.fromarray(a.round().astype(np.uint8), 'RGBA')

def fondu_recouvrement(im, part):
    """Rend une bande répétable horizontalement SANS fantômes : la fin de la bande est fondue dans son début
    (couleurs pré-multipliées), puis on retire la partie recouverte. La bande finale est plus courte de `part`."""
    a = np.array(im).astype(np.float32)
    pre = np.dstack([a[..., :3] * a[..., 3:] / 255, a[..., 3:]])
    h, w = pre.shape[:2]; o = int(round(w * part))
    t = np.linspace(0, 1, o, dtype=np.float32)[None, :, None]
    nouveau = pre[:, :w - o].copy()
    nouveau[:, :o] = pre[:, w - o:] * (1 - t) + pre[:, :o] * t
    al = nouveau[..., 3:]
    rgb = np.where(al > 0.5, nouveau[..., :3] / np.maximum(al / 255, 1e-6), 0)
    return Image.fromarray(np.dstack([rgb, al]).clip(0, 255).round().astype(np.uint8), 'RGBA')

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
    for nom, taille in TEXTURES.items():
        if not source(nom): continue
        im = Image.open(source(nom)).convert('RGB').resize((taille, taille), Image.LANCZOS)
        avant = ecart_bords(im)
        if RACCORDS_TEXTURES: im = raccords_roche(im)
        apres = ecart_bords(im)
        print('%s : écart bords gauche/droite %.1f -> %.1f ; haut/bas %.1f -> %.1f (pixels voisins : %.1f et %.1f)'
              % (nom, avant[0], apres[0], avant[1], apres[1], apres[2], apres[3]))
        sortir(nom, im)

    if source('bord_roche'):
        im, fond = retirer_vert_prudent(Image.open(source('bord_roche')))
        im = rogner_vertical(im)
        im = im.resize((BANDE_LARGEUR, max(1, round(im.size[1] * BANDE_LARGEUR / im.size[0]))), Image.LANCZOS)
        im = nettoyer_fond_residuel(im, fond)
        im = fondu_bas(im, BANDE_FONDU_BAS)
        avant = ecart_bords_rgba(im)
        ratio = avant[0] / max(avant[2], 1e-6)
        if ratio > 2:
            im = fondu_recouvrement(im, BANDE_RECOUVREMENT)
        apres = ecart_bords_rgba(im)
        print('bord_roche : écart bords gauche/droite %.1f (voisins %.1f, rapport %.1f) -> %.1f (voisins %.1f) %s'
              % (avant[0], avant[2], ratio, apres[0], apres[2], '[fondu de recouvrement appliqué]' if ratio > 2 else '[raccord déjà bon]'))
        sortir('bord_roche', im)
    print('TOTAL %.2f Mo' % (total / 1024 / 1024))

if __name__ == '__main__':
    if len(sys.argv) < 2: sys.exit(__doc__)
    main(*sys.argv[1:3])
