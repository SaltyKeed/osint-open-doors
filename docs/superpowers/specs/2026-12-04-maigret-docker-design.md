# Maigret et Docker compose : conception

Date : 2026-12-04. Issues liées : #100 (lot 5, Maigret), #33 (Docker et
kiosque, partie Docker seulement), #87 (WhatsMyName ou Maigret), #67 (réseau
de l'école). Décisions de référence : D7, T3, T7, T9, T10, T11, T14. Décision
à écrire : T15. Remplace la section « Lot 5 » de
`2026-12-01-ma-fiche-design.md`.

## Pourquoi

Le but de T20 reste de trouver le plus d'informations possible sur le
visiteur. Maigret vérifie un pseudo sur environ 3000 sites (WhatsMyName : 569)
et lit sur les pages trouvées le nom, la photo, le lieu et la bio. L'outil a
été proposé par l'enseignant (T14).

Tiago, le 2026-12-04 : le site et Maigret tournent chacun dans un conteneur,
dans un même Docker compose ; le site parle à Maigret par le réseau interne de
Docker. Les réseaux sociaux restent dans la liste si Maigret sait les lire et
renvoyer des informations.

## Terminé quand

- `docker compose up --build` lance le site sur `http://127.0.0.1:3000` et
  Maigret, joignable seulement par le site.
- Une recherche avec un pseudo montre les comptes trouvés par Maigret dans la
  piste et dans les cartes à confirmer, avec les mêmes règles que WhatsMyName.
- `npm run dev` marche toujours, sans Docker : la source Maigret est sautée.
- La mesure du panel est faite avant et après (nombres seulement, dans
  `MESURES.md`).

## Objectifs

- Plus de comptes trouvés par pseudo, avec le nom, la photo et, pour un compte
  sûr, la ville (C1).
- Le site dans un conteneur en lecture seule, comme prévu par D7 et
  `ARCHITECTURE.md`, section 6.
- Maigret isolé : aucun port publié, aucun log, aucun fichier écrit.

## Non-objectifs

