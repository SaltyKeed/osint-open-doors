# OSINT Open Doors

Site des portes ouvertes du CPNE pour former les visiteurs à leurs données en
ligne (`docs/DECISIONS.md`, T19). Il a deux parties : OSINT, la recherche de la
fiche du visiteur, et LABOS, des exercices courts et indépendants. Lire
`docs/guide/07-creer-un-labo.md` avant de créer un labo.

La partie OSINT est un outil d'enquête. Un volontaire saisit ses
propres informations (email, téléphone, pseudo, nom et prénom) sur un PC de
l'école. L'outil rebondit d'une information à l'autre et reconstitue sa fiche
de vie à partir de ce qui est public et légal, avec un plan d'action
(`docs/DECISIONS.md`, T1). Le moteur d'enquête, l'accueil (saisie, enquête,
cartes à confirmer) et la page des résultats sont en place (T23, T24).

Projet scolaire mené par deux élèves qui veulent apprendre : en codant, explique
le pourquoi de chaque choix (pattern, bibliothèque, structure) en quelques
phrases.

## Architecture

Lire `docs/ARCHITECTURE.md` avant de créer un fichier, d'ajouter une dépendance
ou de toucher à un provider. Il décrit l'architecture en place : structure
ports & adapters, stack, exécution. Il est mis à jour quand le code change.

`docs/DECISIONS.md` garde les options comparées et la raison de chaque choix.
Une nouvelle décision (dépendance, changement de structure, nouveau provider)
y est ajoutée à la fin, numérotée avec le préfixe T (T1, T2…) et datée.

