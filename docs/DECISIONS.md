# Décisions du projet

Ce fichier garde la trace des choix faits pendant le projet : les options
comparées, l'option retenue et la raison. L'architecture qui en résulte est
décrite dans `ARCHITECTURE.md`.

Une nouvelle décision s'ajoute à la fin, avec un numéro et une date. Une
décision remplacée n'est pas supprimée : elle est marquée « remplacée par Tn ».

Numérotation : D1 à D18 sont les décisions prises jusqu'au 2026-11-13. Depuis
T1, les décisions de `main` portent le préfixe T. Les décisions D19 et
suivantes de la branche `sandbox` sont celles du prototype d'Enzo et ne
s'appliquent pas à `main` tant qu'une décision T ne les reprend pas.

Statuts possibles : ouverte (en discussion, aucune option retenue), retenue,
remplacée par Tn. Sans mention de statut, une décision est retenue.

## Critères généraux

Les choix de stack ont été faits selon trois critères :

1. Une seule codebase pour le front et le serveur, car la clé API doit rester
   côté serveur.
2. Une mise en place rapide et une interface soignée pour les visiteurs.
3. Un intérêt pour notre formation : des outils standards, bien documentés et
   réutilisables après le projet.

## D1. Framework (front et serveur)

Date : 2026-11-10

| Option | Avantages | Inconvénients |
| --- | --- | --- |
| **Next.js (App Router) (retenu)** | Front et API dans un seul projet ; rendu serveur natif, la clé n'est jamais envoyée au navigateur ; écosystème très large ; très demandé en entreprise ; mode `standalone` adapté à Docker. | Courbe d'apprentissage (Server et Client Components, cache) ; beaucoup de comportements implicites ; lié à l'écosystème Vercel. |
| Vite + React + Express | Simple, explicite, séparation front/back claire et pédagogique. | Deux projets à configurer, à faire communiquer (CORS ou proxy) et à dockeriser ; plus de code d'infrastructure. |
| SvelteKit | Agréable à écrire, moins de code, performant ; front et serveur intégrés. | Écosystème plus petit (composants, ressources) ; moins demandé sur le marché suisse. |
| Nuxt (Vue) | Équivalent Vue de Next.js, syntaxe accessible. | Écosystème de composants moins riche que celui de React. |
| Astro | Adapté aux sites de contenu, très léger. | Pensé pour du contenu statique ; peu adapté à une application interactive. |
| Python (FastAPI) + front séparé | Python est souvent mieux connu et adapté au traitement de données. | Deux langages et deux projets ; une interface soignée demande quand même un framework JS. |

Next.js est retenu parce qu'il est la seule option qui réunit un projet unique,
une clé gardée côté serveur sans configuration particulière et le plus grand
écosystème de composants UI. L'alternative envisagée est Vite + React +
Express, plus explicite mais qui demande plus de code.

## D2. Langage

Date : 2026-11-10

| Option | Avantages | Inconvénients |
| --- | --- | --- |
| **TypeScript strict (retenu)** | Erreurs détectées avant l'exécution ; garantit qu'un type « brut » (avec mot de passe) ne peut pas atteindre l'UI ; autocomplétion. | Un peu plus verbeux ; les erreurs de typage peuvent être difficiles à comprendre au début. |
| JavaScript | Aucune configuration. | Rien n'empêche de passer `rawRecord.password` à un composant par erreur, ce qui n'est pas acceptable avec des données sensibles. |

TypeScript en mode strict est retenu parce que le système de types sert aussi
de protection pour la sécurité, et pas seulement de confort de développement.

## D3. UI et style

Date : 2026-11-10

| Option | Avantages | Inconvénients |
| --- | --- | --- |
| **Tailwind + shadcn/ui (retenu)** | Le code des composants est copié dans le projet (lisible, modifiable) ; accessible (Radix) ; design moderne par défaut. | HTML chargé de classes ; apparence « shadcn » courante, à personnaliser. |
| MUI (Material UI) | Très complet. | Apparence « Google » difficile à personnaliser ; lourd ; ne permet pas d'apprendre le CSS. |
| Chakra UI / Mantine | Rapides à prendre en main, bonne documentation. | Composants peu modifiables, moins de contrôle. |
| CSS Modules / CSS pur | Permet de vraiment apprendre le CSS ; aucune dépendance. | Beaucoup plus long pour obtenir un rendu soigné ; tout est à coder (modales, accessibilité…). |
| Bootstrap | Connu, simple. | Apparence datée. |

Tailwind et shadcn/ui sont retenus parce qu'ils permettent d'obtenir
rapidement une interface soignée tout en gardant un code que nous comprenons,
puisque les composants font partie du projet. La solution de repli est Mantine.

## D4. Animations

Date : 2026-11-10

| Option | Avantages | Inconvénients |
| --- | --- | --- |
| **Framer Motion (Motion) (retenu)** | API déclarative simple ; animations en cascade faciles à écrire. | Augmente la taille du bundle (négligeable en local). |
| Animations CSS / Tailwind | Aucune dépendance, performant. | Fastidieux pour enchaîner des animations. |
| GSAP | Très complet (timelines complexes). | Trop puissant pour nos besoins ; API impérative moins naturelle en React. |

Framer Motion est retenu parce qu'il permet de réaliser les animations prévues
(scan, cartes qui apparaissent une par une) avec peu de code.

## D5. Validation des données

Date : 2026-11-10

| Option | Avantages | Inconvénients |
| --- | --- | --- |
| **zod (retenu)** | Un même schéma fournit la validation à l'exécution et le type TypeScript ; très répandu. | Un peu plus lourd que Valibot. |
| Valibot | Même principe, beaucoup plus léger. | Moins répandu, moins d'exemples. |
| Validation manuelle | Aucune dépendance. | Verbeux, oublis fréquents, types et validation désynchronisés. |

zod est retenu parce que les réponses de Snusbase et Dehashed sont des données
que nous ne contrôlons pas. Si leur format change, l'application rejette la
réponse au lieu d'afficher des informations incorrectes.

## D6. Tests

Date : 2026-11-10

| Option | Avantages | Inconvénients |
| --- | --- | --- |
| **Vitest (retenu)** | Rapide, presque aucune configuration, TypeScript natif ; API compatible avec Jest. | Un peu moins de ressources disponibles que pour Jest. |
| Jest | Le plus connu. | Configuration TypeScript/ESM pénible, plus lent. |
| Playwright (E2E) | Teste le parcours complet dans un vrai navigateur. | Plus lent ; à ajouter plus tard en complément. |

Vitest est retenu pour les tests. Playwright pourra être ajouté plus tard pour
tester le parcours complet.

## D7. Exécution et déploiement

Date : 2026-11-10

| Option | Avantages | Inconvénients |
| --- | --- | --- |
| **Docker compose en local (retenu)** | Reproductible sur n'importe quel PC ; `read_only` garantit l'absence de stockage ; aucune donnée n'est envoyée à un hébergeur. | Docker Desktop doit être installé sur le PC de l'école (droits administrateur). |
| `npm run start` direct | Le plus simple. | Dépend de la configuration du poste ; pas d'isolation. |
| Vercel / cloud | Déploiement en un clic. | Les logs de la plateforme échappent à notre contrôle, on ne peut donc plus garantir l'absence de stockage ; inutile pour un seul PC. |

Docker compose en local est retenu parce que l'application tourne sur un seul
PC de l'école et que le conteneur en lecture seule permet de démontrer
l'absence de stockage.

## D8. Sources de données (providers)

Date : 2026-11-10

| Provider | Recherche | Coût | Rôle |
| --- | --- | --- | --- |
| **XposedOrNot (retenu)** | Email | Gratuit | Premier provider implémenté. |
| Have I Been Pwned | Email | Payant (abonnement mensuel) | Remplaçant ou complément possible ; clé et comptes de test disponibles. |
| Snusbase | Email, nom, téléphone… | Payant | Recherche par nom ou téléphone ; les réponses contiennent des données en clair, qui sont filtrées par la liste blanche. |
| Dehashed | Email, nom, téléphone… | Payant | Même usage que Snusbase. |

XposedOrNot est retenu en premier parce qu'il est gratuit. Grâce à
l'architecture ports & adapters, un autre provider peut être ajouté ou le
remplacer sans modifier le reste de l'application.

Remarque : Snusbase et Dehashed renvoient des données volées en clair. Leur
utilisation doit être validée par l'enseignant responsable, et les invariants
de `ARCHITECTURE.md` (section 2) s'appliquent sans exception.

## D9. Organisation du dépôt

Date : 2026-11-10

La branche `research` sert uniquement au démarrage du projet (documentation et
mise en place). Une fois fusionnée dans `main`, chaque fonctionnalité ou
correction est développée sur sa propre branche, puis intégrée dans `main` par
une pull request relue par l'autre membre du binôme.

Les commits, push et pull requests sont faits par les élèves. Par défaut,
Claude propose les commandes et le message ; chaque élève peut l'autoriser à
les exécuter lui-même dans son `CLAUDE.local.md`. Les commits et pull requests
ne mentionnent pas Claude ni l'IA.
La règle de relecture est remplacée par D14.

## D10. Modes surface et deep

Date : 2026-11-10

Statut : remplacée par T1.

L'application a deux usages :

- `surface` : sources légales et publiques (fuites connues par email, voir
  D8). C'est le mode des portes ouvertes. Les autres sources de ce mode
  (annuaires, recherche web, presse) feront l'objet d'une décision séparée.
- `deep` : en plus des sources de `surface`, consultation de bases de données
  volées par une API payante (Snusbase, Dehashed ou équivalent, voir D8).

| Option | Avantages | Inconvénients |
| --- | --- | --- |
| **Une image, mode choisi à l'exécution par `APP_MODE` (retenu)** | Une seule image à construire et à tester ; le code est commun, seuls les providers actifs changent ; correspond à l'architecture ports & adapters (`registry.ts`) ; Next.js lit les variables serveur à l'exécution, un seul build suffit. | L'image `surface` contient aussi le code des providers deep (inutilisable sans clé). |
| Deux images, mode fixé au build | L'image `surface` ne contient pas le code deep. | Deux builds et deux séries de tests ; les images peuvent diverger. |
| Deux branches Git permanentes | Séparation visible dans le dépôt. | Chaque correction doit être fusionnée deux fois ; les branches divergent ; `main` n'est plus la référence (contraire à D9). |

Une seule image est retenue. Le mode est choisi au lancement du conteneur.

`docker compose --env-file` sert seulement à remplacer les `${...}` dans
`compose.yaml` : il ne transmet pas les variables au conteneur. C'est donc
`compose.yaml` qui les transmet, avec `env_file: ${ENV_FILE:-.env.surface}`.
Sans précision, le conteneur démarre en `surface` :

```powershell
docker compose up                              # surface (par défaut)
$env:ENV_FILE=".env.deep"; docker compose up   # deep (PowerShell)
```

Les fichiers `.env.surface` et `.env.deep` contiennent les clés et ne sont pas
versionnés (`.gitignore` ignore `.env.*`). Le seul fichier versionné est
`.env.example`, qui liste toutes les variables sans valeur.

Règles qui font du mode `surface` une garantie :

1. Les variables d'environnement sont validées par zod au démarrage.
   `APP_MODE` vaut `surface` ou `deep`. En `deep`, une clé deep manquante
   empêche le démarrage.
2. En `surface`, `registry.ts` n'enregistre aucun provider deep, même si une
   clé deep est présente. Le mode décide, pas la présence d'une clé.
3. Un test Vitest vérifie qu'en `surface` aucun provider deep n'est actif.
4. Le mode actif est affiché discrètement dans l'interface, pour vérifier le
   jour des portes ouvertes que le poste tourne en `surface`.

Le mode `deep` reste soumis à la validation de l'enseignant (D8). Les
invariants de `ARCHITECTURE.md` (section 2) s'appliquent aux deux modes sans
exception.

## D11. CI/CD et stockage de l'image

Date : 2026-11-10

Statut : en partie tranchée le 2026-12-04. La CI de vérification (secrets,
documentation, lint, tests et build) est en place depuis D13. Depuis T15, le
workflow `docker.yml` construit les images du site et de Maigret à chaque
pull request, sans les publier. La publication sur GitHub Container Registry
sera décidée après le test depuis le réseau de l'école (#67) : elle n'est
utile que si le PC du stand ne peut pas construire les images.

Nous prévoyons d'utiliser GitHub Actions pour la CI/CD et de stocker l'image
Docker sur GitHub (GitHub Container Registry, `ghcr.io`). Une fois tranchée,
cette décision complétera D7, qui prévoit aujourd'hui un build local.

| Option | Avantages | Inconvénients |
| --- | --- | --- |
| GitHub Actions + GitHub Container Registry (envisagé) | Tout reste sur GitHub, à côté du code et des pull requests ; gratuit pour un package public, quota gratuit limité en privé ; standard en entreprise. | Le PC de l'école doit pouvoir télécharger l'image (connexion, authentification si le package est privé). |
| Build local uniquement (situation actuelle, D7) | Rien à configurer. | Pas de tests automatiques sur les pull requests ; l'image dépend du PC qui la construit. |
| Docker Hub | Registre le plus connu. | Un compte et un service de plus ; limites de téléchargement. |

Questions à trancher :

- Ce que la CI exécute à chaque pull request (lint, typage, Vitest dans les
  deux modes, build de l'image).
- Quand l'image est publiée (fusion dans `main`, tag de version) et comment
  elle est taguée.
- Package privé ou public, et comment le PC de l'école s'authentifie pour la
  télécharger.
- Aucune clé API dans la CI : les tests utilisent uniquement des fixtures.

## D12. Cadre validé par l'enseignant

Date : 2026-11-11

Statut : en partie remplacée par T1 (affichage des mots de passe, règle
anti-homonymes). Le budget et l'interrogation par des services qui indexent
les fuites restent valables.

L'enseignant responsable a précisé le cadre du projet (information orale, à
confirmer par écrit) :

- Le projet peut utiliser toutes les informations publiques, y compris les
  bases de données volées qui ont été rendues publiques. La validation
  demandée dans D8 pour Snusbase et Dehashed est donc donnée sur le principe.
- Toute API ou tout service payant doit faire l'objet d'un budget, préparé et
  défendu par les élèves avant l'achat. Le budget est dans `BUDGET.md`.

Conséquences :

| Option | Avantages | Inconvénients |
| --- | --- | --- |
| **Interroger les fuites publiques par des services qui les indexent (retenu)** | Aucune donnée de tiers stockée chez nous ; les invariants (zéro stockage, liste blanche) restent respectés ; une requête ne renvoie que les fiches liées à la saisie du visiteur. | Payant pour la recherche par téléphone ou pseudo ; dépend de services externes. |
| Télécharger les fuites publiques et les interroger en local | Aucun coût, aucune dépendance. | Stocke sur le poste les données de millions de personnes : contraire à l'invariant « zéro stockage » et à la nLPD (minimisation). |

Le mode `deep` (D10) peut être développé. Les invariants de `ARCHITECTURE.md`
(section 2) s'appliquent sans exception : aucun mot de passe ni hash affiché,
valeurs masquées, règle anti-homonymes. Aucun service payant n'est souscrit
avant l'acceptation du budget.

## D13. CI de vérification

Date : 2026-11-11

Tant que le projet ne contient pas de code à builder, la CI vérifie les
secrets et la documentation. Elle répond en partie à la première question de
D11. La publication de l'image reste ouverte dans D11.

Depuis le 2026-11-12, le workflow `app.yml` vérifie aussi l'application à
chaque pull request : lint, typage, tests et build, dans un seul job
`app-checks` rendu obligatoire. Le build est inclus parce que lui seul détecte
un module `server-only` importé par un composant du navigateur.

| Option | Avantages | Inconvénients |
| --- | --- | --- |
| **gitleaks (retenu)** | Analyse tout l'historique Git, pas seulement le dernier commit ; action GitHub gratuite pour un compte personnel ; règles connues pour les clés API courantes. | Peut signaler des faux positifs, à exclure dans un fichier de configuration. |
| TruffleHog | Peut vérifier si une clé trouvée est encore valide. | Plus lourd à configurer ; la vérification envoie la clé au service concerné. |
| Secret scanning de GitHub seul | Déjà activé, bloque le push avant l'arrivée du secret. | Couvre seulement les formats de clés connus de GitHub ; pas de contrôle visible dans la pull request. |

Gitleaks est retenu en complément du secret scanning de GitHub : le secret
scanning bloque le push, gitleaks contrôle chaque pull request et tout
l'historique.

Pour la documentation :

- markdownlint vérifie la structure des fichiers Markdown (titres, listes,
  tableaux, blocs de code). La longueur des lignes n'est pas vérifiée, car les
  tableaux et les schémas ne peuvent pas être coupés.
- lychee vérifie les liens et les ancres entre les documents, par exemple les
  renvois de `ARCHITECTURE.md` vers les décisions.

Ces deux contrôles ne tournent que si `docs/` change. Les actions sont
épinglées par SHA de commit : une version publiée ne peut pas être remplacée
par du code différent sans que le workflow change. Les outils prévus pour plus
tard (Dependabot, CodeQL, Trivy) sont dans `IDEES.md`, I2.

## D14. Protection de main et relecture

Date : 2026-11-11

Remplace la règle de relecture de D9.

Tiago est responsable du dépôt et relit le travail d'Enzo. Les pull requests
d'Enzo doivent être approuvées par Tiago avant la fusion. Tiago peut pousser
sur `main` et fusionner ses propres pull requests sans approbation.

| Option | Avantages | Inconvénients |
| --- | --- | --- |
| **Ruleset avec contournement pour le rôle admin (retenu)** | Les règles s'appliquent à Enzo ; Tiago garde tous les droits ; chaque contournement est enregistré par GitHub. | Le contournement s'applique à toutes les règles, y compris le force push. |
| Relecture croisée sans contournement | Chaque changement est relu par une deuxième personne. | Ne correspond pas à la répartition des rôles dans le binôme. |
| Protection de branche classique | Interface plus ancienne et connue. | GitHub recommande les rulesets, qui permettent une liste de contournement par rôle. |

Le réglage détaillé du ruleset est dans `DEVSECOPS.md`, section 5. Le check
`gitleaks-scan` est obligatoire. Les push directs de Tiago sur `main` sont
quand même analysés, car `ci.yml` tourne à chaque push sur `main`.

## D15. Quota d'XposedOrNot

Date : 2026-11-12

Statut : ouverte, à analyser avant les portes ouvertes.

L'API gratuite d'XposedOrNot accepte 2 requêtes par seconde, 25 par heure et
100 par jour, par adresse IP publique. Au-delà, elle répond 429 jusqu'à la fin
de l'heure ou de la journée. Une recherche par email consomme une requête.
Le réseau de l'école sort probablement par une seule adresse IP : le quota
serait alors partagé avec tout autre poste de l'école qui utilise cette API.

