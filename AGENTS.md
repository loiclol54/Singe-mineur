# AGENTS.md — Singe mineur

Règles communes à Claude Code et Codex. Lis aussi `docs/jeu.md` (conception) et `docs/etat.md` (avancement).

## Contexte
- Metroidvania 2D en **HTML + JavaScript pur + Canvas** (aucun outil à installer).
- Le développeur est **débutant** et parle **français** : réponds en français, explique simplement, commente le code en français.
- Manette principale : **DualSense** (API Gamepad du navigateur). Clavier en secours.

## Règles de travail
1. **Un seul agent à la fois** (Claude Code *ou* Codex). Avant de commencer, lis `docs/etat.md` et `git log` ; ne travaille pas si l'autre agent a des changements non commités.
2. **Plan d'abord** : avant toute modification de fichier, présente un plan court (fichiers touchés, étapes) et **attends la confirmation** de l'utilisateur.
3. **Petits pas** : une fonctionnalité à la fois, toujours jouable à la fin. Pas de dépendance ni de bibliothèque sans accord.
4. **Tests** : vérifie que le jeu se lance (`python3 -m http.server`, ouvrir `index.html`) et teste ce qui a changé, au clavier et à la manette si possible. Indique honnêtement ce qui n'a pas pu être testé.
5. **Commit et push** : après validation, un commit clair en français (une idée = un commit), puis `git push` sur la branche de travail. Jamais de force-push, pas de PR sans demande.
6. **Mettre à jour `docs/etat.md`** (fait / testé / à faire) à chaque commit.
7. Ne pas committer de secrets ni de fichiers générés (voir `.gitignore`).

## Code
- Fichiers simples et lisibles, noms en anglais dans le code, commentaires en français.
- Réglages (gravité, vitesse, saut) regroupés dans un fichier de constantes pour pouvoir les ajuster facilement.
