# Architecture de OSINT Open Doors

OSINT Open Doors est le site des portes ouvertes du CPNE. Il a deux parties
(T19) : LABOS, des exercices courts et indépendants, et OSINT, un outil
d'enquête. Pour OSINT, un volontaire remplit un formulaire avec ses propres informations
(email, téléphone, pseudo, nom et prénom, T8). L'outil rebondit d'une
information à l'autre, reconstitue sa fiche de vie à partir de ce qui est
public et légal et donne un plan d'action (T1).

## 1. Contexte d'utilisation

- L'application tourne sur un PC de l'école, placé dans un coin privé. Il n'y a
  pas de projection et pas d'accès depuis un appareil personnel.
- Un seul visiteur utilise le poste à la fois. Il confirme avec une case à
  cocher que les données saisies sont les siennes.
- L'application est exécutée localement avec Docker. Le navigateur est lancé en
  mode kiosque et en navigation privée : Edge, lancé par `scripts/kiosk.ps1`
  (T21).

## 2. Invariants (non négociables)

| Invariant | Mise en œuvre |
| --- | --- |
| Jamais de mot de passe ni de hash affiché | Les mappers des sources appliquent une liste blanche de champs. Le type brut ne sort jamais de l'adaptateur. |
| Pas d'exposition de tiers (homonymes) | Une fiche trouvée par nom n'est détaillée que si elle contient aussi un autre identifiant saisi par le visiteur (téléphone ou email). Sinon, seul un agrégat est affiché (« N fiches portent ce nom »). Exceptions : un annuaire qui connaît au plus 3 personnes de ce nom les montre en cartes « à confirmer », pour que le visiteur reconnaisse la sienne (T13) ; une page trouvée par un dork n'est montrée (adresse et titre) que si elle contient le nom saisi et une deuxième information, au plus 5 cartes par enquête pour les dorks de mot-clé (T6, T11, T34). Une page qui liste les personnes d'un réseau portant ce nom (`facebook.com/public/…`) n'est jamais gardée (T37). |
| Valeurs masquées | Les fiches correspondantes sont aussi masquées : `+41 79 ••• •• 42`, « Adresse : présente ». |
| Zéro stockage | Pas de base de données, pas de fichier, pas de `localStorage` ni de cookie contenant des données personnelles. Les conteneurs du site et de Maigret sont en `read_only`. |
| Aucun log de données personnelles | Aucun `console.log` d'un input ou d'une réponse d'API. Les messages d'erreur n'incluent pas le corps des réponses. |
| Données personnelles jamais dans l'URL | La recherche se fait uniquement en `POST`. |
| Clés API côté serveur uniquement | Le code serveur se trouve dans `src/server/` et est protégé par `import "server-only"`. Le code partagé avec le navigateur est dans `src/shared/` et n'utilise aucune clé. |
| Le serveur n'ouvre pas n'importe quelle adresse | La source `profile-page` reçoit une adresse du navigateur : elle n'ouvre que les domaines de la liste WhatsMyName, sans port, identifiants ni adresse IP, seulement s'ils se résolvent vers des adresses publiques (`public-ip.ts`), et suit trois redirections au plus, chacune revérifiée (SSRF, T10). |
| Effacement côté poste | Bouton « Effacer et terminer » du menu : chargement complet de l'accueil, qui vide aussi les pages que Next.js garde cachées ; une page rendue par le cache du navigateur est rechargée (T19). Les champs de saisie portent `autoComplete="off"`. Après 3 minutes sans activité, un avertissement de 30 secondes, puis le même effacement (voir ci-dessous). |

### Inactivité -> suppression des données avec confirmation

Un visiteur peut partir sans cliquer sur « Effacer et terminer ». Le menu
contient donc un minuteur (`src/app/idle-guard.tsx`), le même sur tout le
site, labos compris.

| Situation | Ce qui se passe |
| --- | --- |
| 3 minutes sans clic, touche, molette ni mouvement | Une boîte de dialogue demande « Tu es encore là ? » et compte 30 secondes |
| Clic, touche, Échap ou « Je suis encore là » pendant l'avertissement | Le minuteur repart de zéro ; un simple mouvement de souris ne suffit pas |
| Pas de réponse en 30 secondes | `eraseAll()` : chargement complet de l'accueil |
| Réveil après une mise en veille plus longue que 3 min 30 | Effacement immédiat, même si le visiteur touche la souris en premier |
| Accueil ou `/osint` sans saisie, sans recherche et sans labo visité | Le minuteur ne fait rien : il n'y a rien à effacer |
| Labo visité, puis retour à l'accueil | Le minuteur continue : Next.js garde la page du labo cachée avec son état |

