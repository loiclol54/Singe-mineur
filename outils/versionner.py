#!/usr/bin/env python3
"""Ajoute à chaque script de index.html une empreinte de son contenu : src="src/main.js?v=1a2b3c4d".

Pourquoi : GitHub Pages et les navigateurs gardent les fichiers en mémoire quelques minutes (ou plus sur téléphone).
Avec une empreinte, l'adresse du script change dès que le fichier change, donc le navigateur recharge la bonne version ;
un fichier inchangé garde la même adresse et reste en cache.

Usage (dans le dossier du projet) : python3 outils/versionner.py
À lancer AVANT chaque commit qui modifie un fichier de src/ ou index.html. Sans danger si on le relance (rien ne change
quand les empreintes sont déjà bonnes). Ne touche pas aux images (assets/), qui changent rarement.
"""
import hashlib, os, re, sys

RACINE = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..')
INDEX = os.path.join(RACINE, 'index.html')
MOTIF = re.compile(r'src="(src/[^"?]+\.js)(?:\?v=[0-9a-f]+)?"')

def empreinte(chemin):
    with open(chemin, 'rb') as f:
        return hashlib.sha1(f.read()).hexdigest()[:8]

def main():
    with open(INDEX, encoding='utf-8') as f:
        html = f.read()
    modifies = []
    def remplacer(m):
        fichier = m.group(1)
        chemin = os.path.join(RACINE, fichier)
        if not os.path.exists(chemin):
            sys.exit('Fichier introuvable : ' + fichier)
        nouveau = 'src="%s?v=%s"' % (fichier, empreinte(chemin))
        if nouveau != m.group(0): modifies.append(fichier)
        return nouveau
    resultat = MOTIF.sub(remplacer, html)
    if resultat != html:
        with open(INDEX, 'w', encoding='utf-8') as f:
            f.write(resultat)
    print('%d script(s) mis à jour : %s' % (len(modifies), ', '.join(modifies) if modifies else 'aucun (déjà à jour)'))

if __name__ == '__main__':
    main()
