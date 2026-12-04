# Maigret et Docker compose : plan de mise en œuvre

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** `docker compose up --build` lance le site et un conteneur Maigret joignable seulement par le site ; les comptes trouvés par Maigret arrivent dans la piste au fil de l'eau.

**Architecture:** un service Python (`maigret/`) expose `POST /search` et `POST /profile` sur le réseau `backend` (`internal: true`), sans port publié. Le site, dans son propre conteneur, l'appelle par une nouvelle source `maigret` sur le port `Source`. Le moteur envoie les événements de chaque source dès qu'elle répond.

**Tech Stack:** Next.js 16, TypeScript strict, Vitest, zod ; Python 3.12, bibliothèque Maigret (version figée), `unittest` ; Docker compose.

**Spec:** `docs/superpowers/specs/2026-12-04-maigret-docker-design.md` (remplace la section « Lot 5 » de `2026-12-01-ma-fiche-design.md`). Issues #100, #33 (partie Docker).

## Global Constraints

- Lire `CLAUDE.md`, `AGENTS.md`, `docs/ARCHITECTURE.md` (sections 2 et 6) et la spec avant de coder.
- Code et commentaires en anglais ; docs en français.
- Tests écrits avant le code (Vitest côté Node, `unittest` côté Python) ; fixtures inventées ; aucune nouvelle dépendance npm ; côté Python, seulement Maigret.
- Aucun log avec une saisie ou une réponse, ni dans le site ni dans Maigret (`logging: driver: none` pour Maigret).
- Maigret : aucun port publié, réseaux `backend` (`internal: true`) et `egress` seulement. Site : port `127.0.0.1:3000:3000` seulement.
- Conteneurs non-root, `read_only: true`, `tmpfs`, aucun volume ; `.env*` jamais dans une image.
- Délai de Maigret : au plus 45 secondes au total.
- Ne pas commiter ni pousser sans demande de Tiago. Aucune mention de Claude ou de l'IA.
- Docs sobres, sans emoji ni `---`, tableaux `| --- |`, schémas en Mermaid, fins de ligne LF.

## Review Focus

- `/profile` reçoit une adresse d'un autre domaine, une IP, un port ou `http://localhost` : refusée par Maigret lui-même (SSRF). Tâche 3.
- Le même compte trouvé par WhatsMyName (`https://www.site.ch/lea/`) et par Maigret (`http://site.ch/lea`) : une seule carte. Tâche 5.
- Réseau de l'école qui bloque tout : la piste dit « indisponible », pas « rien trouvé ». Tâches 3 et 6.
- Une source lente (Maigret, 45 s) ne retarde pas l'affichage de GitHub ou de WhatsMyName sur le même pseudo. Tâche 4.
- Une saisie du visiteur dans les logs de `docker compose logs` : aucune. Tâches 3 et 7.

### Task 1: Essai de faisabilité de Maigret

**Files:**

- Create: `maigret/requirements.txt` (Maigret à une version exacte), `maigret/spike.py` (jetable, supprimé à la fin de la tâche)

- [ ] **Step 1: Installer la version choisie dans un environnement virtuel** (`python -m venv`, hors du dépôt) et lire son code source pour trouver : comment charger une base de sites externe ; comment couper la mise à jour automatique de la base ; où elle écrit (cache, rapports).
- [ ] **Step 2: Lancer une recherche avec un pseudo inventé sur une base de 20 sites**, avec le dossier de travail en lecture seule (`chmod -w` ou conteneur `--read-only` avec `tmpfs /tmp`). Attendu : la recherche se termine, rien n'est écrit hors de `/tmp`, aucune requête vers le dépôt de Maigret pour mettre à jour la base.
- [ ] **Step 3: Noter le résultat dans le ledger.** Si l'un des trois points échoue, s'arrêter et en parler à Tiago (la spec le demande). Sinon, supprimer `spike.py`.

### Task 2: Liste de sites figée

**Files:**

- Create: `maigret/build_sites.py`, `maigret/sites.json`, `maigret/test_build_sites.py`

**Interfaces:**

```python
def keep_site(name: str, site: dict) -> bool: ...
def build(data: dict) -> dict:  # same format as Maigret's data.json, filtered
```