Avec plus de 25 visiteurs par heure, la recherche par email ne fonctionne plus
pendant le reste de l'heure. En attendant une solution, l'application traite
un 429 comme une panne du provider : la recherche continue avec les autres
sources et l'écran l'indique (plan d'implémentation, tâches 8 et 10).

| Piste | Avantages | Inconvénients |
| --- | --- | --- |
| Offre payante xonAPI+ | Clé API dédiée, au moins 50 requêtes par minute ; même API, seul le client change. | À partir de 9 dollars par mois : budget à faire accepter (D12, `BUDGET.md`). |
| Have I Been Pwned avec abonnement | Base de référence, déjà citée comme remplaçant dans D8. | Payant ; prix et limites à vérifier ; un adaptateur de plus à écrire. |
| Compteur de quota dans l'application | Gratuit ; aucune donnée personnelle (un simple compteur) ; l'écran peut annoncer « service saturé, réessayer à 15 h » au lieu d'une erreur. | Ne donne pas plus de recherches, rend seulement la limite visible. |
| Profil de démonstration fictif quand le quota est atteint | Le visiteur voit quand même le principe et le plan d'action. | Ce ne sont plus ses propres données ; l'écran doit l'indiquer clairement. |
| Connexion séparée (partage de connexion 4G) | Adresse IP dédiée au poste. | Ne dépasse pas 100 recherches par jour ; dépend du forfait mobile. |
| Garder les résultats en cache | Moins de requêtes pour un même email. | Écarté : contraire à l'invariant « zéro stockage » (`ARCHITECTURE.md`, section 2). |

Questions à trancher :

- Nombre de visiteurs attendus par heure et sur la journée.
- Adresse IP publique partagée ou non sur le réseau de l'école (à demander
  au service informatique).
- Contenu exact de la réponse 429 (limite horaire ou journalière, heure de
  fin), à observer pendant les tests.
- Budget possible pour une offre payante, à ajouter à `BUDGET.md` si une
  piste payante est retenue.

## D16. Version de Node.js

Date : 2026-11-12

Node.js exécute Next.js, les tests et le build. La même version majeure est
utilisée partout : sur les postes des élèves, dans la CI
(`actions/setup-node`) et dans l'image Docker (`node:24-alpine`, D7). Une
différence de version peut provoquer des erreurs qui n'apparaissent que dans
un seul de ces environnements.

| Option | Fin du support | Avantages | Inconvénients |
| --- | --- | --- | --- |
| **Node.js 24 LTS (retenu)** | 30 avril 2028 | LTS depuis octobre 2025 : versions déjà testées par tout l'écosystème ; supportée par Next.js 16 et Vitest 5 ; déjà prévue dans D7. | Support plus court que Node.js 26. |
| Node.js 26 LTS | 30 avril 2029 | Version LTS la plus récente, support le plus long. | LTS depuis le 28 octobre 2026 seulement : certaines dépendances peuvent ne pas encore la supporter. |
| Node.js 22 LTS | 30 avril 2027 | Très stable. | Plus de correctifs de sécurité un an après le début du projet. |
| Version impaire (25, 27) | Environ 6 mois | Dernières nouveautés. | Pas de LTS, inadaptée à un projet qui doit durer. |

Node.js 24 est retenu parce que son support couvre toute la durée du projet et
que l'écosystème l'utilise depuis plus d'un an. Le passage à Node.js 26 pourra
se faire plus tard, en changeant la version au même moment dans la CI, dans le
`Dockerfile` et sur les postes.

Installation sur Windows : `winget install OpenJS.NodeJS.LTS --version 24.22.1`.
Sans `--version`, winget installe la dernière LTS, donc Node.js 26.

## D17. Outils DevSecOps

Date : 2026-11-12

La CI vérifie les secrets (gitleaks) et la qualité du code (`app-checks`).
Il manquait deux familles de contrôles : l'analyse des dépendances (SCA) et
l'analyse statique de notre propre code (SAST). Les actions étant épinglées
par SHA (D13), elles ne se mettent plus à jour seules : il faut un outil qui
propose les nouvelles versions.

| Option | Famille | Avantages | Inconvénients |
| --- | --- | --- | --- |
| **Dependabot (retenu)** | SCA | Intégré à GitHub, gratuit ; met à jour npm et les actions épinglées par SHA ; option `cooldown` contre les versions piratées. | Des pull requests à relire chaque semaine. |
| Renovate | SCA | Plus de réglages, regroupements plus fins. | Application externe à installer ; configuration plus longue. |
| **dependency-review-action (retenu)** | SCA | Bloque une pull request qui ajoute un paquet vulnérable, avant la fusion. Gratuit pour un dépôt public. | Payant (Advanced Security) si le dépôt devient privé. |
| OSV-Scanner | SCA | Base de failles ouverte, fonctionne partout. | Doublon avec les alertes Dependabot déjà activées. |
| **CodeQL (retenu)** | SAST | Développé par GitHub, résultats dans l'onglet Security, règles pour l'injection et la SSRF. Gratuit pour un dépôt public. | Analyse lente (plusieurs minutes) ; payant si le dépôt devient privé. |
| Semgrep | SAST | Rapide, règles faciles à écrire. | Règles avancées dans l'offre payante ; compte à créer. |

Dependabot est en place depuis le 2026-11-12 (`.github/dependabot.yml`).
`dependency-review-action` et CodeQL seront ajoutés chacun dans sa propre
pull request. Trivy, hadolint et OWASP ZAP restent dans `IDEES.md`, I2, car ils
demandent une image Docker ou une application qui tourne. Le détail des
réglages est dans `DEVSECOPS.md`.

## D18. Console de test des providers

Date : 2026-11-13

Pour régler chaque provider, il faut voir ce que l'API renvoie vraiment et ce
que le schéma et le mapper en gardent. La route `/api/search` ne renvoie que
les fuites mappées, et l'interface finale n'existe pas encore.

| Option | Avantages | Inconvénients |
| --- | --- | --- |
| Commandes PowerShell (`Invoke-RestMethod`) | Aucun code à écrire. | Pas de réponse brute ; un provider à la fois ; email enregistré dans l'historique de PowerShell. |
| **Page `/dev`, disponible seulement avec `npm run dev` (retenu)** | Réponse brute, champs ignorés par le schéma, choix des providers, durée de chaque appel. | Exception à l'invariant « le type brut ne sort jamais de l'adaptateur » ; code à maintenir. |
| Script Node.js en ligne de commande | Aucune page à protéger. | Moins lisible pour comparer les réponses de plusieurs providers. |

Limites de l'exception :

- La page `/dev` et la route `/api/dev/search` répondent 404 quand
  `NODE_ENV` n'est pas `development`, donc dans le build de production lancé
  sur le poste des portes ouvertes. Vérifié avec `npm run build` puis
  `npm run start`.
- La route publique `/api/search` ne change pas : elle renvoie seulement les
  fuites mappées. La console peut aussi l'appeler (mode « enquête complète »,
  T9) pour afficher les événements du moteur.
- Chaque provider a une méthode `inspect` qui renvoie la réponse brute, la
  réponse filtrée par le schéma et les fuites mappées. `search` utilise
  `inspect` et ne garde que les fuites mappées.
- Rien n'est enregistré : ni fichier, ni `localStorage`, ni log de la saisie.
- Les providers payants (`deep`) peuvent renvoyer des mots de passe ou des
  hashes. Avant d'en ajouter un, il faut décider comment les masquer dans la
  réponse brute (D12 : jamais de mot de passe ni de hash affiché).

## T1. Outil d'enquête, à partir des propositions d'Enzo

Date : 2026-11-17

Le 2026-11-16, Enzo a proposé sur la branche `sandbox` de faire du projet un
outil d'enquête (décisions D19 à D25 de `sandbox`, commit `8e03ef7`, fichiers
`CADRAGE.md` et `SOURCES.md`). Tiago a repris ces propositions point par
point. Enzo est d'accord avec le résultat.

| Option | Avantages | Inconvénients |
| --- | --- | --- |
| Garder l'outil de sensibilisation (D12) | Invariants simples ; rien d'affiché de sensible. | Ne montre pas ce qu'un enquêteur peut vraiment retrouver. |
| Reprendre toutes les propositions d'Enzo | Fiche de vie complète. | Plan d'action par IA ; entourage détaillé ; une seule pull request en fin de projet. |
| **Reprendre les propositions d'Enzo avec des limites (retenu)** | Fiche de vie, rebonds et niveaux de confiance ; pas d'IA ; entourage limité ; code relu étape par étape. | Affiche des données sensibles avec une case à cocher comme seule preuve. |

### Repris

| Sujet | Décision |
| --- | --- |
| But | Un volontaire saisit ses propres informations (email, téléphone, pseudo, nom et prénom). L'outil rebondit d'une information à l'autre et reconstitue sa fiche de vie à partir de ce qui est public et légal. |
| Sources | Le catalogue et la mesure de couverture des fuites d'Enzo servent de base. Une source peut être ajoutée si elle remplit un champ de la fiche ou ouvre un rebond. |
| Structure | Un port générique `Source` : un identifiant en entrée, des constats et de nouveaux identifiants en sortie. Les modes `surface` et `deep` (D10) sont supprimés : une source sans clé configurée est sautée. |
| Rebonds | Un identifiant trouvé relance une recherche. Un nom seul ne sert jamais de rebond. |
| Validation des informations | Chaque information a un niveau de confiance : confirmé, probable, possible, homonyme probable (T9 ajoute « à confirmer »). Seuls les deux premiers sont détaillés et servent au rebond. Ces niveaux remplacent la règle anti-homonymes de D12. |
| Affichage | Toute valeur est masquée par défaut et visible avec un bouton « œil », mots de passe et contenu des fiches de fuites compris. |

### Modifié

| Sujet | Proposition d'Enzo | Décision |
| --- | --- | --- |
| Entourage | Liste détaillée des proches | Informations de surface seulement : nom, prénom, âge et adresse si trouvés. Les proches ne servent jamais de rebond. |
| Consentement | Case à cocher | Case à cocher, et un élève présent au stand pendant chaque recherche. |
| Budget | Plus de 150 CHF, sources payantes dès décembre | Les sources gratuites d'abord. Les sources payantes attendent l'acceptation du budget par l'enseignant (`BUDGET.md`). |
| Organisation | `sandbox` fusionnée dans `main` par une seule pull request en fin de projet | Enzo continue sur `sandbox`. Les bonnes idées sont refaites dans `main`, une issue et une pull request relue par étape. `sandbox` n'est pas fusionnée. |

### Refusé

| Sujet | Raison |
| --- | --- |
| Plan d'action rédigé par l'API Anthropic | Les données trouvées ne doivent pas passer par une IA. Le plan d'action est construit par des règles écrites à l'avance et testées. Une IA pourra être essayée sur un prototype qui fonctionne, pour mesurer ce qu'elle apporte. |

### Risques acceptés

- Une case à cocher n'empêche pas un visiteur de saisir l'email d'une autre
  personne et de voir ses mots de passe. La présence d'un élève au stand est
  la seule protection.
- L'adresse et l'âge des proches sont des données de tiers qui n'ont pas
  donné leur accord (nLPD).
- L'enseignant a validé le changement de but oralement le 2026-11-16. La
  validation est à confirmer par écrit.

### Ce qui ne change pas encore

Les invariants de `ARCHITECTURE.md` (section 2) décrivent le code actuel. Ils
seront mis à jour avec le code du moteur d'enquête, dans la même pull
request. Les invariants qui restent : zéro stockage, aucun log de données
personnelles, recherche en `POST`, clés API dans `src/server/`, liste blanche
de champs dans les adaptateurs.

## T2. Modèle de données de l'enquête

Date : 2026-11-18

