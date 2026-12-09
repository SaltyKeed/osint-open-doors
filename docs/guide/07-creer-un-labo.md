# Créer un labo

Un labo est un exercice court de la page LABOS. Chaque labo est un dossier dans
`src/app/labos/` et une ligne dans la liste `labos.ts`. Deux élèves peuvent
donc travailler sur deux labos sans se gêner. La raison de ce choix est dans
[DECISIONS.md, T19](../DECISIONS.md#t19-site-en-deux-parties-osint-et-labos).

## Règles

- Autonome : il fonctionne sans la fiche et ne reçoit aucune donnée du
  visiteur. La fiche peut seulement afficher un lien vers un labo.
- Zéro stockage et aucun log.
- Jamais de vrai mot de passe : le labo le dit avant la saisie. Vers Pwned
  Passwords, seuls les 5 premiers caractères de l'empreinte SHA-1 partent.
- Entre 3 et 5 minutes, utilisable au clavier. Une seule idée à retenir,
  affichée à la fin.
- La logique (calculs, règles) est dans un fichier séparé de l'écran, avec
  ses tests.

Les invariants de [ARCHITECTURE.md, section 2](../ARCHITECTURE.md#2-invariants-non-négociables)
valent aussi pour les labos. Les champs de saisie portent
`autoComplete="off"`, pour que le navigateur ne propose pas les valeurs du
visiteur précédent.

Quitter un labo par le menu ne l'efface pas : Next.js garde les 3 dernières
pages avec leur état. Le bouton « Effacer et terminer » du menu recharge tout
le site et vide la mémoire. Un labo n'a rien à faire pour cela.

## Étapes

1. Créer une branche depuis `main` à jour :

   ```powershell
   git switch main
   git pull
   git switch -c feat/labo-<nom>
   ```

2. Créer le dossier `src/app/labos/<nom>/` avec un `page.tsx`. Le nom contient
   seulement des minuscules sans accent, des chiffres et des tirets : c'est la
   fin de l'adresse. Par exemple `mot-de-passe` donne `/labos/mot-de-passe`.
   La page utilise les composants du site pour en garder le style (T23) :
   `PageShell` (titre et largeur), `Panel`, `Button` et `Input`, dans
   `src/components/`. Le labo des mots de passe sert d'exemple.
3. Écrire la logique dans son propre fichier du même dossier, avec son test
   (`*.test.ts`) écrit avant le code.
4. Ajouter une entrée à `LABOS` dans `src/app/labos/labos.ts` :

   ```ts
   { slug: "mot-de-passe", title: "Forge ton mot de passe", minutes: 4, pitch: "Combien de temps tiendrait-il ?" },
   ```

5. Lancer les vérifications :

   ```powershell
   npm test
   npm run typecheck
   npm run lint
   npm run build
   ```

6. Mettre à jour la documentation concernée, puis ouvrir une pull request vers
   `main`.

Le labo `mot-de-passe` sert d'exemple complet : écran dans `password-lab.tsx`,
logique dans `strength.ts` et `pwned.ts`, chacun avec son test.

Le test `labos.test.ts` échoue si une entrée n'a pas de page, si une page n'est
pas dans la liste, si deux labos ont la même adresse ou si une adresse contient
un caractère interdit.