- [ ] **Step 1: Tests** (`python -m unittest maigret/test_build_sites.py`) : un site avec le tag `porn`, `dating` ou `gambling` est retiré ; `disabled: true` retiré ; un site avec `protection` retiré ; un site qui demande une activation retiré ; un site ordinaire gardé ; un réseau social est gardé seulement s'il est dans la liste `CHECKED_SOCIAL` du script. Attendu : FAIL avant le code.
- [ ] **Step 2: Écrire `keep_site` et `build`** ; le script lit le `data.json` installé avec Maigret et écrit `sites.json` trié par nom.
- [ ] **Step 3: Essai réel des réseaux sociaux** (Instagram, Facebook, TikTok, LinkedIn, Discord, X, Threads, Snapchat, YouTube, Pinterest, Telegram) : un compte public connu doit être trouvé, un pseudo inventé doit être absent, sans connexion. Remplir `CHECKED_SOCIAL` avec ceux qui passent ; noter chaque résultat pour T15.
- [ ] **Step 4: Essai avec deux pseudos inventés** sur toute la liste ; ajouter les sites qui « trouvent » à une liste `FALSE_POSITIVES` du script et relancer. Attendu : 0 compte pour les deux pseudos.
- [ ] **Step 5: Tests verts, `sites.json` écrit.**

### Task 3: Service Maigret

**Files:**

- Create: `maigret/server.py`, `maigret/rules.py`, `maigret/test_rules.py`

**Interfaces:**

```python
# rules.py: pure, tested
def clean_pseudo(value: object) -> str | None   # same rule as normalizePseudo: trim, leading @, lower, [a-z0-9._-]{1,40}
def allowed_profile_url(value: object, hosts: set[str]) -> str | None   # https only, host in hosts, no port, no user, not an IP
def to_account(site_name: str, url: str, ids: dict) -> dict   # whitelist: site, url, name?, photo? (https), location?, bio?
```

| Route | Réponse |
| --- | --- |
| `POST /search` `{"pseudo"}` | `200 {"accounts": [...]}` ; `400` pseudo invalide ; `502` si aucun site n'a répondu ; `504` délai dépassé |
| `POST /profile` `{"url"}` | `200 {name?, photo?, location?, bio?}` ; `400` adresse refusée ; `404` rien lu |

- [ ] **Step 1: Tests de `rules.py`** : `clean_pseudo(" @Lea_Test ")` donne `"lea_test"` ; `"a b"`, `""`, 41 caractères, `None` donnent `None`. `allowed_profile_url` refuse `http://site.ch/x`, `https://autre.ch/x`, `https://site.ch:8443/x`, `https://user@site.ch/x`, `https://127.0.0.1/x`, `https://localhost/x` ; accepte `https://site.ch/lea`. `to_account` ne garde que les clés de la liste blanche et retire une photo `http:`.
- [ ] **Step 2: Lancer les tests.** Attendu : FAIL.
- [ ] **Step 3: Écrire `rules.py`, puis `server.py`** avec un serveur HTTP déjà installé par Maigret (aiohttp). Base chargée depuis `sites.json` au démarrage ; mise à jour automatique coupée ; délai total 45 s au plus ; aucun `print` ni log de saisie ; `/profile` résout le domaine et refuse une adresse non publique avant d'ouvrir la page.
- [ ] **Step 4: Tests verts ; essai local** avec `curl` sur `127.0.0.1` et un pseudo inventé : `200` avec `{"accounts": []}`.

### Task 4: Moteur au fil de l'eau

**Files:**

- Modify: `src/server/investigation.ts` (boucle de la file, lignes 97-131)
- Test: `src/server/investigation.test.ts`

**Interfaces:** aucun changement de signature ; `investigate()` reste un générateur asynchrone d'`InvestigationEvent`.