Le minuteur compare deux heures (`Date.now()`) au lieu de compter des
secondes : un navigateur ralentit ou arrête les minuteurs pendant une mise en
veille. La logique est dans `src/app/_search/idle.ts`, testée.

Le bouton « Effacer et terminer » demande une confirmation dans un élément
`<dialog>` (`src/app/erase-dialog.tsx`), et non avec `window.confirm` : un
navigateur peut bloquer les confirmations, et le bouton n'effacerait plus
rien. Le focus est sur « Annuler » ; Échap ferme sans effacer.

## 3. Vue d'ensemble

```text
 ┌──────────── Navigateur (PC école, mode kiosque) ─────────────┐
 │  Formulaire + consentement → écran de résultats             │
 │  • POST uniquement, autocomplete="off", pas de localStorage  │
 │  • effacement après 3 min 30 sans activité (avertissement)   │
 └───────────────────────────┬──────────────────────────────────┘
                             │ POST /api/search
 ┌───────────────────────────▼──────────────────────────────────┐
 │  Route API Next.js (sans état)                               │
 │  1. valide l'input (zod) + consentement                      │
 │  2. le moteur interroge les sources et rebondit (en direct)  │
 │  3. chaque source : appel HTTP → parse zod → mapper          │
 │     (liste blanche, la réponse brute n'est pas transmise)    │
 │  4. domaine : niveaux de confiance, masquage, score,         │
 │     plan d'action                                            │
 │  5. réponse : métadonnées uniquement                         │
 └───────────────────────────┬──────────────────────────────────┘
                             │
   XposedOrNot · LeakCheck · GitHub · WhatsMyName · Tavily · Serper · search.ch · Maigret · ...
```

### Docker compose

Le site et Maigret tournent chacun dans un conteneur, lancés ensemble par
`compose.yaml` (T15).

```mermaid
flowchart LR
    nav["Navigateur du poste"] -->|"127.0.0.1:3000, seul port publié"| site
    subgraph compose["Docker compose"]
        subgraph backend["réseau backend (internal: true, sans sortie)"]
            site["site : Next.js, node:24-alpine"]
            maigret["maigret : Python, Maigret 0.6.7"]
        end
    end
    site -->|"POST /search, POST /profile"| maigret
    site -->|"réseau egress"| apis(("API et sites des sources"))
    maigret -->|"réseau egress"| sites(("1876 sites vérifiés"))
```

Maigret n'est joignable que par le site, sur le réseau `backend`, à l'adresse
`http://maigret:8000`. Aucun port de Maigret n'est publié : une autre machine
du réseau de l'école ne peut pas l'appeler, et sur Windows (Docker Desktop) le
poste non plus. Sur un poste Linux, l'adresse interne du conteneur reste
joignable depuis le poste lui-même ; le service n'accepte de toute façon
qu'un pseudo ou une adresse de sa liste. Le réseau `backend`
est marqué `internal: true`, donc il ne sort pas sur Internet ; les deux
conteneurs y sortent par un deuxième réseau, `egress`, qui ne publie aucun
port.

### Flux de données

```mermaid
sequenceDiagram
    participant N as Navigateur
    participant R as /api/search (site)
    participant M as Moteur (site)
    participant S as Sources du site
    participant G as Maigret (conteneur)
    participant W as Sites et API
    N->>R: POST saisie + consentement
    R->>M: identifiants validés (zod)
    M->>S: un identifiant à la fois
    S->>W: requêtes HTTP (clés côté serveur)
    S->>G: pseudo (POST /search) ou compte coché (POST /profile)
    G->>W: vérification sur 1876 sites
    G-->>S: comptes trouvés (liste blanche)
    S-->>M: fiches (liste blanche, zod)
    M-->>R: événements, dans l'ordre des sources, au fil des réponses
    R-->>N: flux NDJSON, valeurs masquées à l'écran
```

Rien n'est écrit sur le disque : les deux conteneurs sont en lecture seule,
la saisie et les réponses vivent en mémoire le temps de la requête, et Maigret
n'a aucun log (`logging: driver: none`).

## 4. Structure du code (Ports & Adapters)

Chaque API externe est une source : un adaptateur qui implémente une
interface commune, le port `Source`. Le reste de l'application ne connaît que
cette interface. Pour changer ou ajouter une API, il suffit d'ajouter un
dossier dans `providers/` et une ligne dans `registry.ts`.

