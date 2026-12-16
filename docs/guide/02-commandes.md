# Commandes du projet

Cette page décrit les commandes utilisées dans le projet : ce qu'elles font,
quand les lancer et ce qu'elles affichent. Elles se lancent depuis le dossier
du projet. Les commandes `npm run …` exécutent les scripts définis dans la
section `scripts` de `package.json`.

## Installer les dépendances

### npm ci

Installe les dépendances exactement comme elles sont notées dans
`package-lock.json`. La commande supprime d'abord le dossier `node_modules`,
puis le recrée. Elle ne modifie jamais `package.json` ni
`package-lock.json`.

À utiliser après un `git clone` et après chaque `git pull` qui change les
dépendances. C'est aussi la commande utilisée par la CI, ce qui garantit que
tout le monde travaille avec les mêmes versions.

```powershell
npm ci
```

### npm install

Sans argument, installe les dépendances de `package.json` et met à jour
`package-lock.json` si besoin. Quand `package-lock.json` change, il faut le
commiter avec le reste du travail.

```powershell
npm install
```

### npm install avec un paquet

Ajoute un paquet au projet. npm l'inscrit dans `package.json` et note la
version exacte dans `package-lock.json`.

```powershell
npm install zod
npm install -D vitest
```

Sans option, le paquet va dans `dependencies` : il est utilisé par
l'application quand elle tourne (par exemple zod). Avec `-D`, il va dans
`devDependencies` : il sert seulement à développer, à tester ou à builder
(par exemple Vitest ou ESLint).

Toute nouvelle dépendance est ajoutée comme décision dans
[DECISIONS.md](../DECISIONS.md).

## Lancer l'application

### npm run dev

Lance le serveur de développement (`next dev`). L'application est disponible
sur `http://localhost:3000` et la page se met à jour à chaque enregistrement
d'un fichier. Pour arrêter le serveur, taper Ctrl+C dans le terminal.

```powershell
npm run dev
```