- [ ] **Step 1: Test** `"sends the events of a fast source before a slow one answers"` : deux sources sur l'email, `fast` répond tout de suite, `slow` attend une promesse que le test résout après avoir lu le premier événement. Attendu : le `source-done` de `fast` arrive avant que `slow` soit résolue. Test `"starts the next identifier only when every source of the current one answered"` : un `lead` trouvé par `fast` n'est cherché qu'après la réponse de `slow`.
- [ ] **Step 2: Lancer.** Attendu : FAIL (le premier test bloque ou reçoit les événements après `slow`).
- [ ] **Step 3: Remplacer `Promise.allSettled` par un traitement de chaque promesse dès qu'elle se termine** (par exemple une course sur les promesses restantes), sans changer le reste : compteur d'appels, quota, `handleRecord`, `source-done`, `source-failed`.
- [ ] **Step 4: `npx vitest run src/server`.** Adapter seulement les tests qui fixaient l'ordre des événements entre sources d'un même identifiant ; aucun autre test ne doit changer.

### Task 5: Adresses de compte comparées sans leur forme

**Files:**

- Modify: `src/server/domain/finding.ts` (`comparedValue`)
- Test: `src/server/domain/finding.test.ts`

- [ ] **Step 1: Test** : `findingKey("F2", "https://www.Site.ch/Lea/")` égale `findingKey("F2", "http://site.ch/lea")` ; `findingKey("F2", "https://site.ch/lea")` diffère de `findingKey("F2", "https://site.ch/leo")` ; deux F2 de ces formes passent par `mergeFindings` et donnent une seule fiche avec les deux sources. Attendu : FAIL.
- [ ] **Step 2: Pour F2, retirer le schéma, `www.` au début, la barre finale, puis mettre en minuscules.**
- [ ] **Step 3: `npx vitest run src/server src/app`.** Attendu : PASS (vérifier aussi `findingId` des cartes, qui reçoit la valeur déjà fusionnée par le moteur).

### Task 6: Source `maigret`

**Files:**

- Create: `src/server/providers/maigret/index.ts`, `schema.ts`, `mapper.ts`, `provider.test.ts`, `src/tests/fixtures/maigret/*.json`
- Modify: `src/server/env.ts` (`MAIGRET_URL`, `z.url()` optionnelle, `http` accepté : réseau interne), `src/server/providers/registry.ts`, `src/shared/services.ts` (`maigret: { name: "Maigret (environ N sites)", short: "Maigret", receives: ["pseudo", "adresse d'un compte coché"] }`), `src/server/providers/profile-page/index.ts` (accepte aussi les domaines de `maigret/sites.json`), `.env.example`

**Interfaces:**

```ts
export function maigret(baseUrl: string): Source   // id "maigret", accepts ["PSEUDO", "PROFIL"], sitesChecked, callTimeoutMs
export const MAIGRET_HOSTS: ReadonlySet<string>    // hosts of maigret/sites.json
export function isMaigretHost(hostname: string): boolean
```

| Réponse | Fiches |
| --- | --- |
| `/search`, un compte | `about: "subject"`, F2 = `url` avec `profile` (`name`, `photo`) ; C1 = `location` ; emails et adresses de `bio` en `mentioned` (règles de T10, comme `profile-page`) |
| `/profile` | A1, A5, C1, et la bio comme ci-dessus |
| `502` | `throw`, donc `source-failed` « indisponible » |
| `PROFIL` hors de `MAIGRET_HOSTS` | `[]` sans appel |

- [ ] **Step 1: Tests** (fixtures inventées) : une réponse avec deux comptes donne deux fiches F2 avec leurs détails ; un champ inconnu de la réponse n'apparaît dans aucune fiche ; une réponse invalide pour zod lève une erreur sans contenu de la réponse dans le message ; `502` lève une erreur ; un `PROFIL` hors liste ne fait aucun appel ; `loadEnv({ MAIGRET_URL: "http://maigret:8000" })` le garde, `"pas une url"` lève une erreur qui ne cite que le nom ; `SERVICES` contient `maigret` (test existant) ; `isMaigretHost` accepte un domaine de la liste et refuse `exemple.invalid`. Un test du moteur vérifie que C1 d'un compte « à confirmer » n'est jamais envoyé.
- [ ] **Step 2: Lancer.** Attendu : FAIL.
- [ ] **Step 3: Écrire la source** sur le modèle de WhatsMyName ; `fetchJson` existant ; lecture de `maigret/sites.json` par import JSON au build.
- [ ] **Step 4: `npm test`, `npm run typecheck`, `npm run lint`.** Attendu : PASS.