```text
src/
├── app/                          ← Next.js : UI + routes, aussi léger que possible
│   ├── page.tsx                  ← accueil OSINT : saisie, enquête en direct, cartes à confirmer, deuxième tour (T23, T24)
│   ├── not-found.tsx             ← page introuvable (aussi /dev en production)
│   ├── globals.css               ← jetons du design (couleurs, rayons, ombres) pour Tailwind (T23)
│   ├── site-header.tsx           ← menu commun et bouton « Effacer et terminer » (T19)
│   ├── erase-dialog.tsx          ← confirmation d'effacement dans un <dialog> (T20)
│   ├── idle-guard.tsx            ← minuteur d'inactivité et avertissement (T20)
│   ├── osint/                    ← « Tes résultats », en lecture seule : thèmes et plan d'action (T24)
│   ├── _search/                  ← recherche du visiteur, sans adresse : état dans la mise en page, deux tours, lecture du flux (T20)
│   ├── labos/                    ← page des labos, liste labos.ts, un dossier par labo (T19)
│   ├── api/search/route.ts       ← valide l'input, appelle le service, répond
│   ├── dev/                      ← console de test : sources une par une, enquête complète (npm run dev uniquement, D18)
│   └── api/dev/search/route.ts   ← réponses brutes pour la console (404 en production)
│
├── server/                       ← code serveur uniquement (import "server-only")
│   ├── providers/
│   │   ├── registry.ts           ← liste des sources actives (SOURCES)
│   │   ├── http.ts               ← appel HTTP commun : 404, 429 (quota), erreurs au message fixe
│   │   ├── og-tags.ts            ← lit og:title, og:image, og:description d'une page HTML, nom affiché, lecture limitée (T10)
│   │   ├── public-ip.ts          ← une adresse IP est-elle publique ? (SSRF, T10)
│   │   ├── bio.ts                ← emails et adresses cités dans une bio (T10)
│   │   ├── dorks.ts              ← liste des dorks, filtre des deux informations, envoi et relances, commun à Tavily et Serper (T33)
│   │   ├── web-pages.ts          ← pages qui citent un email ou un téléphone, formats d'un numéro, commun à Tavily et Serper (T34)
│   │   ├── xposedornot/
│   │   │   ├── index.ts          ← la source : client, schéma et mapper assemblés
│   │   │   ├── client.ts         ← appel HTTP (fetch, timeout, clé)
│   │   │   ├── schema.ts         ← zod : forme de la réponse brute
│   │   │   └── mapper.ts         ← brut → fiches du domaine (liste blanche)
│   │   ├── leakcheck/            ← même structure ; client.ts : empreinte de l'email, 1 appel par seconde (T29)
│   │   ├── gravatar/             ← même structure
│   │   ├── hudsonrock/           ← même structure
│   │   ├── github/               ← même structure, jeton optionnel
│   │   ├── tavily/               ← client et schéma, recherche web, clé obligatoire : email, téléphone, dorks avec une valeur confirmée
│   │   ├── serper/               ← client et schéma, recherche Google, clé facultative : email, téléphone, dorks du nom et du pseudo (T33, T34)
│   │   ├── searchch/             ← annuaire : XML Atom lu par expressions régulières (parse.ts), clé obligatoire (T13)
│   │   ├── whatsmyname/          ← pseudo sur 569 sites : copie figée de la liste, vérification par site
│   │   ├── maigret/              ← client du service Maigret du compose : pseudo (/search), compte coché (/profile), domaines de sa liste (T15)
│   │   └── profile-page/         ← page d'un compte confirmé : balises og, domaines de WhatsMyName seulement (T10, T15)
│   │
│   ├── domain/                   ← logique métier pure, sans HTTP, 100 % testable
│   │   ├── types.ts              ← SearchQuery, PersonName, DataCategory
│   │   ├── search-query.ts       ← normalisation, schéma zod de la saisie, identifiants saisis
│   │   ├── identifier.ts         ← types d'identifiants et normalisation
│   │   ├── pseudo.ts             ← règle du pseudo rare
│   │   ├── confidence.ts         ← niveaux de confiance et règle de rebond
│   │   ├── finding.ts            ← constats et fusion des doublons
│   │   ├── evidence.ts           ← indices, rattachement, pseudo courant
│   │   ├── name-match.ts         ← compare un nom affiché au nom confirmé (T10)
│   │   ├── follow-up.ts          ← schéma du deuxième tour (comptes et villes confirmés, déjà cherché)
│   │   └── source.ts             ← port des sources de l'enquête (Source)
│   │
│   ├── investigation.ts          ← moteur d'enquête : file, rebonds, événements (T4)
│   ├── dev/                      ← inspection des sources pour la console (D18)
│   └── env.ts                    ← clés d'API lues et validées par zod (seul accès à process.env)
│
├── shared/                       ← code sans clé ni réseau, partagé par le navigateur et le serveur (sans `server-only`, T12)
│   ├── services.ts               ← services qui reçoivent les données, un par source : champs reçus, siège (T20, T23)
│   ├── phone.ts                  ← normalizeSwissPhone : une règle pour le moteur et l'écran d'accueil
│   ├── fiche-fields.ts           ← codes des champs de la fiche (A1 à J1), libellés, catégories A à J
│   ├── account-address.ts        ← comparedAccountAddress : un même compte écrit de deux façons, comparé pareil par le moteur et l'écran (T15)
│   ├── masking.ts                ← maskValue : masquage des valeurs, fait dans le navigateur (T20)
│   ├── themes.ts                 ← themeView : les six thèmes des résultats ; foundThrough : « Trouvé grâce à » (T24)
│   └── summary.ts                ← summarize : taux de remplissage, plan d'action, gestes de « Maintenant » (T12, T20)
│
├── components/                   ← UI (T23)
│   ├── ui/                       ← composants shadcn/ui copiés : bouton, case à cocher, champ
│   ├── site/                     ← logo, menu OSINT / LABOS, cadre des pages, panneau
│   └── intake/                   ← écran d'accueil : globe, formulaire, étapes, fiche de vie
│
├── lib/                          ← code du navigateur sans état (T23)
│   ├── validation.ts             ← règles des champs de l'accueil (handoff, prénom et nom ensemble)
│   ├── globe-data.ts             ← contours des continents, point de Neuchâtel (handoff)
│   ├── globe-renderer.ts         ← dessin du globe dans un canvas 2D (handoff)
│   ├── globe-arcs.ts             ← arcs vers le siège des services et liste des sources, suivant leurs réponses (T23)
│   ├── intake-search.ts          ← saisie de l'accueil vers /api/search, comptes de la fiche, valeurs masquées
│   └── utils.ts                  ← cn : fusion des classes Tailwind
└── tests/
    ├── fixtures/                 ← réponses d'API fictives (jamais de vraies données)
    └── server-only-stub.ts       ← remplace `server-only` dans les tests
```