Toute modification (code, configuration, Docker, agents, variables
d'environnement, organisation) met à jour la documentation concernée dans la
même pull request : `README.md`, `docs/ARCHITECTURE.md`, `docs/DECISIONS.md`,
`docs/DEVSECOPS.md` (workflows, Dependabot, réglages GitHub), `CLAUDE.md`,
`.env.example`. La documentation décrit toujours l'état actuel du
projet.

`docs/CADRAGE.md` définit la cible de l'enquête (fiche de vie), la matrice de
rebond et les niveaux de confiance. Le lire avant tout travail sur le moteur
d'enquête, une source ou l'affichage. `docs/SOURCES.md` est le catalogue des
sources : une source absente du catalogue n'est pas appelée par l'outil. Une
source de l'enquête a aussi son entrée dans `src/shared/services.ts`
(consentement, et son siège pour le globe de l'accueil, T23) ; un service
appelé par un labo n'y est pas (T22).

Depuis `docs/DECISIONS.md`, T14, l'outil utilise seulement des sources
ouvertes, gratuites et légales : aucun service payant n'est souscrit ni
intégré, et le contenu des fuites (fiches, mots de passe) est écarté.
`docs/BUDGET.md` le rappelle (budget de zéro).

`docs/IDEES.md` garde les idées d'amélioration pas encore décidées. Une idée
retenue devient une décision dans `docs/DECISIONS.md` et est retirée de ce
fichier.

Le site et le service Maigret (`maigret/`, Python, testé avec `unittest`)
tournent dans Docker compose : `docker compose up --build`. Maigret n'est
joignable que par le site, sur le réseau interne `backend` ; aucun de ses
ports n'est publié (`docs/ARCHITECTURE.md`, section 6, T15).

Next.js 16 change des API connues : avant d'écrire du code Next.js, lire
les règles de @AGENTS.md (fichier généré par Next.js).

## Invariants de confidentialité

Ils s'appliquent à tout le code, sans exception. Détail et justification :
`docs/ARCHITECTURE.md`, section 2.

- Les mappers des providers construisent les objets du domaine à partir d'une
  liste blanche de champs. La réponse brute reste dans le dossier du provider.
- Une fiche trouvée par nom est détaillée seulement si elle contient aussi le
  téléphone ou l'email saisi par le visiteur. Sinon, seul un total est affiché.
  Exception décidée (T13) : un annuaire qui connaît au plus 3 personnes de ce
  nom les montre comme cartes « à confirmer », avec l'adresse, le temps que le
  visiteur choisisse la sienne. Autre exception (T6, T11) : une page trouvée
  par un dork est montrée (adresse et titre) si elle contient le nom saisi et
  une deuxième information, au plus 5 cartes de mot-clé par enquête (T34).
- Les valeurs affichées sont masquées (`+41 79 ••• •• 42`).
- Les données personnelles vivent uniquement en mémoire, le temps de la
  requête. Pas de base de données, de fichier, de cookie ni de `localStorage`.
- Les logs et messages d'erreur contiennent des identifiants techniques
  (provider, code HTTP), jamais une saisie du visiteur ni un corps de réponse.
- La recherche passe par un `POST` ; l'URL reste sans donnée personnelle.
- Le code qui utilise une clé API est dans `src/server/` et importe
  `server-only`.
- Les fixtures de test sont inventées.

## Conventions

- Code (identifiants, commentaires) en anglais ; documentation et interface en
  français.
- TypeScript strict. Toute donnée externe (saisie, réponse d'API) passe par un
  schéma zod.
- Logique métier dans `src/server/domain/`, sans appel réseau, testée avec
  Vitest. Tests écrits avant le code pour les mappers et le domaine.

## Style des documents

Documentation sobre et factuelle, comme écrite par les élèves : phrases simples,
texte brut sans emoji, sections séparées uniquement par des titres. Dans les
tableaux comparatifs, l'option choisie est marquée « (retenu) ».

Les diagrammes (flux, architecture, décisions) sont écrits en Mermaid, dans un
bloc `mermaid`, dans le document qui les explique : GitHub les affiche et ils
changent avec le texte. Pas de dossier de diagrammes séparé.

La CI vérifie les fichiers de `docs/` avec markdownlint et lychee : tableaux au
format `| --- | --- |` (un espace autour de chaque `|`), langage indiqué sur
chaque bloc de code (`text` pour un schéma), liens et ancres valides.

## Outils Claude

Sous-agents dans `.claude/agents/`, plugins déclarés dans
`.claude/settings.json`.

| Tâche | Outil |
| --- | --- |
| Rédiger ou relire un document | Sous-agent `technical-writer` |
| Préparer une étape de travail | Skill `superpowers:writing-plans` |
| Provider, mapper, logique du domaine | Skill `superpowers:test-driven-development` |
| Interface (parcours, mise en page) | Sous-agent `ux-architect`, puis skill `frontend-design` |
| Identité visuelle (couleurs, cartes, jauge) | Sous-agent `ui-designer` |
| Coder une partie de l'interface | Par défaut, Claude guide les élèves ; sur leur demande, il délègue au sous-agent `frontend-developer` |
| Docker, CI | Sous-agent `devops-automator` |
| Nouvelle décision ou terme du domaine | Skill `mattpocock-skills:domain-modeling` |
| Bug qui résiste | Skill `superpowers:systematic-debugging` |
| Relecture avant pull request | Skills `code-review` et `security-review` |
| Fin de tâche | Skill `superpowers:verification-before-completion` (tests et build passent) |

## Organisation

- `main` est la branche de référence. Chaque fonctionnalité ou correction a sa
  propre branche créée depuis `main` (`feat/…`, `fix/…`, `docs/…`, `chore/…`),
  intégrée par une pull request.
- Tiago est responsable du dépôt : il relit et approuve les pull requests
  d'Enzo, et peut fusionner les siennes sans approbation. Les checks
  `gitleaks-scan` et `app-checks` doivent passer. Détail : `docs/DEVSECOPS.md` et
  `docs/DECISIONS.md`, D14.
- La branche `research` sert uniquement au démarrage du projet ; elle n'est plus
  utilisée une fois fusionnée dans `main`.
- Commits, push et pull requests : par défaut, Claude donne les commandes
  `git add`, `git commit` et `git push` avec une suggestion de message, et
  l'élève les lance. Un élève peut autoriser Claude à créer la branche,
  commiter, pousser et ouvrir la pull request avec `gh` en l'indiquant dans son
  `CLAUDE.local.md`.
- Messages de commit en anglais, style Conventional Commits. Ni les commits ni
  les pull requests ne mentionnent Claude ou l'IA : l'attribution automatique
  est désactivée dans `.claude/settings.json` (clé `attribution`).
- Avant de commencer un travail, vérifier que `main` et la branche en cours sont
  à jour avec GitHub (`git fetch`, puis `git pull` si nécessaire).
- Tâches suivies dans les GitHub Issues, avec un responsable assigné, et
  dans le projet GitHub `OSINT-Open-Doors`. Le champ `Status` (Backlog,
  Ready, In progress, In review, Done) donne l'avancement.
- Le prototype d'Enzo sert à tester des idées. Ses issues ont le statut
  `Prototyping` et ses pull requests ne sont jamais fusionnées dans `main`.
  Une idée retenue est refaite dans le socle, avec sa propre issue.
- Préférences personnelles dans `CLAUDE.local.md` (non versionné).