Le moteur d'enquête (#65) a besoin d'un vocabulaire commun : champs de la
fiche, identifiants, niveaux de confiance, constats et port `Source`. Ce
modèle est écrit dans `src/server/domain/` (issue #63), sans appel réseau et
testé. Le fonctionnement est expliqué dans
[Fonctionnement de l'enquête](guide/06-fonctionnement-de-l-enquete.md).

### Qui calcule la confiance

| Option | Avantages | Inconvénients |
| --- | --- | --- |
| La source, dans sa réponse | Chaque source juge ce qu'elle renvoie. | Une source ne voit qu'un identifiant à la fois : elle ne sait pas si un téléphone de sa fiche est déjà confirmé. Règles copiées dans chaque source. |
| **Le moteur (retenu)** | Il connaît tous les identifiants déjà confirmés. Une seule fonction testée (`assessConfidence`). | Les sources doivent renvoyer assez d'éléments pour que le moteur juge (champs et identifiants de la fiche). |

Une source renvoie des fiches (`SourceRecord`) sans niveau de confiance. Le
moteur en tire des constats (`Finding`), avec confiance et chemin.

### Rebond en chaîne

| Option | Avantages | Inconvénients |
| --- | --- | --- |
| Tout identifiant « confirmé » ou « probable » relance | Trouve le plus d'informations. | Un « probable » qui trouve un autre « probable » peut passer d'un homonyme à l'autre sans fin. |
| **Ce qu'un « probable » trouve relance seulement s'il est « confirmé » (retenu)** | Une seule étape d'incertitude dans un chemin. | Peut manquer des informations justes trouvées par deux indices faibles à la suite. |

Un `NOM` et un identifiant trouvé chez un proche ne relancent jamais de
recherche (T1).

### Pseudo rare

| Option | Avantages | Inconvénients |
| --- | --- | --- |
| Liste de prénoms et de mots courants écrite à la main | Simple. | Incomplète et arbitraire : ne couvre qu'une langue et ce que l'auteur a pensé à mettre. |
| Liste des prénoms de l'OFS | Données officielles suisses. | Ne couvre ni les mots courants ni les pseudos étrangers ; fichier à importer et à tenir à jour. |
| Modèle de Markov sur les caractères (Perito et al., 2011) | Mesure la rareté d'un pseudo de façon reconnue. | Demande un corpus d'entraînement et beaucoup de code pour un projet de quelques semaines. |
| **Règle minimale dans le domaine, nombre de sites mesuré par le moteur (retenu)** | Peu de code. Le nombre de sites qui portent le pseudo est mesuré sur les vraies réponses. | Un mot courant de 6 lettres (`thomas`) passe le premier filtre ; il dépend du second. |

Règle du domaine (`pseudo.ts`) : au moins 6 caractères et au moins une
lettre. Le moteur écarte un pseudo présent sur un nombre anormal de sites
(#65). Une liste sera ajoutée seulement si les essais sur volontaires montrent
des homonymes.

### Raccourci et suppression

- Les téléphones sont normalisés au format suisse seulement
  (`normalizeSwissPhone`). Un numéro étranger est gardé tel quel et n'est pas
  fusionné avec une autre écriture du même numéro. À remplacer par
  `libphonenumber-js` quand une source renvoie des numéros étrangers.
- `matching.ts` (règle anti-homonymes de D12) est supprimé et remplacé par
  `confidence.ts`.
- L'ancien modèle (`Exposure`, `BreachProvider`) reste en place jusqu'à ce
  que XposedOrNot soit branché sur le port `Source` (#64).

## T3. XposedOrNot sur le port Source

Date : 2026-11-18

XposedOrNot est la première source branchée sur le port `Source` (#64). Elle
montre ce que le port de T2 ne savait pas transporter.

### Détails d'une fuite

Pour chaque fuite, XposedOrNot renvoie un nom, une date, les types de données
exposées, le nombre de comptes et si la fuite est vérifiée. Le champ H1 de la
fiche demande « nom, date, types de données exposées » (`CADRAGE.md`,
section 5). Avec T2, une source ne renvoie qu'un texte par champ : le mapper
avait ces informations mais aucune place pour les ranger.

| Option | Avantages | Inconvénients |
| --- | --- | --- |
| Nom seul | Port inchangé. Le nom sert à fusionner la même fuite vue par deux sources. | Date, types et nombre de comptes perdus : moins d'informations qu'avant la migration. |
| Texte formaté (`ExampleShop (2019) : email, mot de passe`) | Port inchangé, tout est affiché. | Deux sources qui décrivent la même fuite autrement ne fusionnent plus ; l'écran ne peut pas trier ni colorer les types. |
| Détail générique pour tous les champs (`extra: Record<string, string>`) | Prévu une fois pour toutes. | Le moteur et l'écran devinent les clés ; une donnée sensible peut passer sans être déclarée : la liste blanche s'arrête au mapper. |
| **Un type de détails fermé par sorte d'événement (retenu)** | Typé et testé ; rien ne passe sans être déclaré. | Un type à ajouter pour chaque nouvelle sorte d'événement. |

Règle : un champ qui décrit un événement (une fuite, une infection) reçoit son
propre type de détails, ajouté avec la première source qui le remplit. Un
champ dont la valeur suffit (email, ville, pseudo) reste un texte. Pour H1 :
`breach` (`BreachDetails` : site concerné, année, types de données, nombre
de comptes, vérifiée). Pour H5, Hudson Rock a ajouté le sien le 2026-11-18
(#66) : `InfectionDetails` (date, système, nombre d'identifiants volés), sans
nom d'ordinateur, adresse IP, chemin ni identifiant. Les proches (J1) n'ont
pas besoin de détails : un proche est une fiche entière avec
`about: "relative"`.

Les détails ne contiennent que des métadonnées : « un mot de passe a fuité »,
jamais le mot de passe. Le contenu des fiches de fuites (H2, H3) arrivera avec
les sources payantes, comme valeurs de champs masquées.

Quand deux sources décrivent la même fuite, `mergeFindings` garde l'union des
types de données, le premier site, la première année et le premier nombre de
comptes connus, et « vérifiée » si une des sources le dit.

Limite acceptée : la même fuite sous deux noms (`Pandabuy` et
`PandaBuy 2024`) donne deux lignes. Le problème n'apparaîtra qu'avec une
deuxième source de fuites.

### Fin des modes et du fichier d'environnement

- `APP_MODE`, `SURFACE_PROVIDERS` et `DEEP_PROVIDERS` sont supprimés (T1
  remplace D10). Le registre est une seule liste de sources. Une source qui a
  besoin d'une clé y est ajoutée seulement si la clé est configurée ; sans
  clé, elle est sautée.
- `env.ts` est supprimé : sans `APP_MODE`, il ne validait plus rien. Il sera
  recréé avec la première clé d'API (#66), avec la même règle : seuls les noms
  des variables invalides apparaissent dans l'erreur. Recréé le 2026-11-18
  avec `GITHUB_TOKEN`, optionnel ; les clés vivent dans `.env.local`.
- `/api/search` interroge, pour chaque identifiant saisi, les sources qui
  acceptent son type, et renvoie leurs fiches, sans rebond. Le moteur (#65)
  ajoutera les rebonds dans le même service.
- L'ancien modèle (`BreachProvider`, `Exposure`, `QueryKind`, `PersonRecord`)
  est supprimé.

## T4. Moteur d'enquête

Date : 2026-11-18

Le moteur (#65) enchaîne les recherches : il prend un identifiant dans la
file, interroge les sources, calcule la confiance de chaque fiche (T2), crée
les constats et relance les nouveaux identifiants fiables. Six points de
conception ont été tranchés avant de coder.

### Indices cohérents

| Option | Avantages | Inconvénients |
| --- | --- | --- |
| **Valeurs texte (retenu)** | Simple et testable : même valeur normalisée qu'un constat confirmé sur A1 (nom), A2 (date de naissance) ou C1 (ville). | Une ville est partagée par beaucoup de gens : un indice seul reste faible, d'où le niveau « possible » pour un nom. |
| Texte et photo | Une même photo est un indice fort. | Une même photo sous deux adresses ne se reconnaît pas sans comparer les images. |
| Ville seulement | Le plus simple. | Indice trop faible. |

Chaque champ qui correspond compte pour un indice. La photo (A5) pourra être
ajoutée avec une source qui donne une empreinte comparable (Gravatar).

### Rattachement à un identifiant confirmé

Le moteur compare seulement les identifiants de la fiche (clé `TYPE:valeur`)
avec les `EMAIL`, `TEL` et `PROFIL` déjà confirmés. Règle pour les mappers :
tout email, téléphone ou profil présent dans une fiche est aussi mis dans
`identifiers`. Un seul endroit à regarder, au lieu de deux qui disent la même
chose.

### Pseudo présent sur un nombre anormal de sites

| Option | Avantages | Inconvénients |
| --- | --- | --- |
| Nombre fixe de profils | Simple. | Dépend du nombre de sites testés par la source : 20 profils sur 600 sites n'a pas le même sens que 20 sur 30. |
| **Part des sites testés (retenu)** | S'adapte à la taille de la liste de sites de la source. | La source doit dire combien de sites elle teste. |
| Reporter à la première source de pseudos | Moins de code dans #65. | La règle de T2 reste sans effet. |

Une source de pseudos déclare `sitesChecked`, le nombre de sites de sa liste.
Pour une recherche par pseudo, le moteur divise le nombre de fiches renvoyées
par ce nombre. Au-delà d'une part maximale, le pseudo n'est pas rare pour ces
fiches. La valeur de départ est fixée dans le code et ajustée lors des essais
avec la première source de pseudos (#66, #68).

### Durée

Chaque appel à une source a 8 secondes. L'enquête n'a pas de limite de durée
totale (`CADRAGE.md`, section 7) : elle s'arrête quand la file est vide, ou
quand le visiteur quitte la page, car la requête est alors annulée.

### Affichage en direct

| Option | Avantages | Inconvénients |
| --- | --- | --- |
| **Événements envoyés au fur et à mesure (retenu)** | Le visiteur voit la fiche se remplir pendant l'enquête et n'attend pas devant un écran vide. Le moteur se teste en lisant ses événements, sans réseau. | La route envoie un flux au lieu d'une seule réponse. |
| Une seule réponse à la fin | Plus simple aujourd'hui. | Le moteur et la route seraient refaits avec l'interface. |

Le moteur est un générateur asynchrone qui émet des événements : nouveau
constat, nouvel identifiant relancé, source en échec, fin. `/api/search`
envoie une ligne JSON par événement (NDJSON). Seuls les constats « confirmé »
et « probable » sont envoyés en détail ; les autres sont comptés, et le total
est envoyé à la fin (invariant des homonymes).

### Quota atteint

| Option | Avantages | Inconvénients |
| --- | --- | --- |
| **Erreur dédiée (retenu)** | Une source à quota épuisé n'est plus appelée pour le reste de l'enquête, et l'écran dit pourquoi. | Une classe d'erreur de plus dans le domaine. |
| Même traitement qu'une panne | Plus simple. | La source est rappelée à chaque identifiant et l'écran ne distingue pas les deux cas. |

Sur une réponse HTTP 429, le client d'une source lève `SourceQuotaError`. Le
moteur saute alors cette source jusqu'à la fin de l'enquête. Une panne
ordinaire ne saute que l'appel en cours.

## T5. Recherche web

Date : 2026-11-18

Mise à jour par T11 (2026-11-25) : pseudo et nom complété acceptés, dorks,
au plus 8 recherches par enquête, puis 10 (2026-11-27, environ 100 visiteurs attendus), puis 12
(2026-12-08). Codé le 2026-11-27 : la source garde
`EMAIL` et `TEL` pour `investigate` et gagne une méthode `dork` (T6, T11).

Les grands réseaux (LinkedIn, Instagram, TikTok) n'ont plus d'API publique :
un moteur de recherche est le seul moyen gratuit de trouver les pages qui
citent un identifiant (I1). Les API de chaque plateforme (GitLab, Codeberg,
Minecraft…) ne sont pas codées : trop de sources à écrire pour des profils
qui ne concernent qu'une partie des visiteurs.

| Option | Avantages | Inconvénients |
| --- | --- | --- |
| **Tavily (retenu)** | 1000 crédits gratuits par mois, sans carte bancaire. Recherche de la valeur exacte (`exact_match`). | 1000 recherches par mois pour environ 100 visiteurs : 10 par visiteur au plus. |
| Brave Search API | Index propre, environ 1000 requêtes par mois avec le crédit offert. | Carte bancaire exigée même pour l'offre gratuite : risque de débit avant l'acceptation du budget (T1). |

Règles :

- La source accepte `EMAIL` et `TEL` seulement. Une page trouvée par un
  pseudo n'a aucun champ à comparer : le moteur la classerait « possible » et
  la compterait sans l'afficher, pour un crédit dépensé.
- Au plus 12 recherches au premier tour et 2 au deuxième depuis T31
  (`maxCallsPerInvestigation` vaut 12, compté par le moteur), partagées entre
  l'email, le téléphone et les dorks : 14 par enquête au plus. Avant T31 :
  10 au premier tour, 12 par enquête. Avec 6, un
  pseudo qui faisait trouver d'autres emails privait les derniers dorks
  (presse, PDF) de recherches lors du premier essai réel. Avec 8 (2026-12-08,
  essai sur le PC de l'école avec Maigret), le dork PDF, le dernier, sautait
  dès que la ville et l'employeur étaient trouvés : l'email et le téléphone
  prennent 2 recherches, et chaque valeur trouvée ajoute un dork avant les
  autres. Le quota gratuit de 1000 crédits par mois suffit alors pour environ
  80 enquêtes complètes ; l'offre étudiante de Tavily est à demander si plus
  de visiteurs sont attendus. Les identifiants
  saisis passent en premier, car la file les traite d'abord ; les dorks
  reçoivent le reste, une fois la file vide.
- Une page n'est gardée que si son titre ou son extrait contient vraiment
  l'identifiant. Seuls l'adresse et le titre sont gardés (`PageDetails`),
  jamais le texte de la page, qui peut citer d'autres personnes.
  Pour un téléphone, une page dont l'extrait contient plus de 5 numéros est
  un annuaire et est écartée (T25).
- Les codes 432 et 433 de Tavily (limite du plan atteinte) comptent comme un
  quota atteint (T4).
- Le quota de janvier est réservé aux portes ouvertes : les tests utilisent des
  fixtures, les essais avec `/dev` restent rares.

## T6. Recherche web ciblée par le nom

Date : 2026-11-18

Mise à jour par T11 (2026-11-25) : la recherche ciblée fait partie des dorks
et cherche d'abord en Suisse romande.

Statut : codée avec les dorks (T11, issues #80 et #86). Les règles ci-dessous
sont appliquées, sauf la précision sur le niveau : un dork « nom et valeur
confirmée » donne « probable » sans passer par le calcul de confiance, car une
page n'a aucun identifiant à relier ni à comparer.

Une recherche par le nom seul ne donne que des homonymes : avec T2, chaque
page serait « homonyme probable », comptée sans être affichée, pour un crédit
dépensé. Tavily ne cherche donc pas le nom seul (T5). En revanche, le nom
complété par une information déjà confirmée (`"Léa Martin" "Neuchâtel"`,
`"Léa Martin" "CPNE"`) trouve des pages sur la personne : presse, résultats
sportifs, listes de membres, profil LinkedIn. Ce sont les champs les plus
vides de la fiche (C, D, E, G).

| Option | Avantages | Inconvénients |
| --- | --- | --- |
| Ne pas chercher le nom | Aucun risque d'homonyme, aucun crédit dépensé. | Lieux, formation, travail et activités restent vides. |
| Nom seul, total affiché | Message de sensibilisation (« votre nom apparaît sur 40 pages »). | Un crédit pour un chiffre qui mélange le visiteur et ses homonymes. |
| **Nom et information confirmée (retenu)** | Peu d'homonymes ; remplit C, D, E, G. | Change une règle de T2 ; ne marche que si une ville, une école ou un employeur est déjà confirmé. |

Règles à appliquer :

- La recherche ciblée part du nom saisi et d'une valeur confirmée : ville (C1),
  école (D1), employeur (E1) ou organisation (`ORGA`). Les filtres de domaines
  de `SOURCES.md` (section 4) sont repris : presse, sport et clubs, LinkedIn.
- Exception à T2 : une page trouvée ainsi est affichée, au niveau
  « probable », seulement si son titre ou son extrait contient le nom **et**
  la valeur confirmée. Sinon, elle est comptée comme avant.
- Elle ne relance jamais de recherche : un `NOM` ne sert jamais de rebond (T1).
- Elle partage le plafond de recherches web de T5 ; l'email et le téléphone
  passent d'abord. Le plafond pourra être revu après la mesure du quota.

Précisé en codant : le moteur appelle la méthode `dork` de la source une fois
la file vide, avec le nom saisi et les valeurs confirmées sur le visiteur. Le
port `Source` ne reçoit donc toujours qu'un identifiant par appel. Pour les
dorks 2 et 3, la plus courte des valeurs confirmées est utilisée.

## T7. Pseudo vérifié sur une liste de sites

Date : 2026-11-18

WhatsMyName vérifie si un compte porte un pseudo sur des centaines de sites,
avec une seule source pilotée par un fichier de données, au lieu d'une source
par plateforme (T5).

### Affichage des comptes trouvés

Un compte trouvé ainsi n'a que son adresse : aucun champ à comparer, donc
aucun indice cohérent. Avec T2, il serait « possible », compté sans être
affiché.

| Option | Avantages | Inconvénients |
| --- | --- | --- |
| Garder T2, total seulement | Aucun homonyme affiché. | « Ton pseudo existe sur 23 sites », sans la liste : peu parlant. |
| **Exception à T2 pour un pseudo sûr (retenu)** | Le visiteur voit les comptes qui portent son pseudo. | Un compte d'un homonyme qui a le même pseudo rare peut s'afficher, marqué « probable ». |
| Ne pas faire WhatsMyName | Aucun risque. | Plus de recherche de pseudo sur de nombreux sites. |

Exception : un compte trouvé par une source qui vérifie une liste de sites
(elle déclare `sitesChecked`) est « probable » si le pseudo cherché est
confirmé, rare et pas courant (présent sur au plus 10 % des sites, T4). Ces
comptes ne relancent pas de recherche : la source ne renvoie pas leurs
adresses comme identifiants. Remplacé par T9.

### Liste de sites

WhatsMyName est archivé depuis le 2026-11-09. Une copie figée du fichier
`wmn-data.json` est gardée dans le dépôt, sous sa licence (CC BY-SA 4.0,
Micah Hoffman et contributeurs). Sur 691 sites, 569 sont gardés : sans les
sites pour adultes (catégorie NSFW, interdits pour des portes ouvertes), sans
les sites derrière une protection anti-robot (résultat peu fiable) et sans
ceux qui demandent un `POST`. Disqus est aussi retiré : son adresse de
vérification contient la clé d'API d'un tiers, que gitleaks a détectée et que
nous ne republions pas.

Un compte est « trouvé » seulement si le code HTTP **et** le texte attendus
sont présents. Une réponse différente, une erreur ou un délai dépassé donnent
« inconnu », jamais « trouvé ». Les redirections ne sont pas suivies : pour
certains sites, elles font partie de la preuve.

### Durée

| Option | Avantages | Inconvénients |
| --- | --- | --- |
| **Délai propre à la source (retenu)** | Les 569 sites sont vérifiés ; le seuil « pseudo courant » reste juste. | L'enquête attend la source plus longtemps que 8 secondes. |
| Résultat partiel en 8 secondes | Port inchangé, plus rapide. | Une partie des sites n'est jamais vérifiée et la part des sites devient fausse. |

Une source peut déclarer `callTimeoutMs` pour remplacer les 8 secondes de T4.
WhatsMyName : 25 secondes au total, 30 requêtes à la fois, 5 secondes par
site. Depuis T25, la source s'arrête d'elle-même à 20 secondes et
rend les comptes déjà trouvés.

Le pseudo est envoyé aux 569 sites : ils feront partie de la liste des
services qui ont reçu les données du visiteur (`CADRAGE.md`, section 8).

## T8. Saisie par un formulaire

Date : 2026-11-25

Le visiteur remplit un champ par type d'information (issue #48). La barre
unique du prototype d'Enzo (#13), où l'application devine le type de chaque
valeur, a été étudiée puis écartée.

| Option | Avantages | Inconvénients |
| --- | --- | --- |
| Barre unique | Le visiteur tape comme il veut. | Un mot seul (`neuchatel`, `tiago`, `saltykeed`) peut être une localité, un prénom ou un pseudo : il faut deviner, puis faire confirmer. Une erreur envoie une localité ou un prénom comme pseudo vers 569 sites (T7). |
| **Formulaire, un champ par type (retenu)** | Le type est connu sans deviner ; chaque champ est validé seul. | Plus long à remplir qu'un seul champ. |

Champs : email, téléphone suisse, pseudo, prénom et nom. Tous sont
facultatifs, au moins un est requis ; le prénom et le nom vont ensemble. Le
serveur valide chaque valeur avec `searchRequestSchema`. Aujourd'hui, seule la
console `/dev` a ces champs ; le formulaire du visiteur est fait dans #31.

Le pseudo est ajouté à la requête : il devient un identifiant `PSEUDO`. Il est
normalisé par `normalizePseudo` : sans le `@` du début, en minuscules, de 1 à
40 caractères parmi les lettres sans accent, les chiffres, le point, le tiret
et le trait bas, avec au moins une lettre ou un chiffre. Le pseudo est placé
dans l'adresse des 569 sites de WhatsMyName : une valeur comme `..` pointerait
vers une autre page, et un email tapé dans le mauvais champ partirait comme
pseudo. La même règle s'applique aux pseudos renvoyés par les sources
(`normalizeIdentifier`) : un pseudo qui ne la respecte pas n'est pas relancé.

### Hors de cette décision

- Localité et date de naissance : aucune source ni règle ne les utilise
  encore. Les champs viendront avec la règle anti-homonymes.
- Une seule valeur par champ.
- Pas de numéro étranger : le téléphone reste suisse (raccourci de
  `identifier.ts`).

## T9. Comptes à confirmer par le visiteur

Date : 2026-11-25

Un test avec de vrais pseudos (9 caractères) a montré que la règle de T7 ne
suffit pas : un pseudo rare peut être pris par une autre personne sur un site
précis. Sur deux pseudos testés, la plupart des comptes trouvés par
WhatsMyName n'étaient pas ceux de la personne, et ils auraient été affichés
comme « probables ». La rareté du pseudo ne dit rien sur un compte en
particulier, et WhatsMyName ne donne que l'adresse du compte, sans champ à
comparer.

Le visiteur est présent : lui seul sait si un compte est à lui. Il confirme
seulement ce qui est ambigu, à la fin de l'enquête.

### Niveau « à confirmer »

| Option | Avantages | Inconvénients |
| --- | --- | --- |
| **Nouveau niveau « à confirmer » (retenu)** | La règle reste dans le moteur, testée avec le domaine ; le niveau dit ce qu'il veut dire. | Un niveau de plus à gérer dans le domaine, l'affichage et la documentation. |
| Garder les niveaux, drapeau sur « possible » | Moins de changements dans le domaine. | « Possible » mélangerait ce qui est caché et ce qui est montré pour confirmation. |
| Tri dans le navigateur | Le moteur change peu. | La règle de confiance sort du domaine, contrairement à T2. |

Le niveau « à confirmer » se place entre « probable » et « possible ». Une
fiche trouvée par un `PSEUDO` confirmé, rare et pas courant (T4), sans aucun
indice cohérent, par une source qui vérifie une liste de sites, est « à
confirmer ». Cela remplace l'exception de T7 : un
compte trouvé par une source qui vérifie une liste de sites n'est plus
« probable » du seul fait de la rareté du pseudo.

| Fiche trouvée par un `PSEUDO` | Avant (T7) | Après |
| --- | --- | --- |
| Rare, pas courant, avec un indice cohérent | Probable | Probable |
| Rare, pas courant, sans indice, source à liste de sites | Probable | À confirmer |
| Rare, pas courant, sans indice, autre source | Possible | Possible |
| Pas rare, ou courant | Possible | Possible |

Un pseudo court ou courant reste « possible » (total seulement) : il
donnerait des dizaines de comptes d'autres personnes à trier.

Seule une source à liste de sites donne des fiches « à confirmer » : une telle
fiche ne contient que l'adresse du compte. Une autre source interrogée par
pseudo (GitHub, Hudson Rock) renvoie un profil complet : nom, email, ville,
données d'un infostealer. Pour un inconnu, ces données ne sont jamais
affichées, même pour une confirmation : la fiche reste « possible ».

Une fiche « à confirmer » est envoyée au navigateur, mais elle ne fait pas
partie de la fiche de vie, ne compte pas dans le taux de remplissage (#28) et
ne relance pas de recherche. Elle est montrée au visiteur à la fin de
l'enquête : « Ces comptes portent ton pseudo. Lesquels sont à toi ? ».
Ces comptes peuvent être ceux d'autres personnes : ils sont affichés
seulement pour la confirmation, avec l'élève présent, et effacés à la fin
comme le reste.

### Deuxième tour

| Option | Avantages | Inconvénients |
| --- | --- | --- |
| Réponse pendant l'enquête | Plus vivant : un « oui » relance tout de suite. | L'écran bouge pendant que le visiteur réfléchit ; le flux du moteur ne va que dans un sens. |
| **Réponse à la fin, puis deuxième tour (retenu)** | Le moteur reste un flux simple ; chaque tour est une requête normale. | Le visiteur attend la fin pour répondre. |

Le visiteur coche ses comptes, puis « Continuer l'enquête » envoie une
nouvelle requête à `/api/search`. Le serveur ne garde rien entre deux
requêtes : le navigateur envoie la saisie de départ, les comptes confirmés et
la liste des identifiants déjà cherchés. Le moteur traite les comptes
confirmés comme une saisie (confiance « confirmé ») et ne recherche pas ce qui
l'a déjà été : les 569 sites de WhatsMyName et le quota de Tavily ne sont pas
utilisés une deuxième fois pour la même valeur. Le serveur valide ces listes
avec un schéma zod, avec un nombre maximum d'éléments. Comme pour la saisie,
le visiteur certifie que les comptes cochés sont à lui.

Un compte décoché est retiré de l'écran. Un compte sans réponse n'entre pas
dans la fiche.

Limite connue : au deuxième tour, le moteur ne connaît comme confirmés que la
saisie et les comptes cochés. Ce que le premier tour a confirmé (un email ou
un profil trouvé, un nom ou une ville) n'est envoyé que comme « déjà
cherché ». Une fiche du deuxième tour qui contient une de ces valeurs n'est
donc pas reconnue comme confirmée. Sans effet tant qu'aucune source
n'accepte `PROFIL` (le deuxième tour ne cherche rien) ; à régler avec la
partie 3. Réglée par T10.

### Ordre du travail

1. Mode « enquête complète » dans `/dev` : la console appelle `/api/search`
   et affiche les événements (rebonds, niveaux de confiance). Sans lui, ni les
   rebonds actuels ni cette décision ne peuvent être testés.
2. Niveau « à confirmer » et deuxième tour (cette décision).
3. Source qui lit la page d'un profil (nom affiché, photo, liens de la bio),
   première source qui accepte `PROFIL` : elle affiche la photo sur les
   comptes à confirmer et fait les rebonds à partir des comptes confirmés.
   Elle remet en cause « la page du profil n'est jamais lue » (T7) et aura sa
   propre décision.

Jusqu'à la partie 3, un compte confirmé ne relance rien : aucune source
n'accepte encore `PROFIL`.

## T10. Lecture des pages de profil

Date : 2026-11-25

Partie 3 de T9. Un compte trouvé par pseudo n'avait que son adresse : le
visiteur devait le reconnaître sans rien voir, et un compte confirmé ne
relançait rien, aucune source n'acceptant `PROFIL`. La plupart des sites
publient dans leur page des balises standard pour les aperçus de liens :
`og:title` (nom affiché), `og:image` (photo), `og:description` (bio). Elles se
lisent de la même façon sur tous les sites. Cette décision remplace, dans T7,
« la page du profil n'est jamais lue » : seules ces trois balises sont lues.

### Où lire les balises

| Option | Avantages | Inconvénients |
| --- | --- | --- |
| **Dans la page que WhatsMyName télécharge déjà, plus une source pour les comptes confirmés (retenu)** | Aucune requête de plus au premier tour ; le nom arrive avec la fiche, au moment où le moteur compare les indices. | Rien pour les sites que WhatsMyName vérifie par une API JSON, sauf une réponse oEmbed (nom seulement). |
| Seulement une source « page de profil » | Un seul endroit qui lit les pages. | Il faudrait relancer les comptes « à confirmer » (contraire à T9), deux requêtes vers le même site, et le nom arriverait après le classement. |
| Une API par plateforme | Données plus riches. | Écartée le 2026-11-18 : trop lourd, trop spécifique à certains publics. |

Un module partagé lit les trois balises dans une page HTML. Les valeurs sont
nettoyées (entités HTML décodées, espaces réduits) et tronquées : 200
caractères pour le nom, 500 pour la bio. La photo est gardée seulement si
c'est une adresse `https` dont le domaine est un nom (ni adresse IP, ni
`localhost`) ; une adresse relative ou sans protocole est complétée avec
l'adresse de la page. Le résultat passe par un schéma zod. Le champ A1 garde
le nom, pas le titre entier de la page : la partie avant la première
parenthèse ou le premier séparateur (` | `, ` • `, ` · `, ` - `, ` — `), pour
que « Léa Martin (@lmartin_06) • Instagram » devienne « Léa Martin ».

### Premier tour : WhatsMyName

Quand un compte est trouvé et que la réponse est une page HTML, la fiche du
compte reçoit, en plus de son adresse (F2) : le nom affiché (A1) et la photo
(A5). La bio n'est pas un champ de la fiche (`CADRAGE.md`, section 5) : elle
n'est pas gardée au premier tour. Le moteur compare le nom avec le nom saisi
par le visiteur.

Certains sites sont vérifiés par leur API oEmbed (oembed.com), qui répond en
JSON et sans balise `og:`. C'est le cas de TikTok : sa page de profil est
construite dans le navigateur et ne publie aucune balise `og:` (vérifié le
2026-11-25 sur un compte public). Pour une réponse oEmbed, le nom affiché est
lu dans `author_name` et la photo dans `thumbnail_url`, avec les mêmes règles
que les balises. TikTok donne ainsi le nom dès le premier tour, mais pas de
photo.

### Nom affiché comme indice

| Option | Avantages | Inconvénients |
| --- | --- | --- |
| **Le nom affiché est un indice cohérent (retenu)** | Un compte au bon nom est affiché sans question : moins de clics pour le visiteur. | Un homonyme qui a le même pseudo et le même nom passerait, ce qui est rare. |
| Le nom aide seulement le visiteur | Aucun risque d'erreur automatique. | Tous les comptes passent par la confirmation. |

Un nom affiché correspond au nom confirmé quand chaque mot du nom confirmé
(prénom et nom) apparaît comme un mot entier dans le nom affiché, sans tenir
compte des majuscules ni des accents. « Léa Martin (@lmartin_06) •
Instagram » correspond à « Lea Martin » ; « Léa Martinez » ne correspond pas.
La règle vaut pour tout champ A1 comparé par le moteur, pas seulement pour
WhatsMyName. Un nom qui ne correspond pas ne fait rien baisser : beaucoup de
profils affichent un pseudo, le compte reste « à confirmer ».

La carte « c'est toi ? » montre le nom affiché et la photo du compte. Ce
peuvent être ceux d'une autre personne : comme l'adresse (T9), ils sont
affichés seulement pour la confirmation, avec l'élève présent, et effacés à
la fin. La photo est chargée directement par le navigateur depuis le site,
sans envoyer l'adresse de la page (`referrerPolicy="no-referrer"`).

### Deuxième tour : source « page de profil »

Nouvelle source, qui accepte `PROFIL`. Pour un compte confirmé, elle ouvre la
page du profil et lit les mêmes balises. Dans la bio, elle cherche les
adresses `http` ou `https` et les emails : ils deviennent des identifiants
(`PROFIL`, `EMAIL`). Ils sont « probable » et non « confirmé » : une bio cite
souvent une autre personne (l'email d'une agence, le compte d'un ami), et le
visiteur n'a confirmé que le compte, pas ce qui est écrit dedans. Le moteur
plafonne à « probable » tout ce qui vient d'un enregistrement marqué
`mentioned` ; ce que ces identifiants trouvent est au mieux « probable »
aussi, et ils relancent une seule fois (T2).

La source n'ouvre que des adresses dont le domaine est dans la liste des
sites de WhatsMyName. Sans cette liste, le navigateur pourrait faire ouvrir au
serveur n'importe quelle adresse, y compris une machine du réseau de l'école
(attaque SSRF). Un domaine de la liste peut pourtant pointer vers une adresse
privée, ou un site à sous-domaine par compte (`{compte}.exemple.ch`) en
donner une : avant chaque appel, le nom est résolu et la source refuse si une
seule des adresses obtenues est locale, privée, de lien local, de réseau
partagé (CGNAT) ou une adresse IPv4 enveloppée dans une adresse IPv6. Un nom
écrit comme une adresse IP, un port ou des identifiants dans l'adresse sont
refusés. Limite connue : le nom est résolu une fois par la source et une
fois par `fetch`, donc un changement de réponse DNS entre les deux
(DNS rebinding) reste possible ; l'éviter demande de fixer l'adresse avec un
`dispatcher` undici propre, à faire si la source est un jour exposée à un DNS
hostile. L'adresse `http` reste permise : certains sites de la liste n'ont pas
de `https`.

Les redirections sont suivies à la main, trois au plus (barre oblique finale,
passage de `http` à `https`, ajout de `www`). Chaque étape repasse toutes les
vérifications ci-dessus ; si l'une échoue, ou à la quatrième redirection, la
source ne donne rien. La page est lue sur 512 Ko au plus. Délai : 8 secondes
(T4) pour l'ensemble.

Les rebonds depuis la bio restent modestes : `og:description` donne le texte
de la bio, pas toujours ses liens.

### Deuxième tour : ce que le premier a confirmé

Limite de T9 réglée : chaque identifiant déjà cherché peut être marqué
« confirmé » par le navigateur (confiance reçue dans l'événement `lead`).
Le moteur les ajoute aux identifiants confirmés sans les rechercher : une
fiche du deuxième tour qui contient un email trouvé et confirmé au premier
tour est reconnue comme confirmée.

### Hors de cette décision

- Comparer les photos entre elles (même photo sur deux comptes) : plus tard.
- Une requête de plus vers la page du profil pour les sites que WhatsMyName
  vérifie par une API JSON : plus tard, si les essais montrent que trop de
  cartes n'ont pas de photo.
- Lire autre chose que les trois balises (liste d'abonnés, publications).
- Lire les données propres à un site dans sa page (le bloc JSON de TikTok
  contient le nom et la photo) : écarté pour l'instant, ce serait du code par
  plateforme, qui casse quand le site change sa page.
- Se faire passer pour le robot d'aperçu de liens d'un autre service pour
  obtenir les balises : écarté, ce n'est pas acceptable.

## T11. Direction de travail jusqu'aux portes ouvertes

Date : 2026-11-25

Le but ne change pas (T1) : une fiche de vie du visiteur, construite avec tout
ce qui est en libre accès sur internet. Les essais du 2026-11-25 ont montré
que l'outil trouve encore trop peu : beaucoup de champs de la fiche n'ont
aucune source, Instagram et Facebook ne répondent pas sans connexion, et les
comptes d'homonymes brouillent les résultats. Cette décision fixe comment
avancer jusqu'au 2027-01-15. Elle a été prise par une série de questions et
de réponses entre les élèves et l'assistant.

### Critère de réussite

Remplacé par T20.

| Mesure | Seuil |
| --- | --- |
| Champs de la fiche remplis (confirmé ou probable), en moyenne sur le panel | Au moins 25 % des 30 champs |
| Ville de résidence (C1) trouvée | Pour au moins la moitié du panel |

Le seuil est revu après la première mesure. Le panel compte pour l'instant
Tiago et Enzo. Les résultats sont notés dans `MESURES.md` : seulement des
nombres, jamais les données trouvées.

### Taux de remplissage

Le taux se calcule sur les 30 champs de la fiche, pas seulement sur ceux que
nos sources savent remplir : il montre ce qui reste à trouver et ne change pas
quand une source est ajoutée. Un champ compte s'il a au moins un constat
« confirmé » ou « probable » ; l'écran distingue les deux. Les niveaux « à
confirmer », « possible » et « homonyme probable » ne comptent pas. Un taux
global et un taux par catégorie (A à J) sont affichés, dans l'ordre de la
fiche. Le taux mesure une exposition : un taux élevé n'est pas un bon
résultat pour le visiteur.

### Cadre

La limite légale reste stricte (`CADRAGE.md`, section 6.4) : pas de connexion
à un compte, pas de contournement de protection, respect des conditions des
sites. Si les résultats restent faibles, l'outil gagne en puissance en
ajoutant des sources et des façons de chercher, jamais en sortant de ce
cadre. Le visiteur ne donne pas sa localité : l'outil doit la trouver. Aucun
budget n'est demandé pour l'instant ; il le sera seulement si les mesures du
panel le justifient.

### Sources à ajouter

| Ordre | Source | Champs | Condition |
| --- | --- | --- | --- |
| 1 | API de search.ch (annuaire) : recherche inversée par téléphone, puis recherche par nom | C1, B3 | Clé gratuite ; usage aux portes ouvertes à confirmer par écrit auprès de search.ch |
| 2 | Dorks envoyés par Tavily | G1, D1, C3, G3, E1, comptes Instagram, Facebook, TikTok, LinkedIn (F2) | Codés le 2026-11-27 (règles de T5 et T6 élargies), opérateurs à vérifier en réel |
| 3 | API Zefix (registre du commerce) | E2 | Seulement si le panel montre des employeurs trouvés ; accès à demander par email |
| 4 | Brave Search API | Comme les dorks | Seulement si un budget est accordé (carte bancaire exigée) |

Le panel est mesuré après chaque étape.

Conditions de search.ch à respecter : citer la source (Swisscom Directories
AG), ne rien garder après l'enquête, pas de requêtes en masse, clé gardée
côté serveur. Pour une adresse, la recherche inversée par le téléphone saisi
passe d'abord : elle relie l'adresse au visiteur. La recherche par nom vient
ensuite : s'il y a au plus 3 personnes de ce nom, chacune devient une carte
« à confirmer » (T9) ; au-delà, seul le nombre est affiché.

Écartés : copier les pages de local.ch, de search.ch ou de moneyhouse
(interdit par leurs conditions), les API d'adresses de La Poste (elles
vérifient une adresse, elles ne trouvent pas celle d'une personne), envoyer
des requêtes automatiques à Google (interdit par ses conditions). Aucune
source légale ne donne la date de naissance : l'année de naissance n'apparaît
qu'indirectement, par exemple dans des listes de résultats sportifs.

### Dorks

Un dork est une requête qui utilise les opérateurs d'un moteur de recherche
(`site:`, `filetype:`, `intitle:`). Les dorks sont envoyés par Tavily, jamais
à Google directement. Ils sont écrits à l'avance dans le code, chacun avec son
test ; aucune requête n'est construite librement. Chaque dork combine deux
informations, pour qu'un résultat puisse être relié au visiteur : le nom et
une valeur confirmée (T6), ou le pseudo et une plateforme. Exemples :

- `"lmartin_06" site:instagram.com OR site:tiktok.com OR site:facebook.com`
- `"Léa Martin" club OR résultats OR classement`
- `"Léa Martin" filetype:pdf`
- `"Léa Martin" site:linkedin.com/in`

Les recherches visent d'abord la Suisse romande (pays Suisse, noms des
cantons romands), puis toute la Suisse si elles ne donnent rien, avec au plus
une relance élargie par requête. Au plus 10 recherches par enquête (8 au
premier tour, 2 au deuxième) : l'offre gratuite de Tavily (environ 1000
crédits par mois) suffit pour les environ 100 visiteurs attendus. Les mesures du panel disent quels dorks gardent leur place.

Dorks en place (2026-11-27), dans l'ordre d'envoi :

| N° | Genre | Requête | Remplit |
| --- | --- | --- | --- |
| 1 | `value` | `"{nom}" "{C1}"` | I1 |
| 2 | `value` | `"{nom}" "{E1}"` | E1 |
| 3 | `value` | `"{nom}" "{D1}"` ou `"{nom}" "{ORGA}"` | D1 |
| 4 | `pseudo` | `"{pseudo}" site:instagram.com OR site:tiktok.com OR site:facebook.com` | F2 |
| 5 | `keyword` | `"{nom}" site:linkedin.com/in` | F2 |
| 6 | `keyword` | `"{nom}" club OR résultats OR classement` | G1 |
| 7 | `keyword` | `"{nom}"`, filtré sur les domaines de presse (`include_domains`) | G3 |
| 8 | `keyword` | `"{nom}" filetype:pdf` | I3 |

Les dorks 4 et 6 sont modifiés par T27 : sept plateformes pour le pseudo,
sites de résultats suisses pour le sport.

Le genre décide du niveau, sans calcul de confiance : `value` donne
« probable » ; `pseudo` donne « probable » si le pseudo est rare et pas
courant, sinon une carte « à confirmer » ; `keyword` donne des cartes « à
confirmer », trois au plus, les suivantes étant comptées « possible ». Une
page n'est gardée que si son titre ou son extrait contient le nom, ses mots
côte à côte (prénom puis nom, ou l'inverse), et la deuxième information. Le
premier essai réel (2026-11-27) a gardé un PDF qui listait le prénom chez une
personne et le nom chez une autre : des mots éparpillés ne suffisent plus
(`nameSideBySide`), et depuis T28 dans un seul morceau du texte, entre
deux signes de ponctuation. Au deuxième tour, seuls les
dorks `value` partent. Un quota atteint au milieu des dorks garde les pages
déjà trouvées.

Premier essai réel (2026-11-27, panel) : `site:` fonctionne (un profil
LinkedIn trouvé), `filetype:pdf` aussi (un PDF trouvé), avec `exact_match` et
`country`. Les dorks de club et de presse n'ont rien donné pour le panel ;
cela ne dit pas encore si `include_domains` fonctionne.

### WhatsMyName

Instagram et Facebook sont retirés de la liste : Instagram répond « absent »
même pour son compte officiel, Facebook renvoie vers sa page de connexion.
Ils faussaient le seuil des pseudos courants. Les autres grands réseaux
(Threads, Snapchat, X, YouTube, Pinterest, Telegram) sont vérifiés avec un
compte public connu de la liste ; ceux qui ne répondent plus correctement sont
retirés, avec la raison notée dans T7.

### Plan d'action

Une règle par type de constat, classée par urgence :

| Urgence | Constats |
| --- | --- |
| Urgent | Mot de passe exposé (H3), ordinateur infecté (H5) |
| Important | Fuites (H1), téléphone ou adresse publics (B2, B3) |
| À revoir | Comptes trouvés (F2), pages qui citent la personne (I1) |

Le plan se termine par « Ce qu'un attaquant pourrait faire de plus » : les
techniques de `CADRAGE.md`, section 6.4, expliquées sans être exécutées.

### Planning

Remplacé par T20.

| Période | Travail |
| --- | --- |
| Jusqu'au 2026-12-02 | Plan d'action et taux de remplissage (#28), puis search.ch |
| 2026-12-02 au 2026-12-09 | Dorks Tavily, première mesure du panel |
| 2026-12-09 au 2026-12-23 | Interface (#30, #31), effacement (#32) ; l'interface commence au plus tard le 2026-12-09 |
| Jusqu'au 2027-01-06 | Docker et mode kiosque (#33) |
| 2027-01-06 au 2027-01-14 | Tests, répétition générale, profil de démonstration s'il reste du temps |

Le profil de démonstration est montré avant que le visiteur essaie. Il est
construit avec des traces publiques créées par les élèves pour un persona
fictif, avec l'enregistrement d'une enquête en secours si le réseau tombe.
Aucune donnée réelle d'un élève n'est montrée.

## T12. Taux de remplissage et plan d'action calculés dans le navigateur

Date : 2026-11-25

Issue #28. T11 fixe le contenu : taux sur les 30 champs (confirmé et
probable), global et par catégorie, plan d'action classé par urgence, et
« Ce qu'un attaquant pourrait faire de plus ». Reste à choisir où le calcul
est fait, alors qu'une enquête peut avoir deux tours (T9) et que le moteur ne
voit qu'un tour à la fois.

| Option | Avantages | Inconvénients |
| --- | --- | --- |
| **Fonction pure appelée par le navigateur (retenu)** | Le navigateur a déjà tous les constats des deux tours ; le taux monte en direct ; aucune donnée ne repart vers le serveur. | Le code doit pouvoir être chargé par le navigateur : il ne peut pas importer `server-only`. |
| Calcul par le serveur à la fin de chaque tour | Tout reste côté serveur. | Au deuxième tour, le serveur ne connaît pas les constats du premier : il faudrait les lui renvoyer. |
| Route dédiée `/api/summary` | Calcul côté serveur sur tous les constats. | Les données du visiteur voyagent une deuxième fois ; une route de plus à protéger. |

Le code commun au navigateur et au serveur, sans clé ni appel réseau, va dans
un nouveau dossier `src/shared/`. La liste des champs de la fiche
(`fiche-fields.ts`) y déménage, avec la nouvelle fonction `summarize`.
L'invariant « tout `src/server/` importe `server-only` » reste vrai sans
exception.

Le plan d'action ne contient aucune valeur du visiteur : des nombres (« 3
comptes »), des noms de fuites et des conseils. Les actions sont écrites à
l'avance dans le code, en français, sans IA (T1).

## T13. Annuaire search.ch

Date : 2026-11-25

Première source de T11 pour la ville (C1) et l'adresse (B3). L'API de
search.ch (Swisscom Directories AG) répond en XML (Atom) ; avec une clé, une
entrée donne le type (personne ou organisation), le nom, le prénom, la rue,
le numéro, le NPA, la ville, le canton, le téléphone, et parfois la
profession, un email ou un site. La recherche inversée par numéro a été
vérifiée le 2026-11-25 sur le numéro public du CPNE : le format `+41…` de
`normalizeSwissPhone` est accepté tel quel. La clé (`SEARCH_CH_API_KEY`) est
gratuite pour un usage personnel ; sans clé, la source est sautée (T3).

Conditions d'utilisation respectées : la source est citée (« Swisscom
Directories AG »), rien n'est gardé après l'enquête, pas de requêtes en
masse, la clé reste sur le serveur.

### Recherche inversée par téléphone

Pour un `TEL`, la source cherche le numéro (`was`). Une entrée trouvée donne
l'adresse (B3) et la ville (C1), rattachées au visiteur : il a certifié que
le numéro est le sien, et il est joignable à cette adresse. Le niveau est
« confirmé » (identifiant unique, T2).

Un téléphone fixe est souvent au nom d'un parent. Le nom inscrit n'est donc
pas forcément celui du visiteur :

| Option | Avantages | Inconvénients |
| --- | --- | --- |
| Nom inscrit toujours en A1 | Simple. | Le nom d'un parent s'affiche comme le nom du visiteur, en « confirmé ». |
| **Nom inscrit comparé au nom saisi (retenu)** | Le nom va en A1 seulement s'il correspond (`nameMatches`, T10) ; sinon il va en J1 (entourage), sans relance (T1). | La comparaison doit être faite par le moteur, seul à connaître le nom saisi. |

La source marque le nom inscrit comme « titulaire de l'entrée » ; le moteur
le range en A1 ou en J1. La profession, l'email et le site d'une entrée ne
sont pas gardés : ils peuvent être ceux d'un parent.

### Recherche par nom

Pour un `NOM`, la source cherche les personnes privées (`privat=1`,
`firma=0`) de ce nom dans toute la Suisse, avec au plus 3 résultats lus
(`maxnum=3`) et le nombre total (`totalResults`) : une seule requête.

- Au plus 3 personnes : chacune devient une carte « à confirmer » (T9), avec
  le nom, l'adresse complète et la ville.
- Plus de 3 : aucune entrée n'est gardée ; seul le nombre est compté dans
  les fiches cachées (« homonyme probable »).

| Option | Avantages | Inconvénients |
| --- | --- | --- |
| Carte avec la ville seulement | La rue d'un inconnu n'est jamais affichée. | Une requête de plus après la confirmation. |
| **Carte avec l'adresse complète (retenu)** | Le visiteur se reconnaît tout de suite ; pas de requête de plus. | Jusqu'à 3 adresses d'inconnus à l'écran, le temps de la confirmation, avec l'élève présent. |

Une carte « à confirmer » regroupe tous les champs d'une même fiche :
le moteur leur donne une même clé de carte. Pour un compte (T10), la carte
garde seulement F2 et ses détails ; pour une entrée d'annuaire, elle garde
A1, B3 et C1.

### Quota

L'offre gratuite annonce selon la page 100 résultats ou 1000 requêtes par
mois. Une enquête fait au plus quatre requêtes en tout (deux à l'origine,
relevé le 2026-11-27 pour environ 100 visiteurs), de l'un ou l'autre type
(téléphone ou nom), dans l'ordre de la file : le budget est partagé. Un
téléphone et un nom saisis en prennent deux ; les deux autres servent à un
téléphone trouvé en route. Chaque requête lit au plus
3 résultats. La limite exacte et l'usage aux portes ouvertes sont à
confirmer par écrit auprès de search.ch.

## T14. Outils de l'enseignant et ping-pong des données

Date : 2026-12-01

Le 2026-11-27, les élèves ont demandé à l'enseignant de choisir entre deux
directions : montrer le contenu des fuites avec des services payants, ou
seulement ce qui est public. L'enseignant a répondu le 2026-12-01 : l'OSINT
repose sur des sources ouvertes (accessibles à tous, gratuites) et sur une
démarche légale. Le contenu des fuites est donc écarté. Un écran presque vide
est acceptable : il montre que le visiteur a une bonne hygiène numérique.

Rien de ce qui existe n'est retiré. Les outils proposés par l'enseignant sont
des suggestions (T19) : chacun est étudié dans sa propre étape, avec sa
décision.

### Outils proposés par l'enseignant

| Outil | Ce qu'il fait | Piste | Étape |
| --- | --- | --- | --- |
| Maigret | Vérifie un pseudo sur environ 3000 sites (licence MIT) | Façon de l'intégrer décidée au début de l'étape | T15 |
| theHarvester | Récolte les emails, noms et sous-domaines d'un domaine | Domaine personnel : domaine d'un email hors webmail, page d'accueil, emails et comptes cités | T16 |
| Yandex Images, recherche d'image inversée Google | Retrouvent les pages qui montrent la même photo | Liens ouverts par le visiteur sur chaque photo trouvée : pas d'API gratuite, et les conditions interdisent les requêtes automatiques | T17 |
| Have I Been Pwned | Dit dans quelles fuites se trouve un email | Catalogue gratuit des fuites seulement ; la recherche par email demande une clé payante, écartée | T18 |
| Google Dorks | Requêtes avancées ciblées | Déjà en place : dorks envoyés par Tavily (T11, #80, #86) | T11 |

### Rebond des comptes trouvés par pseudo

Un compte trouvé par WhatsMyName ne renvoie aucun identifiant (T7) : la
chaîne de rebonds (« ping-pong ») s'arrête au compte. Renvoyer son adresse
comme `PROFIL` ferait lire sa page par la source « page de profil » quand le
compte est « probable » (nom affiché = nom saisi).

| Option | Avantages | Inconvénients |
| --- | --- | --- |
| **Garder T7 : aucun identifiant (retenu pour l'instant)** | Aucune requête de plus. | La chaîne s'arrête au compte. |
| La source renvoie l'adresse comme `PROFIL`, le moteur décide | Aucune règle nouvelle dans le moteur (T2). Un compte déjà confirmé par une autre source fait passer son nom et sa photo en « confirmé ». | Une requête de plus par compte « probable » (20 comptes, 20 requêtes à la suite), pour aucun constat nouveau : le nom et la photo sont déjà lus par WhatsMyName (T10), et les emails et adresses de la bio sont « cités », donc au plus « probables » et jamais relancés (T2, T10). |
| Relancer tous les comptes trouvés | Chaîne la plus longue. | Ouvre les pages de comptes d'autres personnes, contraire à T9. |

Le rebond `PROFIL` est essayé puis retiré (pull request #95, relue par Tiago) :
il coûte des requêtes sans rien ajouter à la fiche. À revoir avec Maigret
(T15).

## T19. Site en deux parties, OSINT et LABOS

Date : 2026-12-01

Après une discussion avec les enseignants, le stand doit aussi former les
visiteurs à leurs données en ligne et à leurs mots de passe. L'enquête et ses
rebonds sont gardés pour former la fiche du visiteur, avec des sources
gratuites. Les outils cités par les enseignants sont des suggestions. La mesure
du panel (7 % des champs remplis) montre que la formation ne peut pas dépendre
seulement de ce que l'enquête trouve.

Le site a deux parties : OSINT, avec la fiche du visiteur, et LABOS, avec des
exercices courts et indépendants. Tiago termine la fiche pendant qu'Enzo crée
des labos sur ses branches. D'autres labos seront choisis une fois la fiche
terminée. Le critère de réussite et le planning de T11 seront revus avec la
fiche.

### Brancher les labos

| Approche | Avantages | Inconvénients |
| --- | --- | --- |
| **Un dossier par labo dans le même site (retenu)** | Pages fournies par Next.js ; style, tests et CI communs ; conflits limités à une ligne de la liste. | Une erreur de compilation d'un labo bloque le build du site ; la CI l'arrête avant la fusion. |
| Mini-sites séparés, intégrés en iframe | Un labo cassé ne gêne pas les autres. | Plusieurs builds et conteneurs, style différent, effacement plus difficile. |
| Moteur de labos, contenu en JSON | Très rapide pour des quiz. | Un exercice interactif n'entre pas dans un modèle de quiz. |

Les règles d'un labo sont dans le guide
[Créer un labo](guide/07-creer-un-labo.md). Un labo ne reçoit aucune donnée du
visiteur : la fiche peut seulement afficher un lien vers lui.

### Effacement

Avec `cacheComponents`, une page quittée reste cachée dans le navigateur avec
son état. Le visiteur peut donc faire un labo et revenir à sa fiche, mais ses
données resteraient pour le suivant. Le bouton « Effacer et terminer », dans le
menu, demande une confirmation puis fait un chargement complet de l'accueil,
comme le recommande Next.js. Le bouton « précédent » peut aussi rendre une page
gardée par le navigateur (bfcache) : elle est alors rechargée. Les champs de saisie
portent `autoComplete="off"`, pour que le navigateur ne remette pas les valeurs
tapées. Le minuteur d'inactivité (#32) appellera la même fonction.

Next.js garde au plus 3 pages : la fiche serait perdue après une quatrième.
L'écran de la fiche devra garder son état dans la mise en page commune.

## T20. Écran « Ma fiche » : la piste

Date : 2026-12-01

Le visiteur doit comprendre comment on l'a trouvé et quoi faire. Le but reste
aussi de trouver le plus d'informations possible sur lui, sans assouplir les
règles de confiance. La fiche peut être presque vide (T14) : l'écran doit
apprendre quelque chose dans ce cas aussi. Le détail est dans
`superpowers/specs/2026-12-01-ma-fiche-design.md`.

### Présenter la fiche

| Approche | Avantages | Inconvénients |
| --- | --- | --- |
| **La piste : une branche par information saisie (retenu)** | Répond à « comment » et à « quoi faire » ; « rien trouvé » est un résultat. | Étend le flux du moteur ; branches à replier quand il y a beaucoup de résultats. |
| La fiche par catégories | Proche de la console ; montre beaucoup d'informations. | Le chemin est caché derrière un clic ; 2 champs sur 30 paraissent vides. |
| Trois étapes guidées | Simple, rapide. | Le chemin est séparé de la découverte ; chaque étape doit marcher sans données. |

### Flux du moteur (lot 1)

- `source-done` dit qu'une source a répondu, pour quel identifiant et avec
  combien de fiches, même 0. Les fiches cachées sont comptées, jamais leur
  contenu. Pour les dorks, il part seulement si une recherche a été envoyée.
- `lead` nomme la source qui a trouvé l'identifiant ; `source-failed` donne
  l'identifiant cherché.
- La ville d'une carte d'annuaire cochée part avec le deuxième tour
  (`confirmedCities`, 3 au plus). Elle sert au dork « nom et ville » et
  compte comme indice. Si plusieurs villes sont cochées, seule la plus courte
  est cherchée. Seules les villes cochées depuis le dernier tour
  partent, pour ne pas payer deux fois la même recherche. Elle lève la limite
  qui était notée dans `investigation.ts` (T6).

- WhatsMyName est en échec quand aucun de ses sites n'a répondu (réseau
  bloqué) : `source-done` avec 0 dirait « rien trouvé » à tort.

Limites : la source « page de profil » répond « aucune fiche » quand la page est
illisible. WhatsMyName répond normalement dès qu'un seul site a répondu. Pour
un nom qui a plus de 3 homonymes dans l'annuaire, `records` vaut 1 : ce n'est
pas un nombre de personnes.

### État et consentement (lot 2)

| Option | Avantages | Inconvénients |
| --- | --- | --- |
| **État dans la mise en page commune (retenu)** | La fiche survit à la visite de plusieurs labos ; la recherche continue pendant un labo, donc le menu n'est pas bloqué. | Un composant client autour de tout le site. |
| État dans la page `/osint` | Plus simple. | Next.js garde 3 pages : la fiche est perdue à la quatrième ; quitter la page annule la recherche. |

La limite notée à la fin de T19 est donc levée. La console `/dev` utilise le
même état que `/osint`. La logique des deux tours est dans `src/app/_search/` :
un dossier privé (`_`) n'est pas une adresse du site. Un flux qui s'arrête sans
`done` est « interrompu » et garde ce qui est reçu.

La liste des services qui reçoivent les données (`src/shared/services.ts`) est
fixe et affichée avant le consentement. Elle contient aussi les sources sans
clé : elle annonce plus que ce qui part, jamais moins. Un test échoue si une
source du registre n'y est pas. La case est vide au départ ; son texte est à
confirmer pour les mineurs (#62).

### La piste (lot 3)

`buildTrail` (`src/shared/trail.ts`) regroupe les événements par premier
identifiant du chemin, puis par identifiant cherché, puis par source. Les
branches viennent des événements et pas de la saisie, car le moteur normalise
les valeurs (un numéro saisi `079 ...` devient `+41 79 ...`). Une valeur
trouvée par plusieurs sources n'est montrée qu'une fois. Quand la même source
répond deux fois pour le même identifiant (deuxième tour), la réponse réussie
gagne sur l'échec.

| Cas | Affichage |
| --- | --- |
| Constats | Nombre et valeurs masquées, avec un bouton « voir » |
| Cartes à confirmer | « N à confirmer plus bas » |
| Résultat montré sur une autre ligne (autre source, dork lancé avec le nom) | « résultats déjà montrés sur une autre ligne » |
| `records` à 0 | « rien trouvé », « rien lu » pour la page de profil |
| Fiches reçues, aucune montrée | « des résultats incertains, pas montrés » |
| Échec ou quota | « indisponible » ou « limite atteinte » |

Le masquage (`src/shared/masking.ts`) se fait dans le navigateur : l'œil doit
pouvoir montrer la valeur sans nouvelle requête. Une adresse web montre ses deux
derniers niveaux seulement (`tumblr.com`), car un sous-domaine peut être le
pseudo. Les cartes à confirmer ne
sont pas masquées (T9, T13). Chaque geste du plan d'action connaît son champ
et s'affiche à côté des constats de ce champ. « Maintenant » montre les 3
premiers gestes ; avec moins de 3, la page ajoute des gestes généraux et dit
qu'on a trouvé peu de choses, sauf si un geste urgent ou important est
affiché ou si la recherche n'est pas allée au bout. Un geste peut viser un labo, mais le lien
n'apparaît que si ce labo existe dans `LABOS`.

Pendant la recherche, le bouton « Lancer la recherche » n'est pas désactivé
mais marqué `aria-disabled` : un bouton désactivé perd le focus du clavier.

### Inactivité -> suppression des données avec confirmation (lot 4)

Un visiteur peut partir sans cliquer sur « Effacer et terminer » : le suivant
verrait sa fiche. Après 3 minutes sans activité, un avertissement de 30
secondes propose « Je suis encore là » ; sans réponse, `eraseAll()` vide tout.

| Option | Avantages | Inconvénients |
| --- | --- | --- |
| **Minuteur qui compare deux heures (retenu)** | Juste après une mise en veille : au réveil, l'effacement est immédiat. | Une comparaison de plus à chaque seconde. |
| Minuteur qui compte les secondes | Plus simple à lire. | Le navigateur arrête les minuteurs pendant la veille : la fiche resterait affichée au réveil. |

Précisions décidées le 2026-12-04 :

- Pendant l'avertissement, un clic, une touche ou Échap répondent. Un simple
  mouvement de souris ne compte pas : un passant qui frôle la souris ne garde
  pas la fiche ouverte.
- Le minuteur ne fait rien sur l'accueil et sur `/osint` quand la saisie est
  vide, qu'aucune recherche n'a été lancée et qu'aucun labo n'a été visité.
  Un labo visité compte jusqu'au prochain chargement complet : Next.js garde sa
  page cachée avec son état, et le menu ne connaît pas cet état.
- La confirmation du bouton « Effacer et terminer » est un élément `<dialog>`
  et non `window.confirm`, qu'un navigateur peut bloquer. Le focus est sur
  « Annuler ».

### Critère de réussite

Il remplace le seuil de 25 % de T11 : 5 testeurs qui ne connaissent pas le
projet terminent le parcours sans aide (#37), et chacun sait citer une chose
trouvée ou pas trouvée sur lui et un geste à faire. Le taux de remplissage et
la ville restent notés dans `MESURES.md` comme indicateurs.

### Planning

Il remplace celui de T11. Les lots 1 à 4 suffisent pour que la fiche soit
terminée ; les lots 5 à 7 peuvent être coupés.

| Lot | Contenu | Prévu pour |
| --- | --- | --- |
| 1 | Flux étendu, ville choisie réutilisée | 2026-12-03 |
| 2 | État dans la mise en page, formulaire, consentement | 2026-12-07 |
| 3 | Piste, cartes à confirmer, masquage, gestes, fiche vide, pannes | 2026-12-14 |
| 4 | Boîte de dialogue d'effacement et minuteur | 2026-12-16 |
| 5 | Maigret (T15) | 2026-12-23 |
| 6 | LeakCheck, Keybase, Chess.com, dorks élargis | 2027-01-06 |
| 7 | Liens de recherche d'image (T17) | 2027-01-06, si le temps le permet |

Docker et le mode kiosque (#33) sont à terminer pour le 2027-01-06, les tests
et la répétition générale vont du 2027-01-06 au 2027-01-14.

### Onglets ouverts

Un lien ouvert dans un nouvel onglet n'est pas fermé par l'effacement. Réglé
par T21 : entre deux visiteurs, l'élève du stand ferme le navigateur.

## T15. Maigret dans un conteneur

Date : 2026-12-04

Maigret vérifie un pseudo sur des milliers de sites et lit sur les pages
trouvées le nom, la photo, le lieu et la bio (T14). Le détail est dans
`superpowers/specs/2026-12-04-maigret-docker-design.md`.

### Intégration

| Approche | Avantages | Inconvénients |
| --- | --- | --- |
| Liste de sites de Maigret passée au vérificateur WhatsMyName (Node) | Pas de nouveau langage ni de Docker | Ni lieu ni bio ; format de Maigret à convertir |
| **Conteneur Python avec la bibliothèque Maigret, site et Maigret dans un même compose (retenu)** | Les extracteurs de Maigret (lieu, bio) ; fait aussi la partie Docker de #33 | Un service de plus à sécuriser ; Docker Desktop sur le PC du stand |
| Conteneur Maigret seul, site lancé avec `npm start` | Pas de conteneur pour le site | Un port de Maigret ouvert sur le poste ; ne suit pas D7 |

Choix de Tiago : le site et Maigret dans un même compose ; le site parle à
Maigret par le réseau interne de Docker. Maigret ne publie aucun port. Le
réseau `backend` est `internal: true` ; les deux conteneurs sortent sur
Internet par un réseau `egress` sans port publié (`ARCHITECTURE.md`,
sections 3 et 6).

Le service a deux routes : `POST /search` pour un pseudo, `POST /profile` pour
un compte coché par le visiteur au deuxième tour. `/profile` n'ouvre jamais
l'adresse reçue : il en tire le site et le pseudo grâce aux modèles d'adresse
de la liste, puis Maigret vérifie ce seul site (SSRF, T10). Un site sans
adresse propre (forum uCoz, XenForo, Discourse…, environ la moitié de la
liste) prend le modèle d'adresse de son moteur, comme le fait Maigret. Le
service accepte les mêmes pseudos que le site (même règle). Un compte de la
liste Maigret n'est lu que par cette source : `profile-page` garde les seuls
domaines de WhatsMyName, pour qu'un compte coché ne soit pas lu deux fois.
Si aucun site n'a
répondu, la réponse est une erreur : la piste dit « indisponible ». Au bout de
38 secondes, le service renvoie les comptes déjà trouvés. `/profile` répond
« rien à lire » (404) aussi pour un compte trouvé dont la page ne donne ni
nom, ni photo, ni lieu, ni bio : c'est le cas des forums uCoz et XenForo et de
Mastodon, qui ne donnent que des dates et des compteurs (#115, essai du
2026-12-08).

### Liste de sites

Maigret 0.6.7 contient 11 071 sites. Sont retirés : les sites pour adultes,
de rencontre et de jeux d'argent, les sites désactivés, protégés contre les
robots ou demandant une activation, et ceux qui cherchent autre chose qu'un
pseudo. Il en reste 9977. Les vérifier tous prenait plus de 100 secondes par
pseudo, et la plupart dépassaient leur délai.

| Sites gardés (les plus visités) | Temps pour un pseudo | Comptes trouvés pour un compte public connu |
| --- | --- | --- |
| 1000 | 15 à 17 s | 108 |
| **2000 (retenu)** | 22 à 38 s | 111 à 121 |
| 3000 | 39 à 46 s | 117 |

Deux essais avec des pseudos inventés ont retiré en plus les sites qui
« trouvaient » un compte (faux positifs) et ceux qui répondaient « inconnu »
les deux fois. Le résultat est dans `maigret/calibration.json`, la liste dans
`maigret/sites.json`, produite par `maigret/build_sites.py`. Sur la liste
finale, aucun faux positif pour les deux pseudos inventés.

Le 2026-12-08, le test avec Docker compose a montré des « comptes » qui ne sont
pas des pages de profil (#114) : une API qui renvoie du JSON (Hudson Rock,
Minecraft, Bandlab…) ou une page de recherche du site (forums phpBB
`search.php?author=`, OP.GG, Stack Overflow). Ces 124 sites sont retirés
après le classement des 2000 : la place laissée n'est pas prise par un site
hors de la calibration. Il en reste 1876. Hudson Rock reste interrogé comme
source à part. Les sites dont
l'adresse contient une clé (Maigret en écrit quelques-unes, publiques, dans son
`data.json`, comme celle de Disqus) sont retirés. Restent dans les en-têtes de
quelques sites des jetons publics écrits par Maigret, les mêmes pour tous ses
utilisateurs, par exemple celui de l'application web de X (Twitter) : sans
eux, ces sites ne répondent pas. Ce ne sont pas des clés du projet.

Les sites déjà vérifiés par WhatsMyName restent dans la liste (choix de
Tiago : Maigret semble plus efficace ; la mesure du panel le dira, #87). Un
même compte peut donc arriver par les deux sources : deux adresses de compte
(F2) sont comparées sans schéma, sans `www.`, sans barre finale et sans
majuscules.

### Réseaux sociaux

Choix de Tiago : un réseau social reste s'il est lu sans connexion. Essai du
2026-12-04 avec le compte public noté par Maigret et deux pseudos inventés :

| Réseau | Compte connu | Pseudos inventés | Gardé |
| --- | --- | --- | --- |
| Facebook | Trouvé, nom et photo | Absents | Oui |
| Pinterest | Trouvé, nom et photo | Absents | Oui |
| Snapchat | Trouvé, nom, photo et bio | Absents | Oui |
| Telegram | Trouvé, nom, photo et bio | Absents | Oui |
| Threads | Trouvé, nom, photo et bio | Absents | Oui, malgré sa protection |
| TikTok | Trouvé, nom, photo et bio | Absents | Oui |
| X (Twitter) | Trouvé, nom, photo, bio et lieu | Refusés (forme invalide) | Oui, malgré son activation |
| YouTube | Trouvé, nom, photo et bio | Absents | Oui |
| Instagram | « Absent » | Absents | Non |
| Discord | Trouvé | Un pseudo inventé « trouvé » | Non |
| LinkedIn | Trouvé | « Inconnu » | Non |

Seul ce que la page de profil montre à tout le monde est gardé : nom, photo,
lieu et, pour un compte coché, les emails et adresses de la bio (T10). Jamais
les publications ni les amis.

### Ce que deviennent les comptes

Les règles de confiance ne changent pas : un compte trouvé par pseudo est « à
confirmer », ou « probable » si le pseudo est rare (T9). Une carte à confirmer
ne montre que l'adresse, le nom et la photo : la ville d'un inconnu n'est
jamais affichée. La ville (C1) vient d'un compte probable ou d'un compte
coché (`/profile`).

### Résultats au fil de l'eau

Le moteur attendait toutes les sources d'un identifiant avant d'envoyer leurs
résultats : avec Maigret, la piste serait restée vide jusqu'à 45 secondes
pour le pseudo. Choix de Tiago : chaque source envoie ses événements dès
qu'elle répond. L'identifiant suivant part quand toutes les sources de
l'identifiant en cours ont répondu, comme avant.

Les réponses sont traitées dans l'ordre de la liste des sources : une source
est traitée dès que toutes celles d'avant ont répondu. Le niveau de confiance
dépend de ce qui a déjà été traité (valeurs confirmées, trois cartes de page
au plus) : traitées dans leur ordre d'arrivée, la même recherche pouvait
donner une autre fiche d'une fois à l'autre. Maigret, la source la plus
lente, est la dernière de la liste : elle ne retarde aucune autre source.

## Récapitulatif

| Couche | Choix | Plan B |
| --- | --- | --- |
| Framework | Next.js (App Router) | Vite + React + Express |
| Langage | TypeScript strict | Aucun |
| UI | Tailwind + shadcn/ui | Mantine |
| Animations | Framer Motion | CSS pur |
| Validation | zod | Valibot |
| Tests | Vitest (+ Playwright plus tard) | Jest |
| Exécution | Docker compose (local) : site et Maigret, un seul port publié (D7, T15) | `npm run start` |
| Runtime | Node.js 24 LTS (D16) | Node.js 26 LTS |
| Premier provider | XposedOrNot | Have I Been Pwned |
| Quota XposedOrNot | Ouverte (D15) | |
| But | Outil d'enquête sur un volontaire consentant (T1) | Outil de sensibilisation (D12) |
| Modes | Un seul mode, port générique `Source` (T1, remplace D10) | Deux modes |
| CI | GitHub Actions : gitleaks, lint, typage, tests, build, markdownlint, lychee (D13) | |
| DevSecOps | Dependabot, dependency-review-action, CodeQL (D17) | Renovate, Semgrep |
| CD et image | Images du compose construites par la CI, publication sur ghcr.io décidée après le test sur le réseau de l'école (D11) | Publication à chaque fusion |
| Test des providers | Page `/dev` en développement uniquement (D18) | Commandes PowerShell |
| Protection de `main` | Ruleset, relecture des pull requests d'Enzo par Tiago (D14) | |
| Fuites publiques | Par des services gratuits qui les indexent (D12), liste des fuites seulement ; contenu des fuites et services payants écartés (T14, remplace « gratuits d'abord » de T1) | |
| Plan d'action | Règles écrites à l'avance (T1) | IA à tester plus tard |
| Confiance des informations | Calculée par le moteur ; ce qu'un « probable » trouve relance seulement s'il est « confirmé » (T2) | |
| Pseudo rare | 6 caractères et une lettre, puis nombre de sites mesuré par le moteur (T2) | Liste de mots, modèle de Markov |
| Détails d'un événement | Un type fermé par sorte d'événement, ajouté avec sa source : `BreachDetails` pour H1 (T3) | Détail générique |
| Moteur d'enquête | Générateur d'événements envoyés en direct (NDJSON), 8 s par appel, quota = source sautée, pseudo non rare au-delà d'une part des sites testés (T4) | Une seule réponse à la fin |
| Recherche web | Tavily : email et téléphone, puis dorks ; 12 recherches au premier tour, 2 au deuxième (T5, T11, T31) | Brave Search API |
| Recherche par le nom | Seulement complétée par une information confirmée, page affichée si elle contient les deux (T6, T11) | Nom seul |
| Pseudo sur une liste de sites | WhatsMyName figé dans le dépôt, 569 sites, comptes « à confirmer » par le visiteur (T9, remplace « probable » de T7) | Une source par plateforme |
| Saisie | Formulaire, un champ par type, pseudo ajouté, validation par le serveur (T8) | Barre unique |
| Comptes trouvés par pseudo | Niveau « à confirmer », confirmés par le visiteur à la fin, deuxième tour (T9, remplace l'exception de T7) | Probable si le pseudo est rare |
| Pages de profil | Balises `og:` lues dans la page de WhatsMyName, nom affiché comme indice, source « page de profil » pour les comptes confirmés, domaines de WhatsMyName seulement (T10) | Une API par plateforme |
| Direction jusqu'aux portes ouvertes | Critère mesuré sur un panel, search.ch puis dorks Tavily, taux sur les 30 champs, planning (T11) | |
| Taux et plan d'action | Fonction pure `summarize` dans `src/shared/`, appelée par le navigateur sur les constats des deux tours (T12) | Calcul par le serveur |
| Annuaire | search.ch : téléphone vers adresse, nom inscrit en A1 ou J1, nom vers au plus 3 cartes à confirmer avec l'adresse (T13) | Pages de local.ch (interdit) |
| Site | Deux parties, OSINT et LABOS, un dossier par labo dans le même site (T19) | Mini-sites en iframe |
| Effacement | Chargement complet de l'accueil, page rendue par le cache du navigateur rechargée (T19) | Vider l'état de chaque page |
| Outils de l'enseignant | Sources ouvertes, gratuites et légales seulement ; Maigret, domaine personnel, liens d'image inversée, catalogue HIBP, chacun décidé à son étape (T14 à T18) | Contenu des fuites par des services payants (écarté par l'enseignant) |
| Rebond des comptes trouvés par pseudo | Aucun identifiant pour l'instant, à revoir avec Maigret (T14) | Adresse renvoyée comme `PROFIL` |
| Maigret | Conteneur Python dans le compose, joignable seulement par le site, 1876 sites, réseaux sociaux gardés s'ils sont lus sans connexion (T15) | Liste de Maigret dans le vérificateur WhatsMyName |
| Écran de la fiche | La piste : une branche par information saisie, avec le geste à faire (T20) | Fiche par catégories |
| Critère de réussite | 5 testeurs terminent le parcours sans aide et citent une découverte et un geste (T20, remplace le seuil de T11) | 25 % des champs remplis |
| Solidité d'un mot de passe (labo) | zxcvbn-ts calculé dans le navigateur, Pwned Passwords par préfixe de 5 caractères (T22) | Site externe qui reçoit le mot de passe |

## T21. Mode kiosque avec Edge et onglets ouverts

Date : 2026-12-08

Le PC de l'école a Edge. Les liens vers les comptes trouvés s'ouvrent dans un
nouvel onglet (`target="_blank"`) : le visiteur vérifie un compte « à
confirmer » sans perdre sa fiche, qui n'existe qu'en mémoire. En mode
kiosque, la barre d'onglets n'est pas visible, et « Effacer et terminer » ne
ferme pas les onglets ouverts (T20, « Onglets ouverts »).

| Option | Avantage | Limite |
| --- | --- | --- |
| Fermer le navigateur entre deux visiteurs, un script le relance (retenu) | Tous les onglets et toutes les traces de navigation disparaissent ; rien à changer dans le code | L'élève du stand doit penser à Alt+F4 |
| Liens non cliquables | Le visiteur ne quitte jamais le site | Il ne peut plus ouvrir un compte « à confirmer » pour le vérifier |
| Liens dans le même onglet | Pas d'onglet caché | Le visiteur perd sa fiche s'il ne sait pas revenir en arrière |

`scripts/kiosk.ps1` lance `docker compose up -d --build`, attend que
`http://127.0.0.1:3000` réponde, puis ouvre Edge en boucle avec `--kiosk`,
`--edge-kiosk-type=fullscreen` et `--inprivate`. Chaque session a son propre
dossier de profil, supprimé à la fermeture : Edge démarre un processus à lui
(le script attend bien sa fermeture), et rien du visiteur précédent
(historique, cache, cookies) ne reste sur le disque (#36). Si Edge se ferme
moins de 3 secondes après son lancement, le script s'arrête au lieu de
boucler.

À vérifier sur le PC de l'école : qu'un lien `target="_blank"` s'ouvre bien
en mode kiosque `fullscreen`. Sinon, le type `public-browsing` d'Edge
(onglets visibles, bouton de fin de session) est l'option suivante.

## T22. Labo des mots de passe : moteur de solidité

Date : 2026-12-08

Le premier labo (#102) montre au visiteur combien de temps tiendrait un mot de
passe inventé, puis une phrase de passe qu'il écrit lui-même. Le détail est
dans `superpowers/specs/2026-12-08-labo-mot-de-passe-design.md`.

### Mesurer la solidité

| Approche | Avantages | Inconvénients |
| --- | --- | --- |
| **Moteur zxcvbn-ts dans le navigateur, interface à nous (retenu)** | Reconnaît les prénoms, les dates, les claviers et les remplacements comme `a` vers `@`, et explique pourquoi en français ; le mot de passe ne quitte pas le poste. C'est le moteur des testeurs de Dropbox et de Bitwarden. | Quatre dépendances (moteur, dictionnaires commun, français et anglais), chargées seulement sur la page du labo. |
| Site ou API externe qui mesure la solidité | Rien à installer. | Il reçoit le mot de passe en clair : contraire aux règles des labos. |
| Calcul maison (longueur et types de caractères) | Aucune dépendance. | `P@ssw0rd2008!` paraît solide : l'inverse du message du labo. |

Les textes du moteur sont réécrits au tutoiement, comme le reste de l'écran.
Les conseils d'ajouter des majuscules sont remplacés par « ajoute plutôt des
mots » : ils contredisaient l'idée du labo. Un délai de 5 secondes arrête la
vérification si le service ne répond pas.

Le temps affiché est celui d'un seul scénario, le même que le testeur de
Bitwarden (`offline_slow_hashing_1e4_per_second` dans son code) : la base volée
d'un site moderne, 10 000 essais par seconde (`offlineSlowHashingXPerSecond`).
Plusieurs chiffres brouilleraient le message. Le dictionnaire anglais est
chargé aussi, comme dans le moteur d'origine de Dropbox : les pirates essaient
les mots anglais déguisés.

Le premier scénario choisi, une base mal protégée à 10 milliards d'essais par
seconde, donnait 1 seconde pour `$l0WN!igg@` lors d'un essai. Le moteur compte
seulement 10 possibilités par caractère pour une partie qu'il ne reconnaît pas :
c'est un minimum voulu par ses auteurs. Le moteur est gardé tel quel, sans
correction, avec le scénario de Bitwarden : `$l0WN!igg@` donne 12 jours.

| Option | Avantages | Inconvénients |
| --- | --- | --- |
| **Moteur d'origine, scénario de Bitwarden (retenu)** | Même méthode qu'un testeur connu ; aucune modification du moteur. | La partie au hasard reste sous-estimée (12 jours au lieu de plusieurs siècles pour `$l0WN!igg@`). |
| Corriger le résultat après le calcul | Aucune modification du moteur. | Fausse d'autres résultats : `Marie2008!` passe de 3 heures à 5 mois. |
| Modifier la constante du moteur (`patch-package`) | Partie au hasard comptée juste. | Une correction à maintenir à chaque mise à jour du moteur, et un outil de plus. |

### Pwned Passwords

Le labo vérifie le mot de passe dans Pwned Passwords, sur un clic du visiteur.
Seuls les 5 premiers caractères de l'empreinte SHA-1 partent, avec l'en-tête
`Add-Padding: true`. L'empreinte est calculée par le navigateur
(`crypto.subtle`), qui n'accepte de le faire qu'en `https` ou sur `localhost`
et `127.0.0.1` : le kiosque ouvre le site sur `http://127.0.0.1:3000` (T21).

Le service n'est pas ajouté à `src/shared/services.ts`. Cette liste est celle
des services de la fiche, affichée avant son consentement, et un test l'aligne
sur les sources de l'enquête. Le labo annonce lui-même ce qui part, à côté du
bouton. Le service est décrit dans `SOURCES.md`, section 11.

## T23. Design de l'écran d'accueil, appliqué à tout le site

Date : 2026-12-09

Un handoff de design décrit l'écran d'accueil de la partie OSINT, fait pour
l'écran du stand (1920 x 1080). Il contient des maquettes, des jetons de style
(couleurs, rayons, ombres) et le code du globe. Il reste hors du dépôt : le
code suit ses valeurs, et ses fichiers `src/lib/` sont copiés. Les champs de
`validation.ts` et les arcs du globe ont ensuite été changés à la revue (voir
plus bas).

L'accueil (`/`) a trois étapes dans le même panneau : la saisie, l'enquête en
direct, puis la fiche de vie. Le bouton lance la vraie recherche, celle de
`/osint`, dans la mise en page commune (T20). La fiche compte ce qui est trouvé
en quatre blocs et renvoie à `/osint` pour la piste et le plan d'action. Les
mêmes jetons, polices et composants sont appliqués aux autres pages : `/osint`,
`/labos`, le labo des mots de passe, `/dev`, la page introuvable et les deux
fenêtres d'effacement.

### Taille de l'écran

| Option | Avantages | Inconvénients |
| --- | --- | --- |
| **Scène de 1920 x 1080 mise à l'échelle de la fenêtre (retenu)** | Même rendu que les maquettes sur le stand, un portable ou avec le zoom de Windows ; aucun défilement. | Sur un petit écran, le texte devient petit. |
| Mise en page adaptative | Lisible sur tous les écrans. | Une deuxième mise en page à dessiner et à tester ; s'écarte des maquettes. |
| Taille fixe de 1920 x 1080 | Le plus simple. | Coupé et à faire défiler sur un portable. |

La mise à l'échelle concerne seulement l'accueil. Les autres pages sont des
pages de lecture, en largeur limitée, qui s'adaptent à l'écran.

### Globe

| Option | Avantages | Inconvénients |
| --- | --- | --- |
| **Canvas 2D du handoff (retenu)** | Fourni et réglé par le design ; aucune dépendance ; une image fixe si le visiteur demande moins d'animations. | Projection dessinée à la main, moins de liberté qu'une scène 3D. |
| three.js, comme le prototype `sandbox-v1` | Vraie 3D, lumières. | Une dépendance lourde ; à refaire pour suivre les maquettes. |
| Image fixe | Le plus léger. | Les arcs qui suivent la saisie disparaissent. |

Les arcs du handoff allaient vers des villes choisies pour le décor (Dublin,
Moscou, Lagos…). Ils vont maintenant vers le siège des services qui reçoivent
les informations, noté dans `src/shared/services.ts` avec sa source dans
`SOURCES.md`, section 12 (revue de la PR #128). Pendant la saisie, un arc
apparaît pour chaque service qui recevra un champ valide. Pendant l'enquête, il
devient plein quand sa source répond (`source-done`) et rouge quand elle échoue
(`source-failed`). La liste sous le globe donne les vrais noms des services et
leur ville. Un service sans lieu sûr (XposedOrNot) ou réparti sur des centaines
de sites (WhatsMyName, Maigret) n'a pas d'arc mais reste dans la liste.

À la deuxième relecture, Maigret a reçu des arcs vers le siège de six grands
réseaux de sa liste : Facebook, YouTube, X (Twitter), Pinterest, Snapchat et
Telegram. Ce sont les réseaux gardés dans `maigret/sites.json` après une
vérification réelle (T15) ; TikTok en fait partie mais n'a pas de siège unique.
Ils sont notés dans `services.ts` (`sites`, nom exact de la liste, vérifié par
un test). Ces arcs suivent l'état de Maigret : Maigret ne dit pas au globe
quel site a répondu. Un test vérifie aussi que chaque champ de `takes` est
nommé dans `receives`, le texte du consentement. Quand deux sièges sont tout
proches (San Francisco, Menlo Park, San Bruno), seule la première ville est
écrite sur le globe.

### Composants

| Option | Avantages | Inconvénients |
| --- | --- | --- |
| **Composants shadcn/ui copiés à la main (retenu)** | Même principe que D3 ; seulement les composants utilisés (bouton, case à cocher, champ). | Pas de mise à jour automatique. |
| `npx shadcn init` | Installation guidée. | Réécrit `globals.css` et remplace des jetons du handoff (`--color-input`). |

Les dépendances ajoutées sont celles des composants shadcn/ui :
`class-variance-authority`, `clsx`, `tailwind-merge`, `radix-ui` (case à
cocher, `Slot`), `lucide-react` (icônes) et `motion` (nouveau nom de Framer
Motion, D4). Les versions sont fixées, comme pour zxcvbn-ts (T22).

Inter, Space Grotesk et JetBrains Mono sont chargées par `next/font/google`.
Les fichiers sont téléchargés au build et servis par le site : le navigateur du
visiteur n'appelle pas Google.

### Confidentialité

L'écran garde la saisie dans l'état de son composant : rien dans l'adresse, le
stockage du navigateur, les cookies ou la console. Les valeurs reprises dans la
fiche sont masquées comme sur la piste. Le minuteur d'inactivité (T20) sait
qu'il y a des données à effacer dès qu'un champ est rempli.

L'écran demande seulement ce que le moteur utilise : email, téléphone, pseudo,
prénom et nom. La localité et la date de naissance du handoff sont retirées :
elles n'étaient pas envoyées, et demander une donnée pour rien va contre le
principe de collecter le minimum que l'outil enseigne. Le prénom et le nom sont
deux champs, comme sur `/osint`, avec la même règle : les deux ensemble ou
aucun. Un champ unique coupé au premier espace donnait « De » comme prénom à
« De Oliveira Jorge Tiago ».

À côté du consentement, un bouton « i » (« Qui reçoit tes infos ? ») ouvre la
liste des services, lue dans `SERVICES`, la même que sur `/osint`. Le visiteur
sait où part son email avant de cocher la case. La carte s'ouvre au clavier et
se ferme avec Échap (Popover de Radix).

## T24. Résultats par thème, enquête complète sur l'accueil

Date : 2026-12-09

Les tests de #34 et la relecture de #128 ont montré trois problèmes : `/osint`
pouvait relancer une recherche, le deuxième tour ne se voyait pas (les cartes
n'étaient que sur `/osint`, et rien ne disait ce que le tour avait donné), et
la piste de T20, rangée par saisie puis par source, était difficile à lire
pour un visiteur. Le détail est dans
`superpowers/specs/2026-12-09-resultats-design.md` (issue #129).

### Où se passe l'enquête

| Option | Avantages | Inconvénients |
| --- | --- | --- |
| **Tout sur l'accueil, `/osint` en lecture seule (retenu)** | Un seul endroit lance une requête ; le visiteur voit partir ses données sur le globe, au deuxième tour aussi ; l'étape « Est-ce bien toi ? » est visible. | Le panneau de l'accueil doit tenir la liste des cartes (elle défile). |
| Cartes et deuxième tour sur `/osint` (T20) | Rien à changer. | Le visiteur croit l'enquête finie et ne voit jamais le deuxième tour. |

L'accueil a quatre étapes : saisie, enquête, « Est-ce bien toi ? », résultats.
Les cartes sont en trois groupes (annuaire, pages web, comptes).
« Aucun n'est à moi » retire les cartes sans requête. Un tour peut amener de
nouvelles cartes, sans limite de tours. Après chaque tour, l'accueil dit ce
qu'il a ajouté. Au deuxième tour, les arcs du globe repartent de zéro et ne
montrent que les services de ce tour. Le visiteur peut tourner le globe en le
tirant avec la souris ou le doigt ; c'est un plus, le globe reste décoratif. Une saisie refusée par le serveur ramène
au formulaire avec les valeurs gardées, et « Réessayer » relance la même
saisie si le serveur ne répond pas. L'accueil reprend l'état de la recherche
quand le visiteur revient d'un labo.

### Présenter les résultats

| Option | Avantages | Inconvénients |
| --- | --- | --- |
| **Par thème, avec « Trouvé grâce à » sous chaque valeur (retenu)** | Un visiteur pense « mon adresse est publique », pas « search.ch a répondu » ; le chemin de T20 reste visible en une ligne. | Revient sur T20. |
| Piste par saisie puis par source (T20) | Montre comment l'outil rebondit. | Statuts techniques et « À faire » répété sous chaque source. |
| Dix catégories de la fiche | Suit `CADRAGE.md`. | Trop de blocs pour un stand. |

Six thèmes (`src/shared/themes.ts`) : où te joindre et te trouver, qui tu es,
tes comptes, tes fuites, ce que le web dit de toi, tes proches. Les mêmes
thèmes servent à l'accueil et à `/osint`. Chaque thème a une petite jauge :
une pastille par champ qu'une source peut remplir (texte depuis T29 : « 1 type
d'info sur 2 »). Le pourcentage global sur
30 champs n'est plus affiché ailleurs que dans `/dev` : beaucoup de champs
n'ont pas de source, et un petit pourcentage ferait croire au visiteur qu'il
est peu exposé.

Le plan d'action est dans une colonne à droite, fixe pendant le défilement :
« Commence par » avec les trois premiers gestes, puis les autres actions par
niveau (Urgent, Important, À revoir). Il n'y a pas de bouton « tout montrer » :
quelqu'un peut regarder l'écran par-dessus l'épaule du visiteur. Le bouton
« voir » de chaque valeur dit quel champ il montre, pour un lecteur d'écran.

`buildTrail` (`src/shared/trail.ts`), le formulaire de `/osint` et la piste
sont supprimés. La console `/dev` garde son formulaire et ses cartes.

## T25. Annuaires de numéros écartés, WhatsMyName rend un résultat partiel

Date : 2026-12-15

Un test complet sur le serveur de développement, avec les vraies données de
Tiago, a montré deux problèmes.

### Annuaires de numéros

La recherche par téléphone a donné cinq pages. Quatre ne parlaient pas de
lui : trois adresses `d….cloudfront.net` et une page de
`telefonforsaljare.nu` dont l'adresse porte un autre numéro
(`0798210000`, seuls les six premiers chiffres sont communs). Ce sont des
annuaires qui publient des plages entières de numéros. `cloudfront.net` est
le nom par défaut du CDN d'Amazon : le site d'origine n'est pas connu. Ces
pages passaient le filtre de T5, car leur extrait contient bien le numéro,
au milieu de ses voisins.

| Option | Avantages | Inconvénients |
| --- | --- | --- |
| **Écarter une page dont l'extrait contient plus de 5 numéros (retenu)** | Reconnaît un annuaire à sa forme, quel que soit son domaine, CDN compris. | Une vraie page qui cite le visiteur parmi plus de 5 numéros (liste de comité, par exemple) est perdue ; seuls les numéros suisses sont comptés. |
| Liste de domaines exclus (`cloudfront.net`, annuaires connus) | Simple, aucune page légitime perdue par erreur. | La liste est à compléter à la main à chaque nouvel annuaire ; écarter tout `cloudfront.net` écarte aussi de vrais sites. |

La règle ne vaut que pour une recherche par téléphone : une page qui cite un
email au milieu de numéros reste gardée. Un numéro compté a la forme suisse
`0XX XXX XX XX` ou `+41…`, avec ou sans espaces, points ou tirets.

### WhatsMyName indisponible à la première recherche

WhatsMyName a répondu « indisponible ». La console `/dev` a montré une erreur
`TimeoutError` à 25 secondes, la limite de T7. Les appels suivants ont réussi
en 9 à 17 secondes. Le premier appel est plus lent, probablement parce que les
569 domaines ne sont pas encore résolus (DNS) et que les autres sources
tournent en même temps ; cette cause n'a pas pu être prouvée. Le défaut est
ailleurs : passé 25 secondes, le moteur coupe la source et toutes les réponses
déjà reçues sont perdues.

| Option | Avantages | Inconvénients |
| --- | --- | --- |
| **Délai interne de 20 secondes, résultat partiel (retenu)** | Les comptes déjà trouvés sont montrés ; le moteur attend au plus autant qu'avant. | Les sites pas encore vérifiés ne comptent pas ; la part des sites (seuil « pseudo courant », T4) peut être un peu sous-estimée. |
| Délai du moteur plus long | Un seul chiffre à changer ; tous les sites vérifiés. | Le visiteur attend plus longtemps, et la source reste tout ou rien si le délai est encore dépassé. |

`WMN_DEADLINE_MS` (20 secondes) arrête la file de WhatsMyName et annule les
vérifications en cours, qui comptent comme « inconnu ». Les 5 secondes de
marge sous `callTimeoutMs` (25 secondes, T7) laissent finir la source avant
le moteur. Si aucun site n'a donné de vraie réponse, la source reste en échec
(T20). Une annulation par le moteur reste une erreur.

## T26. Lot 6 : Keybase écarté, Chess.com lu par WhatsMyName

Date : 2026-12-16

Statut : la partie Chess.com est remplacée par T27 (Chess.com est vérifié
par Maigret, pas par WhatsMyName).

Le lot 6 (T20) prévoyait deux nouvelles sources de pseudo, Keybase et
Chess.com. Avant de les coder, la question a été : que gagne un visiteur des
portes ouvertes à les avoir ?

La liste WhatsMyName contient déjà les deux sites, et interroge déjà leur API
(`api.chess.com/pub/player/{pseudo}` et `keybase.io/_/api/1.0/user/lookup.json`).
Le compte est donc déjà trouvé et montré. Une source dédiée n'ajouterait que
les détails du profil.

| Option | Avantages | Inconvénients |
| --- | --- | --- |
| **Keybase écarté, Chess.com lu dans la réponse que WhatsMyName reçoit déjà (retenu)** | Aucune nouvelle source ni requête ; le temps du lot 6 va aux dorks élargis et à LeakCheck, qui touchent plus de visiteurs. | Les comptes prouvés de Keybase ne servent pas de rebond. |
| Deux sources dédiées (T20) | Les preuves de Keybase relient des comptes avec certitude ; profil Chess.com complet. | Deux providers, deux entrées dans `services.ts` et dans le consentement, pour très peu de visiteurs. |
| Rien sur Chess.com non plus | Aucun code. | Le nom et la ville, quand le joueur les a remplis, ne sont pas montrés. |

Keybase : ses preuves relient un compte à GitHub, X, Reddit ou un domaine,
ce qui serait le meilleur rebond possible. Mais le service est presque
abandonné depuis son rachat par Zoom en 2020, et ses utilisateurs sont
surtout des développeurs. Un visiteur de 15 à 20 ans n'y a presque jamais de
compte.

Chess.com : la plateforme est très utilisée par les jeunes depuis 2020. Son
API publique donne l'avatar, le pays, la date d'inscription, et le nom et la
ville seulement si le joueur les a remplis, ce qui est rare. Quand
WhatsMyName trouve un compte, il a déjà la réponse JSON : le nom (A1) et la
ville (C1) y sont lus, comme le nom affiché d'une réponse oEmbed (T10). C'est
à faire seulement si le changement reste petit.

À vérifier sur le panel (`MESURES.md`) : combien de testeurs ont un compte
Chess.com ou Keybase.

## T27. Lot 6 : dorks élargis, Chess.com déjà lu par Maigret

Date : 2026-12-16

### Dork du pseudo

Le dork du pseudo (T11) cherchait sur Instagram, TikTok et Facebook. Il
cherche aussi sur Strava, Twitch, YouTube et Reddit, des plateformes où
beaucoup de jeunes ont un profil public sous leur pseudo. La requête reste
une seule recherche (1 crédit), avec sept `site:` reliés par `OR`. Le filtre
d'adresse suit la même liste ; un sous-domaine (`m.youtube.com`) est accepté.

### Dork du sport

| Option | Avantages | Inconvénients |
| --- | --- | --- |
| **`"{nom}"` limité aux sites de résultats suisses (retenu)** | Les pages trouvées sont des résultats du visiteur ; pas de mot-clé à deviner. | Un club qui publie ses résultats sur son propre site n'est plus trouvé. |
| `"{nom}" club OR résultats OR classement` (T11) | Touche tous les sites. | Beaucoup de pages sans rapport ; le panel n'a rien trouvé de juste. |

Sites retenus (`SPORT_DOMAINS`) : `datasport.com`, `football.ch`,
`swiss-athletics.ch`, `swiss-ski.ch`, `swimrankings.net`. La spec du lot 6
demandait un essai réel avant de changer le dork. Essai du 2026-12-16, sans
donnée du panel (4 crédits) :

- Le nom d'un athlète connu donne 6 pages (articles de `swiss-athletics.ch`) ;
  celui d'une autre athlète connue n'en donne aucune.
- Une recherche sans nom sur ces domaines montre que Tavily indexe des pages
  de résultats individuelles de `results.datasport.com` (une page par coureur
  et par course, nom de famille en premier), des classements en PDF
  (`services.datasport.com`, `live.swimrankings.net`) et des pages de clubs de
  `club.football.ch`.

Des amateurs peuvent donc être trouvés. Le dork n'ajoute plus les cantons :
ces sites sont suisses et leurs pages citent rarement un canton, une relance
coûterait un crédit pour rien. À vérifier avec la mesure du panel.

### Chess.com

T26 disait que WhatsMyName interroge déjà l'API de Chess.com. C'est faux : la
liste WhatsMyName marque Chess.com comme protégé par Cloudflare, et
`usableSites` écarte ces sites (T7). C'est Maigret qui vérifie Chess.com, par
son API (`urlProbe` dans `maigret/sites.json`). Sa dépendance `socid-extractor`
a une règle « Chess.com API » qui lit `name`, `avatar` et `location` ;
`maigret/rules.py` en fait le nom (A1), la photo (A5) et la ville (C1). Le
résultat voulu par T26 existe donc déjà : rien n'est codé pour Chess.com. Pas
encore vérifié avec un vrai compte, car le réseau de l'école intercepte
`api.chess.com` (#67).

## T28. Le nom d'une page s'arrête à la ponctuation

Date : 2026-12-16

Le test du panel avec tous les champs (lot 6) a gardé deux PDF d'articles
scientifiques qui ne parlaient pas du visiteur. Leur liste d'auteurs
contenait, par exemple, « Tiago de Oliveira, Jorge Malheiros » : deux
personnes. Le visiteur s'appelle Tiago De Oliveira Jorge. `nameSideBySide`
(T11) enlevait la ponctuation avant de chercher les mots voisins : il lisait
« tiago de oliveira jorge » et gardait la page.

| Option | Avantages | Inconvénients |
| --- | --- | --- |
| **Couper le texte à la ponctuation, puis chercher le nom dans un seul morceau (retenu)** | Une liste de personnes ne forme plus un faux nom. | La forme « Martin, Léa » (nom, virgule, prénom) n'est plus reconnue. |
| Garder la virgule entre le nom et le prénom (« Martin, Léa ») | Reconnaît cette forme de liste. | « De Oliveira, Jorge » peut être une personne ou la fin d'un nom suivie du début d'un autre : impossible à distinguer, et un inconnu serait montré. |

Le texte est coupé aux virgules, points-virgules, deux-points, barres, puces,
« … », parenthèses, crochets, barres obliques, retours à la ligne, et au
point suivi d'une espace. Le titre et l'extrait sont deux morceaux : le
dernier mot du titre ne touche plus le premier mot de l'extrait.

Dans un morceau, le nom est cherché tel qu'il est saisi, ou nom de famille
d'abord. Comme le prénom et le nom arrivent ensemble, toutes les coupures sont
essayées : pour « Léa De Almeida Costa », « De Almeida Costa Léa » est
reconnu, comme sur une page de Datasport. L'ancienne lecture à l'envers mot
par mot (« Costa Almeida De Léa ») ne correspond à aucune façon d'écrire un
nom et n'est plus acceptée.

Même test : le vrai PDF du visiteur, trouvé quand seul le nom était saisi,
n'est pas revenu avec tous les champs. Le dork PDF part d'abord avec les
cantons, et n'est relancé sans eux que s'il n'a rien gardé (T11) ; les deux
faux PDF l'empêchaient d'être relancé. Tavily ne rend pas toujours les mêmes
pages d'un appel à l'autre (#107). À revérifier avec cette correction.

## T29. LeakCheck, deuxième source de fuites, par email et par pseudo

Date : 2026-12-16

Statut : retenu, en attente de l'accord de l'enseignant (#62). Sans accord,
la source se retire en enlevant une ligne de `registry.ts`.

LeakCheck propose une API publique gratuite, sans clé, utilisable aussi pour
un usage commercial (documentation lue le 2026-12-16 sur
`docs.leakcheck.io`). Elle accepte un email, l'empreinte SHA-256 d'un email
coupée à 24 caractères, ou un pseudo. Elle renvoie le nom et le mois de
chaque fuite, et les catégories de données exposées sur l'ensemble des
fuites, jamais les données elles-mêmes. Limite : 1 requête par seconde ; au
delà, HTTP 429. Seule condition : un lien « Powered by LeakCheck » sur le
site. Essai réel du 2026-12-16 : une recherche sans résultat répond HTTP 200
avec `{"success": false, "error": "Not found"}`, et une date peut être vide.

| Option | Avantages | Inconvénients |
| --- | --- | --- |
| **LeakCheck public, email en empreinte et pseudo (retenu)** | Gratuit, sans clé ; plus à jour que XposedOrNot sur 2026 (`SOURCES.md`, section 1.2) ; la seule source de fuites par pseudo. | Une fuite trouvée par pseudo peut être celle d'un homonyme ; 1 requête par seconde. |
| XposedOrNot seul | Rien à ajouter. | Une seule liste de fuites, par email seulement. |

Règles :

- L'email n'est jamais envoyé : seule son empreinte part, comme pour Gravatar.
  Le pseudo part tel quel. Un pseudo de moins de 3 caractères n'est pas
  envoyé (l'API le refuse).
- Les appels attendent leur tour, 1,1 seconde entre deux appels, pour tout le
  serveur. Un 429 arrête la source pour l'enquête (T4).
- Pour chaque fuite : son nom (H1), l'année et le domaine si le nom en est
  un. Les catégories de données ne sont pas gardées : elles valent pour
  toutes les fuites, et diraient à tort qu'un mot de passe a fui sur un site.
  Le nombre de fiches n'est pas gardé.
- `Source` reçoit `existenceOnly`, vrai pour une source qui dit seulement
  qu'une fuite contient l'identifiant. Trouvée par l'email saisi, une fuite
  est confirmée. Trouvée par un pseudo rare, elle devient une carte « à
  confirmer », qui garde le nom de la fuite : « As-tu eu un compte sur ce
  site ? ». Un nom de fuite et sa date ne disent rien d'une personne. Trouvée
  par un pseudo courant, elle est comptée « possible » et n'est pas montrée.
- Les cartes de fuites forment un quatrième groupe, après les comptes.
- XposedOrNot et LeakCheck nomment la même fuite autrement (`Adobe`,
  `adobe.com`) : deux H1 sont la même fuite si leurs noms sont égaux sans
  majuscules ni extension de domaine finale.
- Le lien « Powered by LeakCheck » s'affiche avec les cartes à confirmer, sur
  la page des résultats et dans la console `/dev`, dès qu'une valeur vient de
  LeakCheck, comme la mention de search.ch (`SourceCredits`).
- Pas d'arc sur le globe : aucune source sûre pour son siège.

Le réseau de l'école laisse passer `leakcheck.io` (essai du 2026-12-16).

Affichage des fuites sur la page des résultats, après un essai avec de vraies
données le 2026-12-16 :

- Sous chaque fuite, en rouge, « Données exposées » donne les catégories reçues de
  XposedOrNot (email, mot de passe, téléphone…). Une fuite connue de LeakCheck
  seul affiche « non précisées », pour la raison donnée plus haut.
- Le bouton « voir » n'apparaît plus quand la valeur n'est jamais masquée
  (nom d'une fuite, date d'une infection) : il ne montrait rien de plus.
- La jauge d'un thème dit ce qu'elle compte : « 1 type d'info sur 2 ». Seul,
  « 1 sur 2 » se lisait comme « 1 fuite sur 2 ». Dans le thème des fuites,
  seuls H1 et H5 ont une source : le contenu des fuites est écarté (T14).

## T30. Le dork PDF part en premier, sans cantons

Date : 2026-12-16

Statut : la partie « sans cantons » est remplacée par T32 ; le dork PDF part
toujours en premier.

Essai avec de vraies données le 2026-12-16 : avec le nom seul, le PDF qui
cite le visiteur est trouvé ; avec tous les champs, il ne l'est plus.

Tavily a 10 recherches par enquête (T5). La recherche par email, celle par
téléphone et celles des identifiants trouvés en route passent avant les
dorks. Les dorks partent ensuite dans l'ordre de la liste, puis les relances
sans cantons. Le dork PDF était le dernier dork, et sa relance la dernière
recherche : avec tous les champs, il ne restait plus de recherche pour elle.
Depuis T28, la recherche avec cantons ne garde plus les PDF d'homonymes, donc
la relance était nécessaire. Le PDF du visiteur ne cite aucun canton.

| Option | Avantages | Inconvénients |
| --- | --- | --- |
| **Dork PDF en premier des dorks du nom, sans cantons (retenu)** | Une seule recherche, qui part avant les autres dorks du nom ; c'est le dork qui a trouvé une vraie page pendant les essais. | Sans cantons, plus de PDF étrangers ; le filtre du nom (T28) les écarte s'ils ne contiennent pas le nom complet. |
| Relances avant les autres dorks | Garde les cantons. | Deux recherches pour un seul dork, et l'ordre des envois devient difficile à suivre. |
| Plus de 10 recherches par enquête | Rien à réordonner. | Le quota gratuit de Tavily est compté pour les portes ouvertes (`BUDGET.md`). |

Le dork PDF passe aussi avant LinkedIn, le sport et la presse pour la limite
de 3 cartes de mot-clé par enquête (T11) : ses pages sont comptées en premier.

Le même jour, T31 monte aussi la limite à 12 recherches au premier tour, avec
le quota de janvier réservé aux portes ouvertes.

## T31. Sport et presse en une recherche, 12 recherches Tavily au premier tour

Date : 2026-12-16

Statut : la fusion du sport et de la presse est remplacée par T34 ; la
limite de 12 recherches reste.

Chaque dork ajouté (pseudo, LinkedIn, sport) remettait en danger les derniers
dorks de la liste : la limite a déjà été montée de 6 à 8, puis à 10 (T5), et
le dork PDF a encore sauté le 2026-12-16 (T30).

Les dorks sport (G1) et presse (G3) envoyaient la même requête, `"{nom}"`,
avec deux listes de sites. Ils partent maintenant en une seule recherche sur
les deux listes, sans cantons : les sites sont suisses, et une page de
résultats cite rarement un canton. Une page trouvée sur un site de résultats
est classée G1, une autre G3. Une enquête complète économise ainsi une
recherche, et la relance du dork presse disparaît.

La limite passe de 10 à 12 recherches au premier tour, 2 au deuxième : 14 par
enquête au plus. Le quota de janvier (1000 crédits) est réservé aux portes
ouvertes : il suffit pour environ 70 enquêtes complètes, et une enquête sans
email ni téléphone en utilise bien moins.

| Option | Avantages | Inconvénients |
| --- | --- | --- |
| **Fusion sport et presse, limite à 12 (retenu)** | Une recherche de moins par enquête ; aucun nouveau service. | Moins d'enquêtes complètes possibles sur le quota (environ 70 au lieu de 80). |
| Deuxième moteur (Serper) pour les dorks | Un budget à part pour les dorks ; résultats Google, où `site:` et `filetype:` fonctionnent. | Une source de plus à coder et à annoncer au visiteur, l'accord de l'enseignant à demander ; 2500 requêtes gratuites une seule fois. |

Serper reste la solution de repli si les dorks manquent encore de
recherches pendant les essais de janvier.

## T32. Le dork PDF garde les cantons

Date : 2026-12-16

Remplace la partie « sans cantons » de T30. Essai du 2026-12-16 avec le nom
seul, après T30 et T31 : le PDF qui cite le visiteur n'est plus trouvé.

Ce PDF est une revue de presse d'une école professionnelle : une liste de
diplômés écrite « Nom Prénom, Localité. ». Le nom y est écrit nom de famille
d'abord, ce que le filtre du nom accepte (T28), et le mot « Jura » y figure
18 fois. Avant T30, la recherche avec cantons, `(Neuchâtel OR Vaud OR Genève
OR Fribourg OR Valais OR Jura)`, était celle qui le trouvait : avec le nom
seul, elle gardait déjà des pages, et la relance sans cantons ne partait pas.
La conclusion de T30, « le PDF du visiteur ne cite aucun canton », était
fausse : elle venait d'un raisonnement, pas d'un essai.

Le dork PDF repart donc avec les cantons, puis sans eux s'il ne garde rien.
Il reste le premier des dorks du nom (T30), et sa relance passe avant celle
de LinkedIn. Avec 12 recherches au premier tour (T31), une enquête complète a
la place pour les deux.

Un test garde ce format de liste (avec des noms inventés) dans
`name-match.test.ts`.

## T33. Serper, deuxième moteur de recherche pour les dorks du nom et du pseudo

Date : 2026-12-18

Statut : retenu, en attente de l'accord de l'enseignant (#62), comme
LeakCheck : un service de plus reçoit le nom et le pseudo du visiteur.

T30, T31 et T32 ont tous réglé le même problème : Tavily a un seul plafond de
recherches par enquête, partagé entre l'email, le téléphone, les identifiants
trouvés en route et tous les dorks. Chaque dork ajouté prend la place d'un
autre. Un deuxième moteur donne aux dorks du nom et du pseudo leur propre
plafond.

| Option | Avantages | Inconvénients |
| --- | --- | --- |
| **Serper, partage par genre de dork (retenu)** | Résultats Google, où `site:` et `filetype:` fonctionnent ; 2500 recherches gratuites sans carte bancaire ; chaque moteur a son plafond. | 2500 recherches une seule fois, pas chaque mois ; un service de plus annoncé au visiteur. |
| Serper, un moteur sur deux à chaque enquête | Les crédits s'usent au même rythme. | Deux visiteurs avec les mêmes informations auraient des résultats différents ; une enquête n'a qu'un plafond. |
| Exa | Crédit gratuit chaque mois. | Recherche par le sens, moins sûre pour un nom exact. |
| Linkup | 20 USD par mois. | Exige un email professionnel. |

Règles :

- Avec `SERPER_API_KEY`, Serper envoie les dorks du nom (PDF, LinkedIn, sport
  et presse) et du pseudo. Tavily garde l'email, le téléphone et les dorks avec
  une valeur confirmée (nom et ville, employeur ou école). Sans la clé, Tavily
  fait tous les dorks, comme avant.
- Serper a au plus 6 recherches par enquête : les 4 dorks et les 2 relances
  sans cantons (PDF, LinkedIn). Tavily garde ses 12 (T31), qui servent
  maintenant surtout à l'email, au téléphone et aux identifiants trouvés.
- Serper n'a pas de liste de sites à envoyer comme Tavily : la liste des sites
  de sport et de presse devient `(site:… OR site:…)` dans la requête. Le filtre
  des pages vérifie toujours l'adresse.
- La liste des dorks, le filtre des pages et la boucle d'envoi et de relance
  sont communs aux deux moteurs (`src/server/providers/dorks.ts`).
- Serper ne reçoit que le nom et le pseudo. Une page n'est gardée qu'avec son
  adresse et son titre, comme pour Tavily.
- Le code de Serper quand les crédits sont épuisés n'est pas documenté : un
  429 arrête la source (T4), un autre code arrête seulement les dorks de cette
  enquête. À vérifier avec la vraie clé.
- Pas d'arc sur le globe : aucune source sûre pour son siège.

Pas encore essayé avec une vraie clé : les tests utilisent des réponses
inventées.

## T34. Plus de recherches avec Serper, 5 cartes de mot-clé

Date : 2026-12-18

Statut : l'ajout des fichiers Excel et Word est retiré par T35.

Serper fonctionne avec la vraie clé (essai du 2026-12-18 : le PDF du
visiteur est trouvé par Google). Ses 2500 recherches gratuites laissent de la
place pour chercher plus. Ajouts, à essayer pendant les tests de janvier :

| Ajout | Pourquoi | Champ |
| --- | --- | --- |
| Email et téléphone aussi sur Google (Serper) | Google connaît plus de pages que Tavily. Une page qui cite l'email ou le numéro concerne le visiteur. | I1 |
| Pseudo rare seul, sans liste de sites | Forums, classements de jeux, profils hors des 7 plateformes. Un pseudo rare désigne une personne. | I1 |
| Nom dans l'ordre nom puis prénom | Les listes de diplômés et de résultats l'écrivent ainsi (« De Oliveira Jorge Tiago, Tramelan. », T32). | Selon le site ou le fichier |
| Documents Excel et Word avec les PDF | Listes de membres et de résultats de clubs. | I3 |
| Nom sur Instagram, TikTok et Facebook | Beaucoup de jeunes y ont un profil à leur vrai nom. | F2 |
| Presse du Jura et de Neuchâtel (RFJ, Le Quotidien Jurassien, Journal du Jura, RTN) | Le PDF du visiteur venait d'une revue de presse de la région. | G3 |

Règles :

- Les pages trouvées par le nom seul sont des cartes « à confirmer ». La
  limite passe de 3 à 5 cartes de mot-clé par enquête : avec 3, les nouveaux
  dorks n'auraient fait que se disputer les mêmes places. La règle de
  confidentialité de `CLAUDE.md` est changée en conséquence. Les cartes
  suivent l'ordre des dorks : documents, nom à l'envers, LinkedIn, sport,
  presse, réseaux sociaux.
- Le prénom et le nom arrivent séparés dans la requête : la route
  `/api/search` donne au moteur le nom à l'envers (`reversedName`), qui le
  passe aux dorks. La page trouvée est classée selon son site (sport, presse)
  ou son fichier (PDF, Excel, Word), sinon en I1.
- Le sport et la presse repartent en deux recherches (remplace la fusion de
  T31) : avec Serper, les sites sont écrits dans la requête (`site:… OR
  site:…`), et Google ne lit que 32 mots. Sans clé Serper, Tavily paie une
  recherche de plus.
- Serper accepte l'email et le téléphone, avec le même filtre que Tavily
  (`web-pages.ts`, déplacé du dossier de Tavily). Une page trouvée par les
  deux moteurs devient un seul constat.
- Serper passe à 16 recherches par enquête au plus : l'email, le téléphone
  et quelques identifiants trouvés, puis 8 dorks et 3 relances. Les 2500
  recherches suffisent pour environ 150 enquêtes complètes.
- Le dork du pseudo seul ne part que pour un pseudo rare : un pseudo courant
  ramènerait les pages d'autres personnes.

Limites :

- Sans clé Serper, Tavily fait tous ces dorks avec ses 12 recherches : les
  derniers (presse, réseaux sociaux) sautent quand l'email et le téléphone
  ont déjà pris des recherches.
- Tavily n'a pas été essayé avec `(filetype:pdf OR filetype:xlsx OR
  filetype:docx)` : la recherche de documents est maintenant faite par Serper.

## T35. PDF seuls, liens de redirection Google écartés

Date : 2026-12-18

Essai avec de vraies données le 2026-12-18, après T34 : presque rien n'est
trouvé, et plus le PDF du visiteur. Deux causes, vues avec un nom public
(pas les données du visiteur) :

- Avec `(filetype:pdf OR filetype:xlsx OR filetype:docx)`, Google ne
  respecte plus le filtre : il renvoie des pages web, et le PDF du visiteur
  sort des 10 premiers résultats. Avec `filetype:pdf` seul, le filtre marche.
  L'ajout des fichiers Excel et Word de T34 est retiré.
- Serper renvoie parfois un lien `https://www.google.com/goto?url=…` au lieu
  de l'adresse de la page (6 résultats sur 10 dans un essai). Ce lien ne se
  lit pas : Google répond HTTP 400 quand on le suit. Le site de la page ne
  peut pas être vérifié (LinkedIn, presse, réseaux sociaux), et la carte
  montrerait une adresse Google. Ces résultats sont écartés.

Les autres ajouts de T34 restent, à juger au prochain essai.

## T36. Une recherche refusée ne bloque plus les autres dorks

Date : 2026-12-18

Essai avec de vraies données le 2026-12-18, après T35 : Serper est en échec
sur le nom et ne trouve rien, pas même le PDF du visiteur.

Cause, retrouvée avec des valeurs inventées : l'offre gratuite de Serper
refuse une expression entre guillemets qui ressemble à un nom de domaine
(`"lea.martin"`, `"exemple.ch"`) avec HTTP 400 et le message « Query pattern
not allowed for free accounts ». Sans guillemets, ou avec un @ (un email), la
recherche passe. Le pseudo du visiteur contenait un point : le dork du pseudo,
le premier de la liste, était refusé. Et la boucle des dorks s'arrêtait à la
première erreur, donc aucun dork du nom ne partait.

Règles :

- Serper envoie sans guillemets une expression d'un seul mot qui contient un
  point (`lea.martin`). Le filtre des pages vérifie toujours que le pseudo est
  dans l'adresse ou le texte.
- Une erreur ne fait perdre que son dork : la boucle passe au suivant. Seuls
  un quota atteint ou un arrêt de l'enquête (délai, visiteur parti) arrêtent
  la liste. La source est quand même marquée en échec dans `/dev`.

## T37. Les listes de personnes des réseaux sont écartées

Date : 2026-12-18

Essai avec de vraies données le 2026-12-18 : le dork du nom sur les réseaux
sociaux (T34) a montré une page Facebook qui liste les profils de toutes les
personnes portant ce nom. Une telle page montre des inconnus, jamais le
visiteur seul : c'est l'exposition de tiers que la règle de confidentialité
interdit (`ARCHITECTURE.md`, section 2).

| Option | Avantages | Inconvénients |
| --- | --- | --- |
| **Écarter les adresses des listes de personnes connues (retenu)** | Simple ; vaut pour tous les dorks ; un profil d'une seule personne reste. | Une liste d'un autre site, pas encore connue, passerait encore. |
| Retirer le dork des réseaux sociaux | Plus aucune liste de ce dork. | Perd les profils des visiteurs à leur vrai nom. |
| Ne garder qu'un profil (forme de l'adresse par réseau) | Plus strict. | Une règle par réseau à tenir à jour. |

Adresses écartées : `facebook.com/public/` et `/directory/`,
`linkedin.com/pub/dir/` et `/directory/`, `instagram.com/explore/`,
`tiktok.com/discover` et `/search`. Une liste nouvelle trouvée pendant les
essais est ajoutée à `PEOPLE_LISTS` (`src/server/providers/dorks.ts`).

Un PDF qui liste des diplômés reste gardé : il cite le visiteur dans un
document précis, et seuls son adresse et son titre sont montrés.

## T38. Labo « Enquête sur Léo » : un faux compte de réseau social

Date : 2026-12-09

Le deuxième labo (#104) fait mener au visiteur une petite enquête OSINT sur le
compte public de Léo Varenne, 20 ans, foot et informatique, sur Clix, un
réseau inventé. Le visiteur parcourt 6 publications et 6 stories à la une
(22 images), puis répond à 7 questions : où Léo travaille, où il habite,
quand son appartement est vide, quels soirs il n'est pas chez lui, sa date de
naissance, le prénom de sa mère et son mot de passe probable. Après chaque
réponse, les publications et stories qui la trahissaient sont surlignées.

Le premier essai, avec 12 publications et 4 questions, était trop facile :
les indices sont passés dans les stories, qu'il faut ouvrir une par une, et
les mauvais choix sont proches du bon (« Rue des Vergers 21 », « Rocky2005! »).
Le labo dure ainsi 5 à 6 minutes, un peu plus que les 3 à 5 minutes du
guide 07 (choix d'Enzo). Le
détail est dans `superpowers/specs/2026-12-09-labo-enquete-design.md`.

Le personnage est un jeune, pas un parent : le public des portes ouvertes est
jeune. Tout est inventé : la personne, la ville de Montaval (NPA 2099), le
club, l'entreprise Novatek et l'adresse.

### Forme du labo

| Option | Avantages | Inconvénients |
| --- | --- | --- |
| **Profil complet et questions guidées à choix multiple (retenu)** | Ressemble à un vrai compte de jeune ; tient en 5 à 6 minutes ; chaque réponse montre la photo qui la donnait. | Le visiteur est guidé : il cherche moins par lui-même. |
| Fiche libre à remplir en cliquant les détails des images | Plus proche d'une vraie enquête. | Trop long pour un stand, et les plus jeunes restent bloqués. |
| Capture d'écran figée d'un profil | Le plus simple. | Aucune story à ouvrir, aucun indice à surligner. |

### Images et réseau

Les 28 images ont été générées par Enzo avec ChatGPT : aucune vraie personne
et aucun vrai lieu reconnaissable. Les textes qui servent d'indice (badge,
étiquette du colis, plaque de rue, carte d'embarquement, post-it) sont écrits
dans les images ; les légendes et les commentaires sont dans
`src/app/labos/enquete/profile.ts`. Les images sont converties en WebP, au
plus 1080 pixels de large (3,2 Mo pour les 28), dans `public/labos/enquete/`,
et affichées sans le serveur d'images de Next.js (`unoptimized`) : elles sont
déjà réduites.

Le réseau s'appelle Clix, avec son propre nom et son propre logo. La mise en
page (photo, compteurs, bio, stories à la une, grille de 3 colonnes) est
celle de tous les réseaux, mais le site de l'école n'imite ni le nom ni le
logo d'un vrai service. Le gâteau d'anniversaire a été refait avec des sodas,
pour le public jeune. Les logos de marques sur les vêtements (maillots,
crampons) restent : ils sont réalistes et n'imitent aucun service.

Les stories avancent au clic ou à la flèche, sans minuterie : le visiteur lit
à son rythme, et rien ne bouge avec `prefers-reduced-motion`. Les fenêtres de
publication et de story sont des `<dialog>` natifs, comme les autres
fenêtres du site.
