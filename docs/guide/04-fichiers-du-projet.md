# Fichiers du projet

Cette page présente les fichiers et dossiers du dépôt, leur rôle et ceux qui
ne sont pas versionnés. L'organisation du code est décrite dans
[ARCHITECTURE.md, section 4](../ARCHITECTURE.md#4-structure-du-code-ports--adapters).

## Racine du dépôt

| Élément | Rôle | Versionné |
| --- | --- | --- |
| `.env.example` | Liste des variables d'environnement attendues, sans secret ; modèle pour `.env` | Oui |
| `.claude/` | Réglages de Claude Code pour le projet et sous-agents | Oui |
| `.dockerignore` | Fichiers jamais copiés dans une image Docker (`.env*`, `node_modules`, `.git`) | Oui |
| `.git/` | Historique Git du dépôt, géré par Git | Non |
| `.gitattributes` | Fins de ligne : tous les fichiers texte sont enregistrés en LF | Oui |
| `.github/workflows/` | Workflows de la CI (GitHub Actions) | Oui |
| `.gitignore` | Fichiers et dossiers que Git doit ignorer | Oui |
| `.next/` | Résultat de `npm run dev` et `npm run build`, recréé à chaque fois | Non |
| `AGENTS.md` | Règles écrites par Next.js pour les assistants de code | Oui |
| `CLAUDE.md` | Règles du projet pour Claude Code | Oui |
| `Dockerfile` | Image Docker du site | Oui |
| `compose.yaml` | Lance le site et Maigret avec Docker compose ; seul le port du site est publié | Oui |
| `README.md` | Présentation du projet et démarrage rapide | Oui |
| `docs/` | Documentation du projet | Oui |
| `eslint.config.mjs` | Configuration d'ESLint | Oui |
| `maigret/` | Service Maigret en Python : serveur, règles, liste figée des sites, image Docker (T15) | Oui |
| `next-env.d.ts` | Types de Next.js, généré automatiquement | Non |
| `next.config.ts` | Configuration de Next.js | Oui |
| `node_modules/` | Dépendances installées par `npm ci` | Non |
| `package.json` | Nom du projet, scripts et dépendances | Oui |
| `package-lock.json` | Versions exactes de toutes les dépendances | Oui |
| `src/` | Code de l'application | Oui |
| `tsconfig.json` | Configuration de TypeScript | Oui |
| `tsconfig.tsbuildinfo` | Cache de TypeScript, généré automatiquement | Non |
| `vitest.config.mts` | Configuration de Vitest (tests) | Oui |

Les dossiers non versionnés sont recréés par les outils : `node_modules/` par
`npm ci`, `.next/` par Next.js, `.git/` par `git clone`. Ils ne doivent pas
être modifiés à la main.

## Le dossier src aujourd'hui

Le dossier `src/` contient les pages du site, la route de recherche, le
domaine et les sources. Les fichiers de test
(`*.test.ts`) ne sont pas listés : chacun est à côté du fichier qu'il teste.

```text
src/
├── app/
│   ├── favicon.ico
│   ├── globals.css
│   ├── layout.tsx
│   ├── page.tsx
│   ├── not-found.tsx
│   ├── site-header.tsx
│   ├── erase-dialog.tsx
│   ├── idle-guard.tsx
│   ├── osint/
│   │   ├── page.tsx
│   │   ├── results-view.tsx
│   │   ├── masked-value.tsx
│   │   └── next-steps.tsx
│   ├── _search/
│   │   ├── search-provider.tsx
│   │   ├── run-search.ts
│   │   ├── rounds.ts
│   │   ├── form.ts
│   │   ├── cards.ts
│   │   ├── cards-to-confirm.tsx
│   │   ├── source-credits.tsx
│   │   ├── idle.ts
│   │   └── ndjson.ts
│   ├── labos/
│   │   ├── page.tsx
│   │   └── labos.ts
│   ├── api/search/route.ts
│   ├── dev/
│   │   ├── page.tsx
│   │   ├── dev-console.tsx
│   │   └── investigation-console.tsx
│   └── api/dev/search/route.ts
├── server/
│   ├── env.ts
│   ├── investigation.ts
│   ├── dev/
│   │   ├── inspect-sources.ts
│   │   └── field-paths.ts
│   ├── domain/
│   │   ├── types.ts
│   │   ├── search-query.ts
│   │   ├── identifier.ts
│   │   ├── pseudo.ts
│   │   ├── confidence.ts
│   │   ├── finding.ts
│   │   ├── evidence.ts
│   │   ├── name-match.ts
│   │   ├── follow-up.ts
│   │   └── source.ts
│   └── providers/
│       ├── registry.ts
│       ├── http.ts
│       ├── og-tags.ts
│       ├── public-ip.ts
│       ├── bio.ts
│       ├── xposedornot/
│       │   ├── index.ts
│       │   ├── client.ts
│       │   ├── schema.ts
│       │   └── mapper.ts
│       ├── leakcheck/
│       │   └── (mêmes fichiers)
│       ├── gravatar/
│       │   └── (mêmes fichiers)
│       ├── hudsonrock/
│       │   └── (mêmes fichiers)
│       ├── github/
│       │   └── (mêmes fichiers)
│       ├── dorks.ts              ← liste des dorks, filtre des deux informations, envoi et relances (T33)
│       ├── web-pages.ts          ← pages qui citent un email ou un téléphone (T34)
│       ├── tavily/               ← recherche web
│       │   ├── index.ts
│       │   ├── client.ts
│       │   └── schema.ts
│       ├── serper/               ← recherche Google : email, téléphone, dorks du nom et du pseudo (T33, T34)
│       │   └── (mêmes fichiers)
│       ├── searchch/
│       │   ├── index.ts
│       │   ├── client.ts
│       │   ├── parse.ts
│       │   └── mapper.ts
│       ├── maigret/
│       │   ├── index.ts
│       │   └── schema.ts
│       ├── profile-page/
│       │   └── index.ts
│       └── whatsmyname/
│           ├── index.ts
│           ├── check.ts
│           ├── schema.ts
│           └── wmn-data.json
├── components/
│   ├── ui/
│   ├── site/
│   └── intake/
├── lib/
│   ├── validation.ts
│   ├── globe-data.ts
│   ├── globe-renderer.ts
│   ├── globe-arcs.ts
│   ├── intake-search.ts
│   └── utils.ts
├── shared/
│   ├── services.ts
│   ├── phone.ts
│   ├── fiche-fields.ts
│   ├── account-address.ts
│   ├── masking.ts
│   ├── themes.ts
│   └── summary.ts
└── tests/
    ├── fixtures/xposedornot/
    ├── fixtures/gravatar/
    ├── fixtures/hudsonrock/
    ├── fixtures/leakcheck/
    ├── fixtures/github/
    ├── fixtures/tavily/
    ├── fixtures/searchch/
    └── server-only-stub.ts
```

- `layout.tsx` est la mise en page commune à toutes les pages : il contient
  les balises `<html>` et `<body>` et charge les polices et `globals.css`.
- `page.tsx` est la page d'accueil, affichée à l'adresse `/` : l'écran de
  saisie, l'enquête en direct sur le globe, l'étape « Est-ce bien toi ? »
  avec les cartes à cocher, les tours suivants et la fiche prête (T23, T24).
  `not-found.tsx` est la page affichée pour une adresse inconnue.
- `site-header.tsx` est le menu commun à toutes les pages, avec le bouton
  « Effacer et terminer » (`erase-dialog.tsx`, qui demande une confirmation)
  et le minuteur d'inactivité (`idle-guard.tsx`, logique dans
  `_search/idle.ts`).