- Le mode kiosque et le lancement du navigateur (reste dans #33).
- Retirer WhatsMyName : décidé après la mesure du panel (#87).
- L'interface web et les rapports de Maigret (ils écrivent sur le disque).
- Publier une image Docker ou lancer Docker dans la CI.

## Anti-objectifs

- Un compte d'homonyme montré comme celui du visiteur : les comptes trouvés
  par pseudo suivent T9 (cartes à confirmer, sauf pseudo rare).
- La ville d'un inconnu affichée sur une carte à confirmer.
- Une donnée du visiteur dans un log, un fichier ou une image Docker.
- Lire des publications, des amis ou une page derrière une connexion.

## Approches

Choix de Tiago le 2026-12-04 : B.

| Approche | Avantages | Inconvénients |
| --- | --- | --- |
| A. Liste de sites de Maigret passée au vérificateur WhatsMyName (Node) | Pas de nouveau langage ni de Docker ; réaliste pour le 23.12 | Ni lieu ni bio (seulement les balises `og:`) ; format de Maigret à convertir |
| **B. Conteneur Python avec la bibliothèque Maigret, site et Maigret dans un même compose (retenu)** | Les extracteurs de Maigret (lieu, bio, liens) ; fait aussi la partie Docker de #33 | Un service de plus à sécuriser ; Docker Desktop nécessaire sur le PC du stand |
| C. Conteneur Maigret seul, site lancé avec `npm start` | Pas de conteneur pour le site | Un port de Maigret ouvert sur le poste ; ne suit pas D7 |

## Réseaux

Maigret doit sortir sur Internet pour vérifier les sites. Un réseau Docker
`internal: true` coupe cette sortie. Il y a donc deux réseaux :

```mermaid
flowchart LR
    nav[Navigateur du poste] -->|127.0.0.1:3000| site
    subgraph backend [réseau backend, internal: true]
        site -->|POST /search| maigret
    end
    site -->|egress| internet((Internet))
    maigret -->|egress| internet
```

| Service | Réseaux | Port publié |
| --- | --- | --- |
| `site` | `backend`, `egress` | `127.0.0.1:3000:3000` seulement |
| `maigret` | `backend`, `egress` | aucun |

Le site appelle `MAIGRET_URL=http://maigret:8000`, fixé dans `compose.yaml`
(pas un secret). Rien hors de Docker ne peut appeler Maigret.

## Conteneur du site

Comme prévu par D7 et `ARCHITECTURE.md`, section 6 :

- `Dockerfile` multi-stage, `node:24-alpine`, Next.js en
  `output: "standalone"`, utilisateur non-root.
- `read_only: true`, `tmpfs` sur `/tmp` et sur le dossier de cache de Next.js.
- Clés par `env_file: .env.local` ; `.dockerignore` exclut `.env*`,
  `node_modules`, `.next`, `.git`.

## Conteneur Maigret

Dossier `maigret/` à la racine du dépôt.

- Image Python `slim` de version figée ; bibliothèque Maigret à une version
  figée dans `requirements.txt`. Dependabot ne propose pas de mise à jour de
  Maigret : changer de version demande de refaire la liste de sites.
- Utilisateur non-root, `read_only: true`, `tmpfs` sur `/tmp`, aucun volume,
  `logging: driver: none`. Le code n'écrit aucune saisie ni réponse.
- Deux routes :

| Requête | Réponse |
| --- | --- |
| `POST /search`, corps `{"pseudo": "..."}` | `200`, `{"accounts": [{"site", "url", "name"?, "photo"?, "location"?, "bio"?}]}` |
| `POST /profile`, corps `{"url": "..."}` : un compte coché par le visiteur (deuxième tour) | `200`, `{"name"?, "photo"?, "location"?, "bio"?}` ; `404` si la page ne donne rien |
| Adresse refusée par `/profile` (domaine hors de `sites.json`, autre schéma que `https`, port, adresse IP) | `400`, sans corps |
| Pseudo invalide (même règle que `normalizePseudo` : `[a-z0-9._-]{1,40}` après nettoyage) | `400`, sans corps |
| Panne, délai total dépassé | `500` ou `504`, sans corps |

`/profile` reçoit une adresse : Maigret contrôle lui-même qu'elle vient de sa
liste, comme `profile-page` (SSRF, T10), même si le site l'a déjà vérifiée.

- Délai total borné côté Maigret et côté Node (`callTimeoutMs`), fixé après
  une mesure réelle, au plus 45 secondes : le visiteur attend.
- Seuls les comptes trouvés sont renvoyés. `photo` seulement en `https`.
- Si aucun site n'a répondu (réseau bloqué, #67), la réponse est `502`, sans
  corps : la piste dit « indisponible » et non « rien trouvé », comme pour
  WhatsMyName.

## Liste de sites

`maigret/sites.json` : extrait figé du `data.json` de la version choisie, au
format de Maigret, versionné. Il est produit par un script du dossier
`maigret/` (lancé à la main, jamais au démarrage) et relu à chaque changement.
Le conteneur le charge à la place de la base intégrée ; Node le lit pour la
liste des domaines de `profile-page` (SSRF, T10).

Exclus :

- sites marqués pour adultes, de rencontre ou de jeux d'argent ;
- sites `disabled`, avec `protection` ou demandant une activation ;
- tout site qui trouve un compte pour deux pseudos inventés (essai réel).

Les sites déjà vérifiés par WhatsMyName restent dans la liste de Maigret
(choix de Tiago le 2026-12-04 : Maigret semble plus efficace ; la mesure du
panel le dira, #87). Un même compte peut donc arriver par les deux sources,
avec une adresse écrite autrement (`http` ou `https`, `www.`, barre finale,
majuscules). Pour qu'il reste une seule carte, deux adresses de compte (F2)
sont comparées sans schéma, sans `www.` au début, sans barre finale et sans
majuscules (`comparedValue` de `src/server/domain/finding.ts`). Le seuil des
pseudos courants (T7) reste calculé par source.

Réseaux sociaux (Instagram, Facebook, TikTok, LinkedIn, Discord, X, Threads,
Snapchat et les autres) : gardés seulement si un essai réel avec Maigret,
sans connexion, trouve un compte public connu et répond « absent » pour un
pseudo inventé. Même règle que pour WhatsMyName (T11), où Instagram et
Facebook ont échoué. Le résultat de l'essai est noté dans T15, réseau par
réseau. Seul ce que la page de profil montre à tout le monde est gardé (nom,
photo, lieu, bio), jamais les publications ni les amis.

## Source `maigret` dans le site

Dossier `src/server/providers/maigret/`, sur le modèle de WhatsMyName.

- `accepts: ["PSEUDO", "PROFIL"]`. Un `PSEUDO` appelle `/search` ; un
  `PROFIL` (compte coché au deuxième tour, T9) appelle `/profile`, seulement
  si son domaine est dans `sites.json`, sinon la source ne renvoie rien.
- `sitesChecked` = nombre de sites de la liste (seuil
  des pseudos courants, T7). Une ligne dans `SOURCES.md` et dans
  `src/shared/services.ts` (« Maigret », reçoit le pseudo).
- Réponse vérifiée par zod ; liste blanche des champs ; fixtures inventées.
- `MAIGRET_URL` lue par `src/server/env.ts`, optionnelle ; sans elle, la
  source est sautée (T3). Ligne dans `.env.example`.

| Champ renvoyé | Devient |
| --- | --- |
| `url` | F2, avec `profile` (`name`, `photo`), comme WhatsMyName |
| `name`, `photo` | A1, A5 dans les détails du compte (T10) |
| `location` | C1, seulement si le compte est « probable » (pseudo rare) ou coché par le visiteur (`/profile`) ; jamais sur une carte à confirmer |
| `bio` | Règles de T10 : seuls les emails et adresses `http(s)` sont gardés, `mentioned`, au plus « probable » |

Les règles de confiance du moteur ne changent pas : un compte trouvé par
pseudo est « à confirmer », ou « probable » si le pseudo est rare (T9). Une
carte à confirmer n'envoie que F2 (règle actuelle du moteur), donc la ville
d'un inconnu n'est jamais affichée. Au deuxième tour, le compte coché part
comme `PROFIL` confirmé : la ville lue par `/profile` est celle du visiteur.

## Résultats au fil de l'eau

Choix de Tiago le 2026-12-04. Aujourd'hui, le moteur attend toutes les sources
d'un même identifiant (`Promise.allSettled`) avant d'envoyer leurs résultats :
avec Maigret, la piste resterait vide jusqu'à 45 secondes pour le pseudo. Le
moteur envoie désormais les événements de chaque source dès qu'elle répond.
L'identifiant suivant de la file part quand toutes les sources de
l'identifiant en cours ont répondu, comme avant : les rebonds, les plafonds et
l'ordre de la file ne changent pas. Seul l'ordre des événements entre sources
d'un même identifiant change ; les tests qui le fixent sont adaptés.

`profile-page` accepte les domaines de `maigret/sites.json` en plus de ceux de
WhatsMyName, avec les mêmes contrôles (adresses publiques, pas de port).

## Lancement

- Portes ouvertes et essai complet : `docker compose up --build`, puis
  `http://127.0.0.1:3000`.
- Développement : `npm run dev`, sans Maigret.
- Procédure dans `README.md`.

## Premier essai

Avant tout le reste : vérifier que la version choisie de Maigret charge une
liste de sites externe, ne met pas sa base à jour toute seule et tourne avec
un disque en lecture seule. Si l'un des trois échoue, l'approche B est
rediscutée avec Tiago avant d'aller plus loin.

## Contraintes

- Invariants de `ARCHITECTURE.md`, section 2. Aucun log avec une saisie, ni
  côté site ni côté Maigret.
- Aucune nouvelle dépendance npm. Côté Python, seulement Maigret et ce qu'il
  installe lui-même.
- Le réseau de l'école peut bloquer une partie des sites (#67) : la source
  doit répondre « indisponible » plutôt que « rien trouvé » si aucun site ne
  répond, comme WhatsMyName (lot 1).

## Documentation

`DECISIONS.md` (T15 : approches, réseaux, résultat des essais des réseaux
sociaux), `ARCHITECTURE.md` (sections 2, 3 et 6, arborescence), `SOURCES.md`,
`CADRAGE.md` (ligne « Lire directement Instagram... » si un réseau est gardé),
`src/shared/summary.ts` (texte « Ce qu'un attaquant ferait de plus » sur les
réseaux, s'il devient faux), `DEVSECOPS.md` (Dependabot `docker` et `pip`),
`README.md`, `.env.example`, `CLAUDE.md`, guide 04.

## Laissé à l'élève qui code

Le serveur HTTP Python (une bibliothèque déjà installée par Maigret de
préférence), les noms internes, le découpage des fichiers, le délai exact
après mesure, le chemin du cache de Next.js à mettre en `tmpfs`.
