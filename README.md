# OSINT Open Doors

Site des portes ouvertes du CPNE pour former les visiteurs à leurs données en
ligne (`docs/DECISIONS.md`, T19). Il a deux parties : OSINT, la recherche de la
fiche du visiteur (le formulaire est en place, la fiche reste à afficher), et
LABOS, des exercices courts.

La partie OSINT est un outil d'enquête. Un volontaire saisit
ses propres informations (email, téléphone, pseudo, nom et prénom) sur un PC
de l'école. L'outil rebondit d'une information à l'autre et reconstitue sa
fiche de vie à partir de ce qui est public et légal, avec un plan d'action
(`docs/DECISIONS.md`, T1). Aujourd'hui, onze sources sont branchées :
XposedOrNot (fuites liées à un email), LeakCheck (fuites liées à un email
ou un pseudo), Gravatar (profil public lié à un
email), Hudson Rock (ordinateur infecté par un logiciel espion), GitHub
(compte et projets liés à un email ou un pseudo), Tavily (pages web qui
citent l'email ou le téléphone, avec une clé), Serper (recherche Google des
pages qui citent le nom ou le pseudo, avec une clé, T33), search.ch (adresse
et ville d'un numéro de téléphone, personnes d'un nom, avec une clé), WhatsMyName
(comptes qui portent un pseudo, sur 569 sites), Maigret (comptes qui portent
un pseudo, sur 1876 sites, avec nom, photo et ville ; seulement avec Docker)
et la page de profil (nom, photo et liens d'un compte que le visiteur a
confirmé).

## Démarrage rapide

Prérequis : Node.js 24 et Git, installés comme décrit dans
[Installer le poste](docs/guide/01-installer-le-poste.md).

```powershell
npm ci
npm run dev
```

Ouvrir ensuite `http://localhost:3000` dans le navigateur.

Les clés d'API sont optionnelles. Pour en ajouter, copier `.env.example` en
`.env.local` (jamais versionné) et le compléter ; le fichier explique chaque
clé. Avec `npm run dev`, Maigret est sauté.

## Lancement avec Docker (portes ouvertes)

Prérequis : Docker Desktop. Le fichier `.env.local` est optionnel : sans lui,
les sources qui demandent une clé sont sautées.

```powershell
docker compose up --build
```

Ouvrir ensuite `http://127.0.0.1:3000`. Le compose lance deux conteneurs :
le site et Maigret. Maigret n'est joignable que par le site, sur le réseau
interne de Docker ; aucun de ses ports n'est publié. `docker compose down`
arrête tout. Détail : [ARCHITECTURE.md, section 6](docs/ARCHITECTURE.md#6-exécution).

Sur le PC des portes ouvertes, le script `scripts/kiosk.ps1` lance le
compose, attend que le site réponde, puis ouvre Edge en mode kiosque et en
navigation InPrivate (T21) :

```powershell
powershell -ExecutionPolicy Bypass -File scripts\kiosk.ps1
```

Entre deux visiteurs, l'élève du stand ferme Edge avec Alt+F4 : les onglets
ouverts par le visiteur disparaissent et un nouvel Edge s'ouvre aussitôt, avec
un profil vide. Ctrl+C dans la fenêtre PowerShell arrête la boucle, puis
`docker compose down` arrête les conteneurs.

Hors Docker, `npm run build` puis `npm start` marche encore ; Next.js
avertit alors que la configuration `standalone` est faite pour
`node .next/standalone/server.js`, utilisé par l'image Docker.

## Documentation

Guide, à lire dans l'ordre :

1. [Installer le poste](docs/guide/01-installer-le-poste.md) : Node.js, Git,
   GitHub CLI et première installation.
2. [Commandes du projet](docs/guide/02-commandes.md) : rôle et résultat de
   chaque commande npm.
3. [Comment marche une application web](docs/guide/03-application-web.md) :
   client et serveur, requêtes HTTP, routage de Next.js, ce qui tourne où.
4. [Fichiers du projet](docs/guide/04-fichiers-du-projet.md) : rôle de chaque
   fichier et dossier du dépôt.
5. [Flux des données d'une source](docs/guide/05-flux-des-donnees.md) :
   chemin des données d'une API jusqu'à l'écran et fichier à modifier.
6. [Fonctionnement de l'enquête](docs/guide/06-fonctionnement-de-l-enquete.md) :
   identifiants, niveaux de confiance, rebonds, constats et sources,
   expliqués simplement.
7. [Créer un labo](docs/guide/07-creer-un-labo.md) : règles et étapes pour
   ajouter un exercice à la page LABOS.
8. [Glossaire](docs/guide/glossaire.md) : définition des termes techniques.

Documents de référence :

- [ARCHITECTURE.md](docs/ARCHITECTURE.md) : architecture en place, structure
  du code et CI.
- [DEVSECOPS.md](docs/DEVSECOPS.md) : CI, outils de sécurité, règles des
  workflows et réglages GitHub.
- [DECISIONS.md](docs/DECISIONS.md) : options comparées et raison de chaque
  choix.
- [BUDGET.md](docs/BUDGET.md) : budget de zéro depuis T14, services payants
  écartés.
- [IDEES.md](docs/IDEES.md) : idées d'amélioration pas encore décidées.
- [MESURES.md](docs/MESURES.md) : efficacité de l'outil mesurée sur un panel
  de volontaires, en nombres seulement (T11).
- [TESTS.md](docs/TESTS.md) : rapport des tests sur l'installation des
  portes ouvertes, résultats et anomalies.
