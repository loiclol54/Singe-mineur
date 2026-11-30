# AGENTS.md — Singe mineur

Règles communes à Claude Code et Codex. Lis aussi `docs/jeu.md` (conception) et `docs/etat.md` (avancement).

## Contexte
- Metroidvania 2D en **HTML + JavaScript pur + Canvas** (aucun outil à installer).
- Le développeur est **débutant** et parle **français** : réponds en français, explique simplement, commente le code en français.
- Manette principale : **DualSense** (API Gamepad du navigateur). Clavier en secours.

## Règles de travail
1. **Un seul agent à la fois** (Claude Code *ou* Codex). Avant de commencer, lis `docs/etat.md` et `git log` ; ne travaille pas si l'autre agent a des changements non commités.
2. **Prompt de lancement d'abord** : avant toute modification du jeu, envoyer à l'utilisateur un prompt précis et détaillé (objectif, fichiers autorisés, fichiers interdits, étapes, tests attendus) dans un **bloc de code facile à copier**. Ne rien modifier tant que l'utilisateur ne l'a pas renvoyé (ou n'a pas confirmé). Ce prompt tient lieu de plan.
3. **Périmètre strict** : ne modifier que la partie concernée, c'est-à-dire seulement les fichiers listés dans le prompt, et rien d'autre (pas de refactoring ni d'amélioration hors sujet). Si autre chose semble nécessaire, le signaler et attendre.
4. **Petits pas** : une fonctionnalité à la fois, toujours jouable à la fin. Pas de dépendance ni de bibliothèque sans accord.
5. **Tests** : vérifie que le jeu se lance (`python3 -m http.server`, ouvrir `index.html`) et teste ce qui a changé, au clavier et à la manette si possible. Indique honnêtement ce qui n'a pas pu être testé.
6. **Commit et push** : après validation, un commit clair en français (une idée = un commit), puis `git push` sur la branche de travail. Jamais de force-push, pas de PR sans demande. **Avant tout commit qui modifie `src/` ou `index.html`, lancer `python3 outils/versionner.py`** (met à jour les empreintes `?v=` des scripts dans `index.html`, pour que GitHub Pages et les navigateurs rechargent la bonne version ; sans danger si on le relance).
7. **Mettre à jour `docs/etat.md`** (fait / testé / à faire) à chaque commit.
8. Ne pas committer de secrets ni de fichiers générés (voir `.gitignore`).

## Code
- Fichiers simples et lisibles, noms en anglais dans le code, commentaires en français.
- Réglages (gravité, vitesse, saut) regroupés dans un fichier de constantes pour pouvoir les ajuster facilement.

## Passage de relais (Claude Code ↔ Codex)
Claude Code tourne dans le cloud, Codex sur la machine de Loïc : seul GitHub les relie. Il faut donc tout commiter et pousser.
- **Branche partagée** : les deux agents travaillent sur la même branche de travail (`claude/gifted-mayer-m2sa9a`), jamais sur une autre, et ne poussent jamais directement sur `main` (seul Loïc met `main` à jour, ou demande la fusion à un agent).
- **Fin de tour** : tout est commité ET poussé avant de passer la main ; mettre à jour le bloc de passation en tête de `docs/etat.md`.
- **Début de tour** : `git fetch` puis `git pull`, `git status` propre, lecture de `docs/etat.md` et de `git log`. Si l'arbre n'est pas propre ou si la branche n'est pas à jour : s'arrêter et prévenir Loïc.
- **Fichiers générés** (`src/salle1.js`, images) : toujours régénérés avec les outils (`outils/`), jamais modifiés à la main ; le noter dans l'état.
