#!/usr/bin/env python3
"""Convertit un dessin de salle (photo d'un trait noir) en données de jeu.

Usage : python3 outils/dessin_vers_salle.py PHOTO SORTIE.js X_SINGE Y_SINGE HAUT_SINGE NOM
 - PHOTO : photo du dessin (trait noir = contour de la grotte)
 - X_SINGE, Y_SINGE : position du singe dessiné, en pixels de la photo (pieds du singe)
 - HAUT_SINGE : hauteur du singe dessiné, en pixels de la photo (donne l'échelle)
Le trait est le CONTOUR : le rocher est de l'autre côté, la grotte du côté du singe.
Les petits traits/points collés au contour (arrêts de crayon) sont ignorés.
Là où le contour touche le bord de la photo, c'est une sortie vers une autre salle.
"""
import sys, json
from collections import deque
import numpy as np
from PIL import Image

CELL = 10.0           # taille d'une cellule en pixels du jeu
PLAYER_H = 54.0       # hauteur du singe dans le jeu

def main(photo, sortie, sx, sy, sh, nom):
    sx, sy, sh = float(sx), float(sy), float(sh)
    scale = PLAYER_H / sh                # pixels de jeu par pixel de photo
    S = CELL / scale                     # pixels de photo par cellule
    g = np.array(Image.open(photo).convert('L')).astype(int)
    H, W = g.shape
    # --- trait noir -> cellules
    line = g < 90
    nx, ny = int(W // S), int(H // S)
    xe = np.floor(np.arange(nx + 1) * S).astype(int)
    ye = np.floor(np.arange(ny + 1) * S).astype(int)
    cells = np.logical_or.reduceat(np.logical_or.reduceat(line, ye[:-1], axis=0), xe[:-1], axis=1)[:ny, :nx]
    # --- remplissage de la grotte depuis le singe
    seed = (int((sy - sh * 1.5) / S), int(sx / S))
    free = np.zeros_like(cells)
    dq = deque([seed]); free[seed] = True
    while dq:
        j, i = dq.popleft()
        for dj, di in ((1,0),(-1,0),(0,1),(0,-1)):
            a, b = j + dj, i + di
            if 0 <= a < ny and 0 <= b < nx and not free[a, b] and not cells[a, b]:
                free[a, b] = True; dq.append((a, b))
    print('cellules libres', free.sum(), 'sur', free.size)
    free = grow(free)                    # le trait est la surface du mur : on le regagne à moitié
    solid = ~free
    # --- on supprime les petits traits collés au contour (ouverture morphologique)
    solid = opening(solid, 2)
    free = ~solid
    # --- on rogne le rocher vide sous le point le plus bas de la grotte
    bas = int(np.nonzero(free.any(axis=1))[0].max()) + 10
    if bas < ny:
        ny = bas; free = free[:ny]; solid = solid[:ny]
    # --- rectangles de collision
    rects = decompose(solid)
    # --- contour lisse
    loops = trace(free)
    # --- sorties = zones libres au bord de la salle
    exits = []
    for side, arr in (('haut', free[0, :]), ('bas', free[-1, :]), ('gauche', free[:, 0]), ('droite', free[:, -1])):
        for a, b in runs(arr):
            exits.append({'cote': side, 'debut': a * CELL, 'fin': (b + 1) * CELL})
    # --- départ : sol sous le singe
    ci = int(sx / S); cj = int((sy - sh) / S)
    while cj < ny - 1 and free[cj + 1, ci]: cj += 1
    spawn = {'x': round(ci * CELL + CELL / 2 - 18, 1), 'y': round((cj + 1) * CELL - PLAYER_H - 1, 1)}
    data = {'width': nx * CELL, 'height': ny * CELL, 'spawn': spawn, 'solids': rects, 'outline': loops, 'exits': exits}
    with open(sortie, 'w', encoding='utf-8') as f:
        f.write('// FICHIER GÉNÉRÉ par outils/dessin_vers_salle.py : ne pas modifier à la main.\n')
        f.write('const %s = %s;\n' % (nom, json.dumps(data, separators=(',', ':'))))
    print('salle %dx%d px, %d rectangles, %d contours, sorties %s, départ %s' % (data['width'], data['height'], len(rects), len(loops), [(e['cote'], e['debut'], e['fin']) for e in exits], spawn))

def grow(m):
    r = m.copy(); r[1:] |= m[:-1]; r[:-1] |= m[1:]; r[:, 1:] |= m[:, :-1]; r[:, :-1] |= m[:, 1:]; return r

def erode(m):
    p = np.pad(m, 1, constant_values=True)
    return m & p[:-2, 1:-1] & p[2:, 1:-1] & p[1:-1, :-2] & p[1:-1, 2:]

def opening(m, n):
    for _ in range(n): m = erode(m)
    for _ in range(n): m = ~erode(~m)   # dilatation
    return m

def runs(arr):
    out, start = [], None
    for k, v in enumerate(list(arr) + [False]):
        if v and start is None: start = k
        if not v and start is not None: out.append((start, k - 1)); start = None
    return out

def decompose(solid):
    ny, nx = solid.shape
    open_r = {}   # (a, b) -> j de départ
    rects = []
    for j in range(ny + 1):
        cur = {r: None for r in runs(solid[j])} if j < ny else {}
        for key in list(open_r):
            if key not in cur:
                rects.append([key[0] * CELL, open_r[key] * CELL, (key[1] - key[0] + 1) * CELL, (j - open_r[key]) * CELL]); del open_r[key]
        for key in cur:
            if key not in open_r: open_r[key] = j
    return [{'x': r[0], 'y': r[1], 'w': r[2], 'h': r[3]} for r in rects]

def trace(free):
    ny, nx = free.shape
    p = np.pad(free, 2, mode='edge'); p[0, :] = p[-1, :] = False; p[:, 0] = p[:, -1] = False
    edges = {}
    def add(a, b): edges.setdefault(a, []).append(b)
    PY, PX = p.shape
    for j in range(PY):
        for i in range(PX):
            if not p[j, i]: continue
            if j == 0 or not p[j-1, i]: add((i, j), (i+1, j))          # haut
            if i == PX-1 or not p[j, i+1]: add((i+1, j), (i+1, j+1))   # droite
            if j == PY-1 or not p[j+1, i]: add((i+1, j+1), (i, j+1))   # bas
            if i == 0 or not p[j, i-1]: add((i, j+1), (i, j))          # gauche
    loops = []
    while edges:
        start = next(iter(edges)); pts = [start]; cur = start; prev = None
        while True:
            nxt = edges[cur]
            if len(nxt) > 1 and prev is not None:  # carrefour : tourner à droite
                dx, dy = cur[0]-prev[0], cur[1]-prev[1]
                pref = (cur[0]-dy, cur[1]+dx)
                n = pref if pref in nxt else nxt[0]
            else: n = nxt[0]
            edges[cur].remove(n)
            if not edges[cur]: del edges[cur]
            prev, cur = cur, n
            if cur == start: break
            pts.append(cur)
            if cur not in edges: break
        pts = [((x - 2) * CELL, (y - 2) * CELL) for x, y in pts]
        pts = dp(pts + [pts[0]], CELL * 0.7)[:-1]
        if len(pts) >= 3:
            for _ in range(2): pts = chaikin(pts)
            loops.append([[round(x, 1), round(y, 1)] for x, y in pts])
    return loops

def dp(pts, tol):
    if len(pts) < 3: return pts
    (x1, y1), (x2, y2) = pts[0], pts[-1]
    d = np.hypot(x2 - x1, y2 - y1)
    best, bi = -1, 0
    for k in range(1, len(pts) - 1):
        x, y = pts[k]
        dist = abs((x2-x1)*(y1-y)-(x1-x)*(y2-y1))/d if d else np.hypot(x-x1, y-y1)
        if dist > best: best, bi = dist, k
    if best > tol: return dp(pts[:bi+1], tol)[:-1] + dp(pts[bi:], tol)
    return [pts[0], pts[-1]]

def chaikin(pts):
    out = []
    for k in range(len(pts)):
        a, b = pts[k], pts[(k + 1) % len(pts)]
        out.append((0.75*a[0]+0.25*b[0], 0.75*a[1]+0.25*b[1]))
        out.append((0.25*a[0]+0.75*b[0], 0.25*a[1]+0.75*b[1]))
    return out

if __name__ == '__main__':
    main(*sys.argv[1:7])