- `osint/` affiche les résultats, en lecture seule (`results-view.tsx`) : le
  bilan, les six thèmes avec les valeurs masquées et leur bouton « voir »
  (`masked-value.tsx`, absent quand rien n'est masqué, comme le nom d'une
  fuite), les données exposées sous chaque fuite, le plan d'action avec les liens vers les labos
  (`next-steps.tsx`), puis « Ce qu'un attaquant ferait de plus » (T24).
- `_search/` contient la recherche du visiteur. Le `_` dit à Next.js que ce
  dossier n'est pas une adresse. `search-provider.tsx` garde l'état dans la mise
  en page, `form.ts` décrit le brouillon de la saisie, `run-search.ts` envoie la requête et lit
  le flux (avec `ndjson.ts`), `rounds.ts` prépare le deuxième tour et `cards.ts`
  regroupe les constats « à confirmer » en cartes, puis les cartes en quatre
  groupes (annuaire, pages web, comptes, fuites). `source-credits.tsx` affiche
  les mentions demandées par search.ch et LeakCheck.
- `labos/page.tsx` affiche une carte par entrée de `labos.ts`. Pour ajouter un
  labo : [Créer un labo](07-creer-un-labo.md).
- `globals.css` importe Tailwind CSS et définit les jetons du design :
  couleurs, rayons, ombres et polices (T23).