### Task 7: Images et compose

**Files:**

- Create: `Dockerfile`, `.dockerignore`, `maigret/Dockerfile`, `compose.yaml`
- Modify: `next.config.ts` (`output: "standalone"`), `README.md` (lancement), `.github/dependabot.yml` (écosystèmes `docker` pour `/` et `/maigret`, `pip` pour `/maigret` avec `maigret` ignoré)

- [ ] **Step 1: `Dockerfile` du site** : multi-stage `node:24-alpine`, `npm ci`, `npm run build`, image finale avec `.next/standalone`, `.next/static`, `public` et `maigret/sites.json` si le build le demande ; utilisateur non-root ; `CMD ["node", "server.js"]`.
- [ ] **Step 2: `maigret/Dockerfile`** : `python:3.12-slim` de version figée, `pip install -r requirements.txt`, copie de `server.py`, `rules.py`, `sites.json` ; utilisateur non-root ; port 8000 exposé dans l'image seulement.
- [ ] **Step 3: `compose.yaml`**

```yaml
services:
  site:
    build: .
    env_file: .env.local
    environment:
      MAIGRET_URL: http://maigret:8000
    ports: ["127.0.0.1:3000:3000"]
    read_only: true
    tmpfs: ["/tmp", "/app/.next/cache"]
    networks: [backend, egress]
    depends_on: [maigret]
  maigret:
    build: ./maigret
    read_only: true
    tmpfs: ["/tmp"]
    logging: { driver: none }
    networks: [backend, egress]
networks:
  backend: { internal: true }
  egress: {}
```

- [ ] **Step 4: Vérifier** : `docker compose up --build` ; `http://127.0.0.1:3000` répond ; `docker compose ps` ne montre aucun port pour `maigret` ; depuis l'hôte, `curl http://127.0.0.1:8000` échoue ; une recherche avec un pseudo inventé montre une ligne « Maigret : rien trouvé » ; `docker compose logs site` ne contient pas le pseudo ; `npm run dev` sans `MAIGRET_URL` marche et n'affiche pas Maigret.
- [ ] **Step 5: `npm test`, `npm run build` (hors Docker), markdownlint.**

### Task 8: Documentation

**Files:**

- Modify: `docs/ARCHITECTURE.md`, `docs/DECISIONS.md` (T15), `docs/SOURCES.md`, `docs/DEVSECOPS.md`, `docs/CADRAGE.md` et `src/shared/summary.ts` (seulement si un réseau social est gardé), `docs/guide/04-fichiers-du-projet.md`, `CLAUDE.md`, `README.md`

- [ ] **Step 1: `ARCHITECTURE.md`**, demandé par Tiago :
  - schéma Mermaid du compose (services, réseaux `backend` et `egress`, seul port publié `127.0.0.1:3000`) ;
  - schéma Mermaid des flux de données : navigateur, `/api/search`, moteur, sources, `POST /search` et `POST /profile` vers Maigret, sites vérifiés ;
  - phrase explicite : Maigret n'est joignable que par le site, sur le réseau `backend` ; aucun port n'est exposé ;
  - section 6 : l'exécution n'est plus « prévue », elle est en place ; invariant « Zéro stockage » avec les deux conteneurs ; arborescence (`maigret/`, provider).
- [ ] **Step 2: T15** dans `DECISIONS.md` : approches A, B, C (tableau de la spec), réseaux, résultats au fil de l'eau, comparaison des adresses F2, résultat des essais des réseaux sociaux réseau par réseau, sites gardés en double avec WhatsMyName.
- [ ] **Step 3: Les autres fichiers** : ligne Maigret de `SOURCES.md` (statut « En place »), Dependabot dans `DEVSECOPS.md`, procédure dans `README.md`, `CLAUDE.md` (Docker en place), guide 04.
- [ ] **Step 4: `npx markdownlint-cli2 "docs/**/*.md"`.** Attendu : aucune erreur.

### Après le plan (Tiago et Enzo)

Mesure du panel avant et après Maigret, nombres seulement dans `MESURES.md`, puis décision sur WhatsMyName (#87).
