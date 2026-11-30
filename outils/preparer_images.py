#!/usr/bin/env python3
"""Prépare les images de décor générées (ChatGPT) pour le jeu.

Usage : python3 outils/preparer_images.py DOSSIER_SOURCES [DOSSIER_SORTIE]
 - DOSSIER_SOURCES contient : roche.png, lanterne.png, poutre.png, rails.png, wagonnet.png, caisses.png,
   bord_roche.png, fond_mur.png, bois_planches.png, couche_lointaine_sol.png, couche_lointaine_plafond.png,
   couche_moyenne_sol.png, couche_moyenne_plafond.png (les images absentes du dossier sont simplement ignorées)
 - DOSSIER_SORTIE (par défaut assets/decor)
Images de la forêt (salle 2), à fond MAGENTA #FF00FF : etai_envahi, champignons, fougeres, lanterne_mousse (objets),
   bord_foret, racines_plafond, racines_sol, rails_envahis, arbres_lointains, arbres_proches, feuillage_haut, buissons (bandes répétables),
   arbre_isole (objet), fond_foret (texture) ; elles ont leur propre
   traitement (retrait du fond magenta par distance, suppression de la frange rose), les images à fond vert ne changent pas.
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
# Bandes des couches de profondeur (silhouettes ancrées au sol ou au plafond, répétables à l'horizontale)
BANDES = {'couche_lointaine_sol': 'sol', 'couche_lointaine_plafond': 'plafond',
          'couche_moyenne_sol': 'sol', 'couche_moyenne_plafond': 'plafond'}
BANDE_COUCHE_LARGEUR = 1024              # largeur finale avant le fondu de recouvrement
BANDE_COUCHE_RECOUVREMENT = 0.12         # part de la largeur mélangée pour rendre la bande répétable
EXTRUSION = 400                          # px ajoutés sous le sol / au-dessus du plafond (même valeur que EXTRUSION_COUCHE dans src/decor.js)
EXTRUSION_PLEINE = 0.35                  # part du prolongement qui reste opaque ; le reste s'estompe en transparence (pas de bloc plein visible)
PETIT_FRAGMENT = 300                     # les fragments isolés plus petits (pixels) sont supprimés (poussière)
# Bande de bord de roche (suit le contour de la grotte) : largeur finale, fondu du bas, fondu de recouvrement
BANDE_LARGEUR = 1024
BANDE_FONDU_BAS = 1 / 3                  # le tiers inférieur de la bande s'estompe en transparence
BANDE_RECOUVREMENT = 0.12                # part de la largeur mélangée pour rendre la bande répétable

# --- Images de la forêt (fond MAGENTA) : traitement séparé de celui des images à fond vert ---
OBJETS_MAGENTA = ['etai_envahi', 'champignons', 'fougeres', 'lanterne_mousse', 'arbre_isole']   # plus grande dimension <= 700 px
BANDES_MAGENTA = ['bord_foret', 'racines_plafond', 'racines_sol', 'rails_envahis',
                  'arbres_lointains', 'arbres_proches', 'feuillage_haut', 'buissons']   # bandes répétables à l'horizontale
TEXTURES_MAGENTA = {'fond_foret': 512}                                            # texture opaque répétable (sans fond) ; 512 px : le bruit de l'image alourdit trop le PNG au-delà
FRANGE_ROSE = 10                          # le plus faible du rouge et du bleu ne dépasse pas le vert de plus de ce nombre (plus de frange rose)

def retirer_magenta(im):
    """Fond magenta -> transparent, par DISTANCE à la couleur du fond (le vert des feuilles n'est pas touché).
    Le magenta mélangé aux pixels de bord est retiré (alpha réduit selon le « rose » du pixel, couleur démélangée)
    puis le rose restant est retiré (excès commun au rouge et au bleu au-dessus du vert, FRANGE_ROSE)."""
    a = np.array(im.convert('RGB')).astype(np.float32)
    pur = (a[..., 0] > 235) & (a[..., 2] > 235) & (a[..., 1] < 40)
    fond = np.median(a[pur], axis=0) if pur.any() else np.array([255, 0, 255], np.float32)
    d = np.sqrt(((a - fond) ** 2).sum(-1))
    alpha = np.clip((d - 60) / 80, 0, 1)                                   # d <= 60 : transparent ; d >= 140 : opaque
    rose = np.minimum(a[..., 0], a[..., 2]) - a[..., 1]                    # à quel point le pixel est « rose »
    alpha = np.minimum(alpha, np.clip(1 - (rose - 40) / 90, 0, 1))         # un pixel très rose est surtout du fond
    rgb = (a - (1 - alpha[..., None]) * fond) / np.maximum(alpha[..., None], 0.08)   # retire le magenta mélangé au bord
    excès = np.maximum(np.minimum(rgb[..., 0], rgb[..., 2]) - rgb[..., 1] - FRANGE_ROSE, 0)   # rose = rouge ET bleu au-dessus du vert
    rgb[..., 0] -= excès; rgb[..., 2] -= excès     # on retire seulement ce rose commun : les oranges et les bruns (bleu bas) ne bougent pas
    rgb[alpha == 0] = 0
    return Image.fromarray(np.dstack([rgb.clip(0, 255), alpha * 255]).round().astype(np.uint8), 'RGBA'), fond

def reduire_rgba(im, max_dim=None, largeur=None):
    """Réduction d'une image RGBA avec couleurs PRÉ-MULTIPLIÉES (pas de frange aux bords) ; ne touche pas aux couleurs."""
    w, h = im.size
    k = (largeur / w) if largeur else min(1.0, max_dim / max(w, h))
    if k >= 1 and not largeur: return im
    a = np.array(im).astype(np.float32); pre = np.dstack([a[..., :3] * a[..., 3:] / 255, a[..., 3:]])
    nw, nh = max(1, round(w * k)), max(1, round(h * k))
    canaux = [np.array(Image.fromarray(pre[..., c]).resize((nw, nh), Image.LANCZOS)) for c in range(4)]
    pre = np.dstack(canaux).clip(0, 255)
    al = pre[..., 3:]
    rgb = np.where(al > 0.5, pre[..., :3] / np.maximum(al / 255, 1e-6), 0)
    return Image.fromarray(np.dstack([rgb, al]).clip(0, 255).round().astype(np.uint8), 'RGBA')

def ecraser_rose(im):
    """Seconde passe après la réduction : le rose commun au rouge et au bleu est retiré (la réduction peut en recréer un peu
    sur les pixels de bord). Ne touche pas aux oranges, rouges et bruns."""
    a = np.array(im).astype(np.int32)
    excès = np.maximum(np.minimum(a[..., 0], a[..., 2]) - a[..., 1] - FRANGE_ROSE, 0)
    a[..., 0] -= excès; a[..., 2] -= excès
    return Image.fromarray(a.clip(0, 255).astype(np.uint8), 'RGBA')

def pixels_roses(im):
    """Nombre de pixels visibles (alpha > 20) qui restent roses (le rouge et le bleu dépassent le vert de plus de 25)."""
    a = np.array(im).astype(int)
    return int(((np.minimum(a[..., 0], a[..., 2]) - a[..., 1] > 25) & (a[..., 3] > 20)).sum())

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

def retirer_vert_prudent(im, strict=False):
    """Retrait du fond vert par DISTANCE à la couleur du fond (garde la mousse jaune-verte, que le retrait habituel,
    basé sur l'excès de vert, effacerait). Les pixels de bord sont « démélangés » du vert au lieu d'être écrêtés."""
    a = np.array(im.convert('RGB')).astype(np.float32)
    pur = (a[..., 1] > 235) & (a[..., 0] < 40) & (a[..., 2] < 40)
    fond = np.median(a[pur], axis=0) if pur.any() else np.array([2, 250, 3], np.float32)
    d = np.sqrt(((a - fond) ** 2).sum(-1))
    alpha = np.clip((d - 60) / 80, 0, 1)                           # d <= 60 : transparent ; d >= 140 : opaque
    if strict:   # brume peinte PAR-DESSUS le vert (teinte turquoise) : trop éloignée du vert pur pour la distance, mais très « verte »
        exces = a[..., 1] - np.maximum(a[..., 0], a[..., 2])        # la mousse jaune-olive a un excès proche de 0 : conservée
        alpha = np.minimum(alpha, np.clip(1 - (exces - 20) / 40, 0, 1))
    rgb = (a - (1 - alpha[..., None]) * fond) / np.maximum(alpha[..., None], 0.08)   # retire le vert mélangé au bord
    if strict: rgb[..., 1] = np.minimum(rgb[..., 1], np.maximum(rgb[..., 0], rgb[..., 2]) + 8)   # plus de dominante verte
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

def limiter_vert(im, marge=5):
    """Plus aucune dominante verte/turquoise : le vert ne dépasse pas le plus fort du rouge et du bleu (+ marge).
    La mousse jaune-olive (rouge ≈ vert) n'est pas touchée."""
    a = np.array(im)
    a[..., 1] = np.minimum(a[..., 1], np.maximum(a[..., 0], a[..., 2]).astype(np.int32) + marge).astype(np.uint8)
    return Image.fromarray(a, 'RGBA')

def composantes(im):
    """Formes connexes (pixels visibles, 4 voisins) EN TENANT COMPTE du raccord gauche/droite. Renvoie (étiquettes, tailles)."""
    vis = np.array(im)[..., 3] > 8
    h, w = vis.shape
    etiq = np.zeros((h, w), np.int32); tailles = []
    for y0 in range(h):
        for x0 in range(w):
            if not vis[y0, x0] or etiq[y0, x0]: continue
            n = len(tailles) + 1; pile = [(y0, x0)]; etiq[y0, x0] = n; t = 0
            while pile:
                y, x = pile.pop(); t += 1
                for yy, xx in ((y + 1, x), (y - 1, x), (y, (x + 1) % w), (y, (x - 1) % w)):
                    if 0 <= yy < h and vis[yy, xx] and not etiq[yy, xx]:
                        etiq[yy, xx] = n; pile.append((yy, xx))
            tailles.append(t)
    return etiq, tailles

def supprimer_petits_fragments(im, etiq, tailles):
    a = np.array(im)
    petits = [i + 1 for i, t in enumerate(tailles) if t < PETIT_FRAGMENT]
    if petits: a[np.isin(etiq, petits)] = 0
    return Image.fromarray(a, 'RGBA'), len(petits)

def prolonger(im, type_bande, ext):
    """Prolonge de `ext` px le bord d'ancrage (bas pour « sol », haut pour « plafond ») : la masse de roche continue
    sous le sol ou au-dessus du plafond, en s'estompant. La couleur vient des dernières lignes, très floutée à l'horizontale (pas de rayures)."""
    a = np.array(im)
    lignes = a[-30:] if type_bande == 'sol' else a[:30]
    moy = lignes[..., :3].astype(np.float32).mean(axis=0)               # (largeur, 3)
    r = 90; noyau = np.ones(2 * r + 1, np.float32) / (2 * r + 1)
    flou = np.stack([np.convolve(np.pad(moy[:, c], r, mode='wrap'), noyau, mode='valid') for c in range(3)], axis=1)
    bloc = np.repeat(np.dstack([flou[None], np.full((1, flou.shape[0], 1), 255, np.float32)]), ext, axis=0)
    # fondu de transparence : opaque près de la bande, de plus en plus transparent vers l'extrémité (loin du sol / du plafond)
    t = np.clip((np.arange(ext, dtype=np.float32) / ext - EXTRUSION_PLEINE) / (1 - EXTRUSION_PLEINE), 0, 1)
    fondu = 1 - t * t * (3 - 2 * t)
    if type_bande != 'sol': fondu = fondu[::-1]                          # pour le plafond, la rangée 0 est la plus éloignée
    bloc[..., 3] *= fondu[:, None]
    bloc = bloc.round().astype(np.uint8)
    return Image.fromarray(np.vstack([a, bloc]) if type_bande == 'sol' else np.vstack([bloc, a]), 'RGBA')

def enregistrer(im, chemin, palette=False):
    if palette:   # palette de 256 couleurs avec transparence (images de la forêt : ~5 fois plus léger, aspect peint conservé)
        im = im.quantize(256, method=Image.FASTOCTREE, dither=Image.Dither.NONE)
    im.save(chemin, 'PNG', optimize=True)               # aucune métadonnée n'est ajoutée
    return os.path.getsize(chemin)

def main(sources, sortie='assets/decor'):
    os.makedirs(sortie, exist_ok=True)
    total = 0
    def sortir(nom, im, palette=False):
        nonlocal total
        taille = enregistrer(im, os.path.join(sortie, nom + '.png'), palette)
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
    for nom, type_bande in BANDES.items():
        if not source(nom): continue
        im, fond = retirer_vert_prudent(Image.open(source(nom)), strict=True)
        im = rogner_vertical(im)
        im = im.resize((BANDE_COUCHE_LARGEUR, max(1, round(im.size[1] * BANDE_COUCHE_LARGEUR / im.size[0]))), Image.LANCZOS)
        im = limiter_vert(nettoyer_fond_residuel(im, fond))
        avant = ecart_bords_rgba(im)
        im = fondu_recouvrement(im, BANDE_COUCHE_RECOUVREMENT)
        apres = ecart_bords_rgba(im)
        etiq, tailles = composantes(im)
        im, nb_petits = supprimer_petits_fragments(im, etiq, tailles)
        gros = sorted([t for t in tailles if t >= PETIT_FRAGMENT], reverse=True)
        alpha = np.array(im)[..., 3]
        ligne = alpha[-1] if type_bande == 'sol' else alpha[0]
        ancrage = (ligne > 200).mean()
        print('%s (%s) : écart bords gauche/droite %.1f -> %.1f (voisins %.1f) | formes connexes : %d%s | ancrage opaque : %.1f %%%s'
              % (nom, type_bande, avant[0], apres[0], apres[2], len(gros),
                 ' (' + ', '.join(str(t) for t in gros[:4]) + ' px)' if len(gros) > 1 else '',
                 100 * ancrage, '' if ancrage >= 0.98 else '  <-- ATTENTION : moins de 98 %'))
        if nb_petits: print('   %d petit(s) fragment(s) isolé(s) supprimé(s)' % nb_petits)
        if len(gros) > 1: print('   <-- ATTENTION : plusieurs formes séparées (éléments qui flottent ?)')
        sortir(nom, prolonger(im, type_bande, EXTRUSION))
    # --- Images de la forêt (fond magenta) ---
    for nom in OBJETS_MAGENTA:
        if not source(nom): continue
        im, fond = retirer_magenta(Image.open(source(nom)))
        im = reduire_rgba(rogner(im), max_dim=700)
        im = ecraser_rose(nettoyer_fond_residuel(im, fond))
        print('%s : pixels roses restants %d' % (nom, pixels_roses(im)))
        sortir(nom, im, palette=True)
    for nom in BANDES_MAGENTA:
        if not source(nom): continue
        im, fond = retirer_magenta(Image.open(source(nom)))
        im = reduire_rgba(rogner_vertical(im), largeur=BANDE_LARGEUR)
        im = ecraser_rose(nettoyer_fond_residuel(im, fond))
        if nom == 'bord_foret': im = fondu_bas(im, BANDE_FONDU_BAS)     # comme bord_roche : le bas de la bande s'estompe
        avant = ecart_bords_rgba(im)
        ratio = avant[0] / max(avant[2], 1e-6)
        if ratio > 2: im = fondu_recouvrement(im, BANDE_RECOUVREMENT)
        apres = ecart_bords_rgba(im)
        print('%s : écart bords gauche/droite %.1f (voisins %.1f, rapport %.1f) -> %.1f (voisins %.1f) %s ; pixels roses restants %d'
              % (nom, avant[0], avant[2], ratio, apres[0], apres[2], '[fondu de recouvrement appliqué]' if ratio > 2 else '[raccord déjà bon]', pixels_roses(im)))
        sortir(nom, im, palette=True)
    for nom, taille in TEXTURES_MAGENTA.items():
        if not source(nom): continue
        im = Image.open(source(nom)).convert('RGB').resize((taille, taille), Image.LANCZOS)
        avant = ecart_bords(im)
        if RACCORDS_TEXTURES: im = raccords_roche(im)
        apres = ecart_bords(im)
        print('%s : écart bords gauche/droite %.1f -> %.1f ; haut/bas %.1f -> %.1f (pixels voisins : %.1f et %.1f)'
              % (nom, avant[0], apres[0], avant[1], apres[1], apres[2], apres[3]))
        sortir(nom, im)
    print('TOTAL %.2f Mo' % (total / 1024 / 1024))

if __name__ == '__main__':
    if len(sys.argv) < 2: sys.exit(__doc__)
    main(*sys.argv[1:3])