- `components/ui/` contient les composants shadcn/ui copiés dans le projet
  (bouton, case à cocher, champ), `components/site/` le logo, le menu OSINT /
  LABOS et le cadre des pages, `components/intake/` l'écran d'accueil (dont
  `ConfirmPanel.tsx`, l'étape « Est-ce bien toi ? »).
- `lib/` contient le code de l'écran d'accueil sans état : règles des champs
  (`validation.ts`), dessin du globe (`globe-renderer.ts`), arcs vers le siège
  des services (`globe-arcs.ts`) et passage de la saisie à la recherche
  (`intake-search.ts`).
- `favicon.ico` est l'icône affichée dans l'onglet du navigateur.

- Chaque test est placé à côté du fichier qu'il teste, avec le même nom et
  `.test.ts`.
- `app/api/search/route.ts` reçoit la recherche en `POST`, la valide avec
  zod, la transforme en identifiants, interroge les sources et renvoie leurs
  fiches en JSON.
- `app/dev/` et `app/api/dev/search/` forment la console de test des
  sources (`dev-console.tsx`) et de l'enquête complète
  (`investigation-console.tsx`, qui utilise `_search/`), et
  `server/dev/` prépare ses données. Elle n'existe qu'avec
  `npm run dev` (voir [Commandes du projet](02-commandes.md#npm-run-dev)).
- `server/domain/` contient la logique métier sans réseau : normalisation et
  validation de la saisie, masquage des valeurs, et le modèle de l'enquête
  (identifiants, pseudo rare, niveaux de confiance,
  constats, deuxième tour, port `Source` et détails d'une fuite). Le fonctionnement est expliqué dans
  [Fonctionnement de l'enquête](06-fonctionnement-de-l-enquete.md).
- `shared/` contient le code sans clé ni réseau que le navigateur et le
  serveur utilisent tous les deux : les champs de la fiche
  (codes, libellés, catégories), `summarize`, qui calcule le taux de
  remplissage et le plan d'action, `themeView` (`themes.ts`), qui range les
  résultats en six thèmes, les services qui reçoivent les données
  (`services.ts`) et la règle du numéro suisse (`phone.ts`). Il n'importe
  jamais `server-only`.
- `server/env.ts` lit les clés d'API dans `process.env` et les valide avec zod.
  C'est le seul fichier qui lit `process.env`. Toutes les clés sont
  optionnelles ; une erreur ne donne que le nom de la variable, jamais sa
  valeur.
- `server/providers/whatsmyname/wmn-data.json` est une copie figée de la liste
  de sites de WhatsMyName (projet archivé, licence CC BY-SA 4.0). `check.ts`
  vérifie un site et lit les balises `og:` de la page d'un compte trouvé ; `index.ts` les vérifie tous, 30 à la fois et liste leurs domaines (`WMN_HOSTS`).
- `server/providers/profile-page/index.ts` lit la page d'un compte confirmé. Il
  n'ouvre que les domaines de WhatsMyName et de Maigret qui se résolvent vers
  des adresses publiques, et ne suit que trois redirections, chacune
  revérifiée.
- `server/providers/maigret/index.ts` appelle le service Maigret du compose :
  `/search` pour un pseudo, `/profile` pour un compte coché. Il lit
  `maigret/sites.json` pour connaître les domaines de la liste
  (`isMaigretHost`). Sans `MAIGRET_URL`, la source est sautée.
- `server/providers/bio.ts` trouve les emails et les adresses cités dans une
  bio (`identifiersOfBio`).
- `server/providers/public-ip.ts` dit si une adresse IP est publique (`isPublicIp`).
- `server/providers/og-tags.ts` lit les balises `og:title`, `og:image` et
  `og:description` d'une page HTML, extrait le nom affiché d'un titre et lit
  au plus un nombre d'octets d'une réponse.
- `server/providers/http.ts` fait l'appel HTTP commun à toutes les sources :
  `null` sur une réponse 404, `SourceQuotaError` sur une 429, et des erreurs au
  message fixe, sans la saisie du visiteur.
- `server/providers/` contient une source de données par dossier. `registry.ts`
  liste les sources actives (`SOURCES`) ; une source qui a besoin d'une clé
  n'y est ajoutée que si la clé est configurée. Le chemin des données dans une
  source est décrit dans [Flux des données](05-flux-des-donnees.md).
- `server/investigation.ts` est le moteur d'enquête : il donne chaque
  identifiant aux sources qui acceptent son type, en parallèle, calcule la
  confiance, crée les constats, relance les nouveaux identifiants fiables et
  envoie chaque résultat dès qu'il est trouvé. Une source en panne n'arrête
  pas l'enquête.
- `tests/fixtures/` contient des réponses d'API inventées pour les tests.
- `tests/server-only-stub.ts` est un fichier vide. Dans les tests, il remplace
  le paquet `server-only`, qui lève une erreur hors du serveur Next.js.

Avec l'App Router, chaque dossier de `src/app/` correspond à une adresse :
`page.tsx` est la page affichée, `route.ts` une adresse qui renvoie des
données. Le principe est expliqué dans
[Comment marche une application web](03-application-web.md#le-routage--quel-code-répond-à-quelle-adresse).

## Le dossier src prévu

La structure cible (`server/`, `providers/`, `domain/`, `components/`,
`tests/fixtures/`) est décrite et expliquée dans
[ARCHITECTURE.md, section 4](../ARCHITECTURE.md#4-structure-du-code-ports--adapters).
Les dossiers sont créés au fil des tâches du
[plan](../superpowers/plans/2026-11-11-socle-et-premier-provider.md).

## package.json et package-lock.json

`package.json` décrit le projet : son nom, ses scripts (`dev`, `build`,
`lint`…) et ses dépendances. Une version peut y être écrite comme une plage.
Par exemple, `"@types/node": "^24"` accepte la dernière version 24.x
disponible.

`package-lock.json` est le lockfile : il note la version exacte installée de
chaque paquet, y compris les dépendances des dépendances. Il est commité, pour
que `npm ci` installe les mêmes versions chez les deux élèves et dans la CI.
Il est modifié par npm, jamais à la main.

Le bloc `overrides` de `package.json` est expliqué dans
[Commandes du projet](02-commandes.md#le-bloc-overrides-de-packagejson).

## tsconfig.json

Configuration du compilateur TypeScript. Les options importantes pour le
projet :

- `strict: true` active toutes les vérifications strictes, par exemple
  l'interdiction d'utiliser une valeur qui peut être `null` sans la tester
  ([DECISIONS.md, D2](../DECISIONS.md#d2-langage)).
- `noUncheckedIndexedAccess: true` considère qu'un accès par index peut
  échouer : `array[0]` a le type `T | undefined`, il faut donc vérifier la
  valeur avant de l'utiliser.
- `paths` définit l'alias `@/`, qui pointe vers `src/`. On écrit
  `import … from "@/server/env"` au lieu d'un chemin relatif comme
  `../../server/env`.

## next.config.ts

Configuration de Next.js.

- `cacheComponents` et `partialPrefetching` sont activés par défaut dans les
  projets créés avec `create-next-app` pour Next.js 16. Ils concernent la mise
  en cache et le préchargement des pages.
- Le bloc `turbopack` branche Tailwind CSS sur les fichiers CSS : chaque
  fichier `*.css` passe par le loader `@tailwindcss/turbopack`, qui génère
  les classes Tailwind utilisées dans le code.

## eslint.config.mjs

Configuration d'ESLint. Elle reprend les règles fournies par Next.js
(`core-web-vitals` pour React et Next.js, `typescript` pour TypeScript) et
liste les dossiers ignorés : `.next/`, `out/`, `build/` et `next-env.d.ts`.

## AGENTS.md et CLAUDE.md

`AGENTS.md` est écrit par Next.js 16 pour les assistants de code. Il leur
demande de lire la documentation de Next.js installée dans
`node_modules/next/dist/docs/`, car Next.js 16 change des API connues.
`npm run dev` recrée ce fichier s'il manque et rétablit son bloc de règles
s'il a été modifié. Il est donc commité, sinon il apparaîtrait comme un
changement à chaque lancement.

`CLAUDE.md` contient les règles du projet pour Claude Code. Il importe
`AGENTS.md` avec la ligne `@AGENTS.md`.

## .gitignore

Liste ce que Git ne doit pas versionner : `node_modules/`, `.next/`, les
fichiers générés par TypeScript et les fichiers personnels de Claude Code
(`CLAUDE.local.md`, `.claude/settings.local.json`).

Tous les fichiers `.env*` sont ignorés, car ils contiendront les clés API.
Seul `.env.example` est versionné : il liste les variables attendues, sans
valeur. Pour travailler avec des clés, le copier en `.env.local` et le
compléter. Clés aujourd'hui : `GITHUB_TOKEN` (optionnelle), `TAVILY_API_KEY`
(sans elle, la recherche web est sautée) et `SEARCH_CH_API_KEY` (sans elle,
l'annuaire est sauté).

## next-env.d.ts

Fichier de types généré par Next.js, par exemple à chaque `npm run dev` ou
`npm run build`. Il ne doit pas être modifié et n'est pas versionné.

## .github

Le dossier `workflows/` contient les workflows GitHub Actions. `ci.yml`
cherche des secrets avec gitleaks à chaque pull request. `app.yml` lance le
lint, le typage, les tests et le build. `docs.yml` vérifie les fichiers de
`docs/` quand ils changent.

`dependabot.yml` indique à Dependabot quelles dépendances surveiller (paquets
npm et actions GitHub) et quand proposer des mises à jour. Le détail est dans
[DEVSECOPS.md](../DEVSECOPS.md).

## docs

Documentation du projet. Les fichiers principaux sont listés dans le
[README](../../README.md). Le dossier `docs/superpowers/plans/` contient les
plans de travail, et `docs/guide/` ce guide.

## .claude

Réglages de Claude Code partagés par les deux élèves. `settings.json` déclare
les plugins utilisés et désactive l'attribution automatique dans les commits.
`agents/` contient les sous-agents décrits dans `CLAUDE.md`.