Le dossier `scripts/`, hors de `src/`, contient les outils lancés à la main
avec Node, en dehors de l'application : `check-sources.ts` teste depuis le
réseau du poste que chaque source de `SOURCES.md` est joignable
(`npm run check:sources`, voir le [guide des commandes](guide/02-commandes.md#npm-run-checksources)).
Son `package.json` (`"type": "module"`) permet à Node de lancer le fichier
TypeScript directement.

Chaque test est placé à côté du fichier qu'il teste et porte le même nom avec
`.test.ts` (`finding.ts` et `finding.test.ts`). Vitest est configuré dans
`vitest.config.mts`.

Le port est défini dans le domaine, car le moteur d'enquête en a besoin et le
domaine ne dépend pas des sources.

```ts
// src/server/domain/source.ts
export interface SourceInspection {
  raw: unknown;          // réponse de l'API telle quelle
  parsed: unknown;       // la même après le schéma zod
  records: SourceRecord[];
}

export interface Source {
  id: string;
  accepts: readonly IdentifierType[];
  investigate(input: Identifier, signal: AbortSignal): Promise<SourceRecord[]>;
  inspect(input: Identifier, signal: AbortSignal): Promise<SourceInspection>;
}
```

`inspect` sert uniquement à la console de test (D18). `investigate` appelle
`inspect` et ne garde que `records` : la réponse brute ne quitte la source que
vers la console, jamais vers `/api/search`. La console a deux modes : « Sources
une par une » appelle `/api/dev/search` et montre la réponse brute ; « Enquête
complète » appelle `/api/search`, lit le flux NDJSON et n'affiche que les
événements du moteur (rebonds, niveaux de confiance), jamais la réponse brute.
Sur la carte d'un compte « à confirmer », elle affiche le nom et la photo du
compte ; le navigateur charge la photo directement, sans envoyer l'adresse de
la page (`referrerPolicy="no-referrer"`, T10). Au-dessus du tableau des
constats, la console appelle `summarize` (`src/shared/summary.ts`) sur tous les
constats reçus, des deux tours, et affiche le taux de remplissage, le tableau
par catégorie, le plan d'action et « Ce qu'un attaquant pourrait faire de
plus ». Le calcul est refait à chaque événement et se fait dans le navigateur
(T12). L'état de la recherche (saisie, événements, cartes cochées, numéro du
tour) est en mémoire, dans un composant de la mise en page
(`_search/search-provider.tsx`) ; l'accueil, `/osint` et la console
l'utilisent (T20, T24). Seuls l'accueil et la console lancent une recherche ;
`/osint` lit seulement l'état.

`/api/search` transforme la saisie en identifiants (`queryIdentifiers`) et
lance le moteur d'enquête (`investigation.ts`, T4). Le moteur donne chaque
identifiant aux sources qui acceptent son type, calcule la confiance des
fiches, crée les constats et relance les nouveaux identifiants fiables. Il
émet des événements, que la route envoie au navigateur au fur et à mesure,
une ligne JSON par événement (NDJSON).

Le corps de `/api/search` peut aussi porter un deuxième tour (T9) :
`confirmedProfiles` (adresses des comptes que le visiteur a confirmés, 60 au
maximum) et `searched` (identifiants déjà cherchés au premier tour, 300 au
maximum, chacun avec `confirmed: true` si le premier tour l'a confirmé, T10)
et `confirmedCities` (villes des cartes d'annuaire cochées, 3 au maximum, T20).
Le serveur ne garde rien entre deux requêtes : le navigateur renvoie la saisie et ces trois listes, et `followUpSchema` les valide à côté de
`searchRequestSchema` (400 à message fixe, sans écho de la saisie). Le moteur
traite les comptes confirmés comme une saisie, ajoute les identifiants
`confirmed` aux identifiants confirmés et ne redonne jamais aux sources un
identifiant de `searched`. Les villes servent aux dorks et d'indices.

```mermaid
sequenceDiagram
    participant N as Navigateur
    participant R as /api/search
    participant M as Moteur (investigation.ts)
    participant S as Sources

    N->>R: POST (saisie, consentement)
    R->>M: identifiants saisis, niveau « confirmé »
    loop tant que la file n'est pas vide
        M->>S: investigate(identifiant), 8 s par appel
        S-->>M: fiches
        M-->>R: événements finding, lead, source-done, source-failed
        R-->>N: une ligne JSON par événement
    end
    M-->>R: done (homonymes comptés)
    R-->>N: dernière ligne, fin de la réponse
```

Une nouvelle recherche ou un chargement complet (effacement, rechargement,
onglet fermé) annule `request.signal` : le moteur s'arrête sans lancer de
nouvel appel. Ouvrir une autre page du site par le menu n'arrête rien (T20).

Règles du contrat, vérifiées par les tests de `xposedornot/` :

- `investigate` renvoie `[]` pour un type d'identifiant qu'elle n'accepte pas,
  et `[]` si la personne n'est pas trouvée.
- Elle transmet `signal` à `fetch`. Le moteur annule chaque appel après
  8 secondes ; une source qui ignore `signal` bloquerait l'enquête.
- Sur une réponse HTTP 429, ou 403 sans appel restant (GitHub), elle lève
  `SourceQuotaError` : le moteur ne
  l'appelle plus jusqu'à la fin de l'enquête.
- Une source payée à la requête déclare `maxCallsPerInvestigation` : le
  moteur ne l'appelle pas plus souvent dans une même enquête (T5).
- Une source qui vérifie beaucoup de sites déclare `callTimeoutMs`, qui
  remplace les 8 secondes du moteur (WhatsMyName : 25 secondes, T7 ; la
  source s'arrête elle-même à 20 secondes et rend un résultat partiel, T25), et
  `sitesChecked`, le nombre de sites de sa liste (T4).
- En cas d'échec, il lève une erreur au message fixe
  (`xposedornot: HTTP 500`, `xposedornot: invalid response`), sans la saisie
  du visiteur ni le corps de la réponse.

Ajouter une source : créer son dossier dans `providers/` (`schema.ts`,
`mapper.ts`, `client.ts`, `index.ts`, tests et fixtures inventées), puis
l'ajouter à `SOURCES` dans `registry.ts`. Une source qui a besoin d'une clé
d'API n'y est ajoutée que si la clé est configurée (T3).
Pour changer ce qu'une source garde ou affiche, voir le guide
[Flux des données d'une source](guide/05-flux-des-donnees.md).

### Modèle de l'enquête

Le modèle de l'outil d'enquête (T1, T2, T3) est dans `domain/`. XposedOrNot,
le moteur d'enquête et la console `/dev` l'utilisent.

```mermaid
classDiagram
    class Source {
        <<interface>>
        id: string
        accepts: IdentifierType[]
        investigate(input, signal) SourceRecord[]
        inspect(input, signal) SourceInspection
        dork(context, maxCalls, signal) DorkResult optionnel
    }
    class SourceRecord {
        about: subject ou relative
        fields: SourceField[]
        identifiers: Identifier[]
        dork: value, pseudo ou keyword optionnel
    }
    class SourceField {
        field: FieldCode
        value: string
        breach: BreachDetails optionnel
        infection: InfectionDetails optionnel
        page: PageDetails optionnel
    }
    class PageDetails {
        title: string
    }
    class InfectionDetails {
        date: string
        operatingSystem: string
        stolenCredentials: number
    }
    class BreachDetails {
        domain: string
        year: number
        dataTypes: DataCategory[]
        records: number
        verified: boolean
    }
    class Identifier {
        type: IdentifierType
        value: string
    }
    class Finding {
        field: FieldCode
        value: string
        sources: string[]
        confidence: Confidence
        path: Identifier[]
        breach: BreachDetails optionnel
        infection: InfectionDetails optionnel
        page: PageDetails optionnel
    }
    class Confidence {
        <<enumeration>>
        confirmed
        probable
        to_confirm
        possible
        namesake
    }
    Source ..> Identifier : reçoit
    Source ..> SourceRecord : renvoie
    SourceRecord --> SourceField
    SourceField --> BreachDetails : H1 seulement
    SourceField --> InfectionDetails : H5 seulement
    SourceField --> PageDetails : I1 seulement
    SourceRecord --> Identifier : nouveaux identifiants
    Finding --> Identifier : chemin
    Finding --> Confidence
```

Une source reçoit un identifiant et renvoie des fiches (`SourceRecord`). Un
champ qui décrit un événement porte ses détails dans un type fermé :
`BreachDetails` pour une fuite (H1, T3). Une source ne calcule pas la
confiance : le moteur le fait, parce que lui seul
connaît les identifiants déjà confirmés (T2). Il transforme les fiches en
constats (`Finding`), puis regroupe les doublons.

Une source de recherche web peut aussi avoir une méthode `dork`. Une fois la
file vide, le moteur l'appelle une fois avec le nom saisi, les valeurs (C1, E1,
D1, `ORGA`) confirmées sur le visiteur, le pseudo saisi et le reste du plafond
de recherches. La source envoie sa part de la liste fermée de dorks
(`providers/dorks.ts`) et renvoie des fiches qui portent le genre du dork. Avec
une clé Serper, Serper envoie les dorks du nom et du pseudo, et Tavily ceux
avec une valeur confirmée ; chacun a son propre plafond (T33). Serper cherche
aussi l'email et le téléphone, comme Tavily (T34). Pour ces fiches, le genre
décide du niveau et le moteur n'appelle pas le calcul de confiance (T6, T11).

| Fichier | Rôle |
| --- | --- |
| `identifier.ts` | Types d'identifiants, normalisation, clé `TYPE:valeur` des recherches déjà faites |
| `pseudo.ts` | Règle du pseudo rare (6 caractères et une lettre) |
| `confidence.ts` | `assessConfidence`, `isDetailed`, `shouldRebound` |
| `finding.ts` | `Finding`, `findingKey` et `mergeFindings` (fusion des doublons) |
| `follow-up.ts` | `followUpSchema` : comptes et villes confirmés, identifiants déjà cherchés, avec leurs limites (T9, T20) |
| `evidence.ts` | `isLinkedToConfirmed`, `countHints` (A1, A2, C1), `isCommonPseudo` (T4) |
| `source.ts` | Le port `Source`, les fiches renvoyées, `BreachDetails` et `SourceQuotaError` |

Les codes des champs de la fiche (`A1` à `J1`), leurs libellés et les 10
catégories sont dans `src/shared/fiche-fields.ts`. `src/shared/summary.ts`
calcule le taux de remplissage et le plan d'action à partir des constats : le
navigateur l'appelle (T11, T12). Le dossier `src/shared/`
contient le code sans clé ni appel réseau que le navigateur et le serveur
utilisent tous les deux. Il n'importe jamais `server-only`, `node:*`,
`src/server/env.ts` ni une valeur de `src/server/` (`import type` seulement).
Une règle ESLint (`eslint.config.mjs`) refuse tout autre import dans ce
dossier. Ainsi, tout `src/server/` garde `import "server-only"` sans exception
(T12).

Explication simple, avec des exemples :
[Fonctionnement de l'enquête](guide/06-fonctionnement-de-l-enquete.md).

### Bonnes pratiques appliquées

| Principe | Où | Pourquoi |
| --- | --- | --- |
| Parse, don't validate (zod aux frontières) | `schema.ts`, `route.ts` | Tout ce qui entre (visiteur, API) est vérifié une seule fois. À l'intérieur de l'application, les types sont fiables. |
| Le type brut ne sort jamais de l'adaptateur | `mapper.ts` | Le mot de passe est retiré à cet endroit et ne peut donc pas être affiché par erreur plus loin. Seule exception : la console `/dev`, absente du build de production (D18). |
| Domaine pur | `domain/` | Le domaine n'utilise pas `fetch` et peut être testé avec Vitest sans réseau. |
| Défaillance partielle | `investigation.ts` | Avec `Promise.allSettled` et un délai par appel, les autres sources répondent même si l'une d'elles est en panne. |
| `server-only` | tout `src/server/` | Le build échoue si du code serveur (et donc une clé) se retrouve dans le bundle client. |
| Tests sur fixtures fictives | `tests/fixtures/` | Aucune vraie donnée de fuite n'est versionnée. |

## 5. Stack technique

Les raisons de chaque choix et les alternatives comparées sont dans
[DECISIONS.md](DECISIONS.md). La colonne « Décision » renvoie à l'entrée
correspondante.

| Couche | Technologie | Décision |
| --- | --- | --- |
| Framework | Next.js (App Router) | [D1](DECISIONS.md#d1-framework-front-et-serveur) |
| Langage | TypeScript (mode strict) | [D2](DECISIONS.md#d2-langage) |
| UI | Tailwind CSS, shadcn/ui (Radix, lucide-react), polices Inter, Space Grotesk et JetBrains Mono | [D3](DECISIONS.md#d3-ui-et-style), [T23](DECISIONS.md#t23-design-de-lécran-daccueil-appliqué-à-tout-le-site) |
| Animations | Motion (ex-Framer Motion) ; globe en canvas 2D | [D4](DECISIONS.md#d4-animations), [T23](DECISIONS.md#t23-design-de-lécran-daccueil-appliqué-à-tout-le-site) |
| Validation | zod | [D5](DECISIONS.md#d5-validation-des-données) |
| Solidité des mots de passe (labo) | zxcvbn-ts, dictionnaires français et anglais | [T22](DECISIONS.md#t22-labo-des-mots-de-passe--moteur-de-solidité) |
| Tests | Vitest | [D6](DECISIONS.md#d6-tests) |
| Runtime | Node.js 24 LTS | [D16](DECISIONS.md#d16-version-de-nodejs) |
| Exécution | Docker compose, en local | [D7](DECISIONS.md#d7-exécution-et-déploiement) |
| Provider | XposedOrNot (email) ; sources gratuites seulement, services payants écartés | [D8](DECISIONS.md#d8-sources-de-données-providers), [T14](DECISIONS.md#t14-outils-de-lenseignant-et-ping-pong-des-données) |
| Sources | Un seul port `Source`, une seule liste ; une source sans clé est sautée | [T1](DECISIONS.md#t1-outil-denquête-à-partir-des-propositions-denzo), [T3](DECISIONS.md#t3-xposedornot-sur-le-port-source) |

## 6. Exécution

Le choix de Docker compose en local est expliqué dans
[DECISIONS.md, D7](DECISIONS.md#d7-exécution-et-déploiement), le service
Maigret dans [T15](DECISIONS.md#t15-maigret-dans-un-conteneur). Lancement :
`docker compose up --build`, puis `http://127.0.0.1:3000` (`README.md`).

```text
compose.yaml         ← deux services, deux réseaux, un seul port publié
Dockerfile           ← image du site
.dockerignore        ← exclut .env*, node_modules, .git, docs
maigret/
├── Dockerfile       ← image du service Maigret
├── requirements.txt ← Maigret, version figée
├── server.py        ← POST /search et POST /profile (aiohttp)
├── rules.py         ← règles pures : pseudo, adresses acceptées, liste blanche
├── build_sites.py   ← produit sites.json (lancé à la main)
├── calibration.json ← résultat des essais avec des pseudos inventés
└── sites.json       ← liste figée des 1876 sites, lue par Maigret et par le site
```

Pour reconstruire la liste après un changement de version de Maigret, le
dossier est monté dans le conteneur (le script n'est pas dans l'image) :

```text
docker compose run --rm -v ./maigret:/work -w /work maigret python build_sites.py
```

| Réglage | Site | Maigret |
| --- | --- | --- |
| Image | Multi-stage `node:24-alpine`, Next.js en `output: "standalone"` | `python:3.12.16-slim`, Maigret 0.6.7 |
| Utilisateur | `node`, non-root | `1000`, non-root |
| Disque | `read_only: true`, `tmpfs` sur `/tmp` et `/app/.next/cache` | `read_only: true`, `tmpfs` sur `/tmp` |
| Réseaux | `backend` et `egress` | `backend` et `egress` |
| Port publié | `127.0.0.1:3000` seulement | aucun |
| Logs | Identifiants techniques seulement (section 2) | aucun (`logging: driver: none`) |

- `compose.yaml` transmet les clés au site avec `env_file: .env.local`
  (optionnel : sans lui, les sources à clé sont sautées) et fixe
  `MAIGRET_URL=http://maigret:8000` (pas un secret). Un `.dockerignore` exclut
  `.env*`, pour que les clés n'entrent jamais dans une image. Les clés ne sont
  jamais passées en paramètre d'une commande.
- Une seule image et un seul mode : les sources actives sont celles dont la
  clé est configurée (T3). Avec `npm run dev`, sans `MAIGRET_URL`, Maigret est
  sauté.
- Les clés API sont dans `.env.local`, non versionné. Le fichier `.env.example`
  est versionné et liste toutes les variables attendues, sans valeur. Elles
  sont lues et validées par `src/server/env.ts`, le seul fichier qui lit
  `process.env` ; une erreur ne donne que le nom de la variable. Aucune clé ne
  porte le préfixe `NEXT_PUBLIC_`, qui l'enverrait au navigateur.
- Variables aujourd'hui : `GITHUB_TOKEN` (optionnelle, GitHub marche sans),
  `TAVILY_API_KEY` (sans elle, la recherche web est sautée),
  `SEARCH_CH_API_KEY` (sans elle, l'annuaire est sauté) et `MAIGRET_URL`
  (fixée par le compose).
- Le service Maigret refuse toute adresse hors de sa liste. `/profile`
  n'ouvre jamais l'adresse reçue : il en tire le site et le pseudo, puis
  Maigret vérifie ce seul site avec sa propre adresse (SSRF, T10). Seuls les
  sites dont la liste donne un modèle d'adresse (environ la moitié des 1876)
  peuvent être lus ainsi ; pour les autres, le compte coché garde seulement
  la page de profil.
- Si aucun site ne répond vraiment (réseau bloqué, #67), le service renvoie
  `502` et l'écran dit « indisponible ». Un pseudo refusé par la règle d'un
  site, sans requête, ne compte pas comme une réponse.
- Le navigateur du poste est lancé par `scripts/kiosk.ps1` (T21) :
  `docker compose up -d --build`, attente du site, puis Edge avec `--kiosk
  http://127.0.0.1:3000 --edge-kiosk-type=fullscreen --inprivate` et un
  dossier de profil neuf, supprimé à la fermeture. Le script relance Edge dès
  qu'il est fermé (Alt+F4 entre deux visiteurs).

## 7. Cadre légal

L'application traite des données personnelles en Suisse. La nLPD (en vigueur
depuis le 1er septembre 2023) s'applique, et le RGPD sert de référence
complémentaire. Les mesures prises sont le consentement explicite, la
minimisation des données (métadonnées uniquement, liste blanche) et l'absence
de conservation (pas de stockage, conteneur en lecture seule, pas de logs de
données personnelles).

L'enseignant responsable autorise l'utilisation de toutes les informations
publiques, y compris les bases de données volées rendues publiques. Elles sont
interrogées par des services qui les indexent, jamais téléchargées sur le
poste ([DECISIONS.md, D12](DECISIONS.md#d12-cadre-validé-par-lenseignant)).
Depuis [T14](DECISIONS.md#t14-outils-de-lenseignant-et-ping-pong-des-données),
l'outil utilise seulement des sources ouvertes et gratuites : le contenu des
fuites et les services payants sont écartés ([BUDGET.md](BUDGET.md)).

## 8. Intégration continue et réglages GitHub

Quatre checks tournent sur chaque pull request : `gitleaks-scan` et
`app-checks` (obligatoires), `markdownlint` et `link check` (si `docs/`
change). Dependabot propose chaque semaine les mises à jour des paquets npm et
des actions. Le ruleset `main-branch` protège `main`.

Le détail (workflows, outils, règles, réglages GitHub, traitement des
alertes) est dans [DEVSECOPS.md](DEVSECOPS.md).