En développement, la console de test est disponible sur
`http://localhost:3000/dev`. Elle a deux modes. « Sources une par une » permet de choisir les sources, de lancer
une recherche et de voir, pour chaque source et chaque identifiant qu'elle
accepte : le statut et la durée de l'appel, les fiches mappées, les champs de
la réponse que le schéma ignore et la réponse brute de l'API. « Enquête complète » lance le moteur par
`/api/search` et affiche les rebonds, les constats et leur niveau de confiance,
sans réponse brute. Elle n'existe pas dans le build de production
([DECISIONS.md, D18](../DECISIONS.md#d18-console-de-test-des-providers)).
Chaque recherche réelle compte dans le quota de l'API (100 par jour pour
XposedOrNot).

### npm run build

Prépare la version de production de l'application (`next build`) dans le
dossier `.next`. La commande vérifie aussi les types TypeScript. Si tout va
bien, la sortie contient notamment :

```text
✓ Compiled successfully in 620ms
```

La durée change à chaque build. La commande se termine par la liste des
routes de l'application.

### npm run start

Lance l'application à partir du dernier build (`next start`), sur le port
3000 comme en développement. Il faut avoir lancé `npm run build` avant. Cette
commande sert à tester l'application dans les conditions de production.

```powershell
npm run build
npm run start
```

## Vérifier le code

### npm run lint

Lance ESLint sur le projet. ESLint signale les erreurs courantes et les
mauvaises pratiques de React et Next.js. Les règles viennent de
`eslint.config.mjs`. Quand il n'y a aucun problème, la commande n'affiche
rien d'autre que son nom.

```powershell
npm run lint
```

### npm run typecheck

Vérifie les types TypeScript sans produire de fichier. Le script lance deux
commandes à la suite :

```text
next typegen && tsc --noEmit
```

Next.js génère lui-même certains types dans le dossier `.next`, par exemple
`LayoutProps`, utilisé dans `src/app/layout.tsx`. `next typegen` crée ces
types sans faire de build complet. Lancé seul sur un projet qui vient d'être
cloné, `tsc` ne les trouverait pas et signalerait des erreurs. Sortie
attendue :

```text
Generating route types...
✓ Types generated successfully
```

### npm test et npm run test:watch

Lancent les tests avec Vitest. `npm test` lance tous les tests une fois et
s'arrête (`vitest run`). `npm run test:watch` reste ouvert et relance les
tests à chaque modification d'un fichier.

Sortie attendue quand tous les tests passent (le nombre de tests augmente
avec le projet) :

```text
 Test Files  1 passed (1)
      Tests  3 passed (3)
```

Un test qui échoue affiche `FAIL`, le nom du test et la ligne en cause.

## Tester l'accès aux sources

### npm run check:sources

Vérifie depuis le réseau où le PC est branché que chaque source de
`docs/SOURCES.md` est joignable. Le script `scripts/check-sources.ts` lit les
adresses dans le catalogue : une source ajoutée au catalogue est testée sans
modifier le script.

Chaque hôte reçoit une seule requête `GET` sur l'adresse de son API, coupée
avant la première valeur. Aucune clé API ni donnée personnelle n'est envoyée.
Une réponse HTTP, même 401 ou 404, prouve que le réseau laisse passer la
requête.

```text
Adresse IP publique : 203.0.113.7 (fournisseur)
Test de 42 hôtes de docs/SOURCES.md…

ok        api.github.com        HTTP 200          GitHub
À VOIR    hacker-news.fire…     HTTP 301 vers …   Hacker News
BLOQUÉ    api.snusbase.com      connexion refusée Snusbase

40 joignables, 1 bloqués, 1 redirigés.
```

| Résultat | Sens | Que faire |
| --- | --- | --- |
| `ok` | Le serveur a répondu | Rien |
| `À VOIR` | Redirection vers un autre domaine, peut-être une page de filtrage | Comparer avec un test fait depuis la maison : si la redirection y apparaît aussi, elle est normale |
| `BLOQUÉ` | Aucune réponse (DNS, connexion refusée, délai, certificat d'un proxy) | Demander l'ouverture au service informatique |

L'adresse IP publique sert pour les quotas : si tous les postes de l'école ont
la même, ils partagent le quota des sources limitées par adresse IP
(XposedOrNot, ip-api.com). Le script se termine avec le code 1 s'il y a
au moins un hôte bloqué.

## Sécurité des dépendances

### npm audit

Compare les versions installées avec la base de vulnérabilités connues de npm.
Quand aucun problème n'est trouvé, la sortie se termine par :

```text
found 0 vulnerabilities
```

### npm audit fix

Met à jour les paquets vulnérables quand une version corrigée est compatible
avec `package.json`. La commande modifie `package-lock.json`, qu'il faut
ensuite commiter. Si aucune version compatible n'existe, une solution est de
forcer la version d'un sous-paquet avec un override (section suivante).

## Le bloc overrides de package.json

Un override force la version d'un paquet installé par une autre dépendance.
Le projet en contient un :

```json
"overrides": {
  "@typescript-eslint/typescript-estree": {
    "minimatch": "^11.0.1"
  }
}
```

Il corrige l'alerte GHSA-g3hv-75wg-m249 : une vulnérabilité de gravité
moyenne dans minimatch, qui permet un déni de service. Elle est corrigée dans
minimatch 11.0.1. Le paquet `typescript-eslint` 8.72.2, utilisé par ESLint,
demande encore minimatch ^10. L'override impose minimatch 11 à cet endroit
seulement. Nous avons vérifié que `npm run lint` fonctionne toujours avec
cette version.

L'override sera retiré quand une version de `typescript-eslint` acceptera
minimatch 11.

## Avant de pousser

Avant un `git push`, lancer ces quatre commandes et corriger les erreurs :

```powershell
npm run lint
npm run typecheck
npm test
npm run build
```
