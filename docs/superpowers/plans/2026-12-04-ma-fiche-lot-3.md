# Ma fiche, lot 3 (la piste) : plan de mise en œuvre

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** après la recherche, `/osint` montre pour chaque information saisie les sources interrogées, ce qu'elles ont trouvé (valeurs masquées), les cartes à confirmer et le geste à faire, même quand la fiche est presque vide.

**Architecture:** trois fonctions pures dans `src/shared/` (`maskValue`, `buildTrail`, `nowActions`) font tout le travail et sont testées avec Vitest. L'écran les appelle dans le navigateur à partir des événements gardés par `SearchProvider`. Le moteur et la route ne changent pas : le lot 1 envoie déjà tout ce qu'il faut.

**Tech Stack:** Next.js 16, React 19, TypeScript strict, Tailwind, Vitest.

**Spec:** `docs/superpowers/specs/2026-12-01-ma-fiche-design.md`, lot 3. Issue #99.

## Global Constraints

- Lire `CLAUDE.md`, `AGENTS.md`, `docs/ARCHITECTURE.md` (section 2) et la spec avant de coder.
- Code et commentaires en anglais ; docs et textes de l'écran en français, avec tutoiement.
- Tests écrits avant le code ; valeurs inventées ; aucune nouvelle dépendance npm.
- `src/shared/` tourne aussi dans le navigateur : seulement des `import type` depuis `src/server/` (T12).
- Rien n'est écrit sur le disque ni dans le navigateur ; aucun log.
- Les cartes à confirmer ne sont pas masquées (T9, T13) ; tout le reste l'est par défaut.
- Utilisable au clavier, texte à 200 %, largeur 375 px.
- Ne pas commiter ni pousser : l'élève lance les commandes. Aucune mention de Claude ou de l'IA dans les messages.
- Docs sobres, sans emoji ni `---`, tableaux `| --- |`, fins de ligne LF.

## Écarts et précisions à la spec

- Les branches suivent la spec à plat : identifiant de départ, puis identifiant cherché, puis source. Pas d'arbre récursif : un compte trouvé par WhatsMyName puis lu par « page de profil » est une ligne « cherché » de plus dans la branche du pseudo.
- Les racines viennent des événements, pas de la saisie : le moteur normalise les valeurs (`079 123 45 67` devient `+41791234567`), comparer avec la saisie échouerait.
- Une source dont les résultats sont des cartes à confirmer affiche « N à confirmer plus bas », pas « incertains » (sinon WhatsMyName dirait toujours « incertains »).
- « Recommencer » après une panne est le bouton du formulaire, qui garde la saisie depuis le lot 2. Le lot 3 vérifie seulement que la piste reste affichée.
- Le geste s'affiche sur chaque ligne de source qui a un constat de son champ. S'il se répète trop à l'essai, on le gardera sur la première seulement.
- `SERVICES` reçoit un nom court (`short`) pour les branches ; « 569 sites de la liste WhatsMyName » reste dans le consentement.

## Review Focus

- Deuxième tour : les événements `source-done` du premier tour sont gardés par `nextRound`, la même source et le même identifiant arrivent deux fois. Une seule ligne, l'appel réussi gagne sur l'échec. Tâche 3.
- Une valeur trouvée par deux sources n'apparaît qu'une fois, avec les deux noms. Tâche 3.
- Un numéro ou un email mal formé ne sort jamais en clair masqué à moitié : `maskPhone` et `maskEmail` rendent `•••`. Tâche 1.
- Le bouton « Lancer la recherche » garde le focus au lancement : un bouton `disabled` le perd. Tâche 5.
- Une adresse de compte en `javascript:` ou sans protocole n'est jamais un lien. Tâche 1 (`isWebAddress`) et tâche 4.

### Task 1: Masquage partagé

**Files:**

- Move: `src/server/domain/masking.ts` et `masking.test.ts` vers `src/shared/` (retirer `import "server-only"`)
- Modify: `src/app/dev/investigation-console.tsx` (supprimer son `isWebAddress`, importer celui de `masking.ts`)
- Test: `src/shared/masking.test.ts`

**Interfaces:**

```ts
// src/shared/masking.ts
export function maskPhone(normalized: string): string   // inchangé
export function maskEmail(email: string): string        // inchangé
/** http or https only: anything else is never a link. */
export function isWebAddress(value: string): boolean
/** The text shown before the visitor presses the eye. */
export function maskValue(field: FieldCode, value: string): string
```

- [ ] **Step 1: Déplacer les deux fichiers avec `git mv`, retirer `server-only`, lancer `npx vitest run src/shared/masking.test.ts`.** Attendu : PASS (les tests existants).
- [ ] **Step 2: Écrire les tests de `maskValue` et `isWebAddress`**

```ts
it.each([
  ["B1", "lea@exemple.ch", "l•••@exemple.ch"],
  ["B2", "+41791234567", "+41 79 ••• •• 67"],
  ["A1", "Léa Martin", "L. M."],
  ["J1", "jean-paul dupont", "J. D."],
  ["F2", "https://www.github.com/lea", "github.com"],
  ["I1", "https://blog.exemple.ch/page?id=3", "blog.exemple.ch"],
  ["C1", "https://exemple.ch/ville", "exemple.ch"],   // toute adresse web
  ["A5", "https://img.exemple.ch/a.png", "Photo cachée"],
  ["H1", "Adobe", "Adobe"],
  ["H5", "2024-03-02", "2024-03-02"],
  ["C1", "Neuchâtel", "•••"],
  ["F2", "pas une adresse", "•••"],
])("maskValue(%s, %s)", (field, value, masked) => expect(maskValue(field as FieldCode, value)).toBe(masked));

it.each([["https://a.ch", true], ["HTTP://a.ch", true], ["javascript:alert(1)", false], ["a.ch", false]])(
  "isWebAddress(%s)", (value, ok) => expect(isWebAddress(value)).toBe(ok));
```

- [ ] **Step 3: Lancer le test.** Attendu : FAIL, `maskValue` n'existe pas.
- [ ] **Step 4: Écrire `maskValue` et `isWebAddress`.** Ordre : A5, puis H1/H5, puis B1/B2, puis toute adresse web (`new URL(value).hostname` sans `www.`), puis A1/J1 (initiales : première lettre de chaque mot séparé par espace ou tiret au début du mot, en majuscule, suivie de `.`), sinon `•••`. F2, F3, I1, I2, I3, G3 sans adresse valide donnent `•••`.
- [ ] **Step 5: `npx vitest run src/shared/masking.test.ts` puis `npm run typecheck`.** Attendu : PASS, aucune erreur.
- [ ] **Step 6: Commit** `refactor(shared): move masking to the browser side and add maskValue (T20)`

### Task 2: Gestes reliés aux champs et aux labos

**Files:**

- Modify: `src/shared/summary.ts`, `src/shared/services.ts`
- Test: `src/shared/summary.test.ts`, `src/shared/services.test.ts`

**Interfaces:**

```ts
// summary.ts
export interface Action { id: string; urgency: Urgency; field: FieldCode; title: string; detail: string; /** LABOS slug */ lab?: string }
export interface Gesture { id: string; title: string; detail: string; lab?: string }
/** The 3 gestures of "Maintenant": the first actions, completed with general ones. `few` is true when completed. */
export function nowActions(actions: readonly Action[]): { gestures: Gesture[]; few: boolean }

// services.ts
export interface Service { name: string; /** Name on a branch of the trail. */ short: string; receives: readonly string[] }
```

- [ ] **Step 1: Écrire les tests**
  - `summarize([finding("H1")])` (fuite avec `dataTypes: ["password"]`) : l'action `breaches` a `field: "H1"` et `lab: "mot-de-passe"`.
  - Même fuite sans mot de passe : `lab` absent.
  - Chaque action a le `field` de sa règle (`public-phone` : `B2`).
  - `nowActions([])` : `few: true`, ids `["two-factor", "password-manager", "private-accounts"]` dans cet ordre.
  - `nowActions` avec 1 action : cette action puis `two-factor`, `password-manager` ; `few: true`.
  - `nowActions` avec 4 actions : les 3 premières, `few: false`.
  - `services.test.ts` : chaque service a un `short` non vide de 20 caractères au plus.
- [ ] **Step 2: Lancer `npx vitest run src/shared`.** Attendu : FAIL.
- [ ] **Step 3: Coder.** `Rule.build` peut rendre `lab` ; `summarize` copie `rule.field` dans l'action. Les trois gestes généraux sont une constante `GENERAL_GESTURES`, textes :
  - `two-factor` : « Active la double authentification » ; « Sur tes comptes importants (email, réseaux sociaux), ajoute un code reçu sur ton téléphone. Un mot de passe volé ne suffit plus. »
  - `password-manager` : « Utilise un gestionnaire de mots de passe » ; « Il crée un mot de passe différent pour chaque site et s'en souvient pour toi. »
  - `private-accounts` : « Passe tes comptes en privé » ; « Choisis qui voit tes publications, tes photos et ta liste d'amis. »
  - Noms courts : XposedOrNot, Gravatar, Hudson Rock, GitHub, WhatsMyName, Page de profil, Recherche web (tavily), search.ch.
- [ ] **Step 4: `npx vitest run src/shared` puis `npm run typecheck`.** Attendu : PASS. La console `/dev` compile sans changement.
- [ ] **Step 5: Commit** `feat(shared): link actions to their field and lab, add general gestures (T20)`

### Task 3: `buildTrail`

**Files:**

- Create: `src/shared/trail.ts`
- Test: `src/shared/trail.test.ts`

**Interfaces:**

```ts
// trail.ts (type imports only from src/server/)
export type SourceStatus = "found" | "to_confirm" | "nothing" | "uncertain" | "error" | "quota";
export interface TrailSource {
  source: string;
  status: SourceStatus;
  /** Confirmed and probable findings whose shortest path ends at this search. */
  findings: Finding[];
  /** Number of cards to confirm from this source (status "to_confirm"). */
  cards: number;
}
export interface TrailSearch { identifier: Identifier; /** Source that found it; absent for the root. */ foundBy?: string; sources: TrailSource[] }
export interface TrailBranch { root: Identifier; searches: TrailSearch[] }
export function buildTrail(events: readonly InvestigationEvent[], findings: readonly Finding[]): TrailBranch[]
```

`findings` est `searchView(events).findings` (déjà fusionnés). Règles :

- Racine d'un identifiant cherché : `lead.path[0]` s'il existe un `lead` pour cet identifiant, sinon l'identifiant lui-même. Clé d'un identifiant : `${type}:${value}`.
- Branches triées par type : `EMAIL`, `TEL`, `PSEUDO`, `NOM`, `PROFIL`, puis les autres. Dans une branche, la racine d'abord, puis les identifiants trouvés dans l'ordre d'arrivée.
- Une source par (identifiant, source). Deux événements pour la même paire : `source-done` gagne sur `source-failed`, et `records` garde le plus grand.
- Un constat confirmé ou probable va sous `path.at(-1)`, à la ligne de la première de ses `sources` présente dans cette recherche ; s'il n'y en a aucune, une ligne `found` est créée pour `sources[0]`. Un constat n'est placé qu'une fois.
- Un constat `to_confirm` compte dans `cards` de sa ligne, de la même façon. `possible` et `namesake` sont ignorés.
- Statut : constats → `found` ; sinon cartes → `to_confirm` ; sinon échec → `error` ou `quota` ; sinon `records` 0 → `nothing` ; sinon un `lead` de cette source depuis cet identifiant → `found` (sans constat, sa recherche suit) ; sinon `uncertain`.

- [ ] **Step 1: Écrire les tests** (un `email`, un `pseudo`, un compte `PROFIL` et des événements fabriqués à la main) :
  - `buildTrail([], [])` donne `[]`.
  - `source-done` xposedornot, 2 constats H1 confirmés, `path: [email]` : une branche `email`, une recherche, ligne `found` avec les 2 constats.
  - `source-done` hudsonrock `records: 0` : ligne `nothing`.
  - `source-done` github `records: 2`, aucun constat : `uncertain`.
  - `source-failed` reason `quota` : `quota` ; reason `error` : `error`.
  - Même paire en `source-failed` puis `source-done records: 1` : une seule ligne, pas `error`.
  - Constat avec `sources: ["github", "gravatar"]`, les deux interrogées sur l'email : une seule fois dans la piste, sous `github`.
  - WhatsMyName `records: 3`, 3 constats F2 `to_confirm` avec `card` : ligne `to_confirm`, `cards: 3`, `findings` vide.
  - `lead` whatsmyname `PROFIL` depuis `[pseudo]`, puis `source-done` profile-page sur ce `PROFIL` : branche `pseudo` avec deux recherches, la deuxième `foundBy: "whatsmyname"`.
  - Deuxième tour : constat avec `path: [profil]` et aucun `lead` pour ce profil : branche racine `PROFIL`, triée après `PSEUDO`.
  - Ordre : événements `NOM` avant `EMAIL` donnent quand même la branche `EMAIL` en premier.
- [ ] **Step 2: `npx vitest run src/shared/trail.test.ts`.** Attendu : FAIL, module introuvable.
- [ ] **Step 3: Écrire `buildTrail`** selon les règles ci-dessus.
- [ ] **Step 4: `npx vitest run src/shared/trail.test.ts` puis `npm run typecheck`.** Attendu : PASS.
- [ ] **Step 5: Commit** `feat(shared): build the trail from the search events (T20)`

### Task 4: Cartes à confirmer partagées

**Files:**

- Create: `src/app/_search/cards-to-confirm.tsx`
- Modify: `src/app/dev/investigation-console.tsx` (le `fieldset` des cartes est remplacé par le composant)

**Interfaces:**

```tsx
"use client";
/** The cards of the visitor, not masked (T9, T13), with the button of the next round. Reads useSearch(). */
export function CardsToConfirm({ button }: { button: string }): ReactNode   // rien si aucune carte
```

- [ ] **Step 1: Déplacer le `fieldset` de la console dans le composant**, sans changer son rendu. Il lit `events`, `ticked`, `toggle`, `continueSearch` et `status` de `useSearch()` et s'affiche quand `status === "done"` et qu'il y a des cartes. Les liens restent `target="_blank" rel="noreferrer"`, seulement si `isWebAddress` (tâche 1). La légende devient : « Ces comptes ou fiches sont peut-être à toi. Coche les tiens, puis continue. »
- [ ] **Step 2: La console l'utilise avec `button="Continuer l'enquête"`.** `npm run typecheck` et `npm run lint` : aucune erreur.
- [ ] **Step 3: Commit** `refactor(search): share the cards to confirm between /dev and /osint (T20)`

### Task 5: Écran de la piste

**Files:**

- Create: `src/app/osint/trail-view.tsx`, `src/app/osint/masked-value.tsx`, `src/app/osint/next-steps.tsx`
- Modify: `src/app/osint/page.tsx`, `src/app/osint/search-form.tsx`

**Interfaces:**

```tsx
// masked-value.tsx
/** One value with its eye button. A5 shows the photo only once revealed. */
export function MaskedValue({ finding }: { finding: Finding }): ReactNode
// trail-view.tsx
export function TrailView(): ReactNode   // rien tant que status === "idle"
// next-steps.tsx
/** "Maintenant", the near-empty message, and "Ce qu'un attaquant ferait de plus". */
export function NextSteps({ summary }: { summary: Summary }): ReactNode
```

Textes fixés :

| Cas | Texte |
| --- | --- |
| Titre de branche | « Ton email », « Ton téléphone », « Ton pseudo », « Ton nom », « Comptes que tu as confirmés » (racine `PROFIL`) |
| `found` | « N fuites », « N comptes », sinon « N résultats » (H1, F2) |
| `to_confirm` | « N à confirmer plus bas » |
| `nothing` | « Rien trouvé » ; « Rien lu » pour `profile-page` |
| `uncertain` | « Des résultats incertains, pas montrés » |
| `error`, `quota` | « Indisponible », « Limite atteinte » |
| `few` vrai | « On a trouvé peu de choses avec ces sources. C'est bon signe, mais d'autres traces peuvent exister. » |
| search.ch | « Données d'annuaire : search.ch, Swisscom Directories AG » |

- [ ] **Step 1: `MaskedValue`.** Bouton avec `aria-pressed`, `aria-label` « Montrer » ou « Cacher », valeur masquée par `maskValue`. Démasquée, une adresse web devient un lien (`target="_blank" rel="noreferrer"`), une photo A5 un `<img>` avec `referrerPolicy="no-referrer"` comme dans les cartes.
- [ ] **Step 2: `TrailView`.** Calcule `searchView(events)`, `buildTrail(events, findings)` et `summarize(confirmCards(findings, ticked, { dropOthers: false }))`. Une liste par branche (`<ul>` imbriquées, pas de tableau, pour 375 px). Le nom affiché d'une source est `SERVICES[id]?.short ?? id`. Une ligne de plus de 5 constats est un `<details>` fermé dont le `<summary>` porte le total. À côté de chaque ligne `found`, les actions dont le `field` est un des champs de ses constats : « À faire : {title} », plus le lien vers `/labos/{lab}` seulement si `LABOS` contient ce slug. Ensuite `<CardsToConfirm button="Continuer la recherche" />`, puis `<NextSteps>`. La mention search.ch s'affiche si un constat ou une carte a `searchch` dans ses sources.
- [ ] **Step 3: `NextSteps`.** « Maintenant : tes 3 gestes les plus urgents » avec `nowActions(summary.actions)`, le texte `few` s'il est vrai, puis `summary.beyond` sous « Ce qu'un attaquant ferait de plus », toujours affiché.
- [ ] **Step 4: Formulaire.** Le bouton n'a plus `disabled` pendant la recherche mais `aria-disabled="true"` (`onSubmit` l'ignore déjà) : le focus reste dessus. Le `<p role="status">` reste le seul résumé annoncé ; au statut `done`, il ajoute « Regarde ta piste plus bas. » La page rend `<SearchForm />` puis `<TrailView />`.
- [ ] **Step 5: `npm test`, `npm run typecheck`, `npm run lint`, `npm run build`.** Attendu : tout passe.
- [ ] **Step 6: Essai dans Chrome sur `npm run build && npm start`**, avec de vraies données de l'élève : parcours complet, cartes cochées puis deuxième tour, œil au clavier (Tab, Espace), zoom 200 %, largeur 375 px, recherche poursuivie pendant la visite de `/labos`, fiche presque vide (un pseudo inventé), panne (couper le serveur pendant la recherche : la piste reste, le message d'interruption s'affiche, la saisie aussi).
- [ ] **Step 7: Commit** `feat(osint): show the trail, the cards and the next steps (T20)`

### Task 6: Documentation

**Files:**

- Modify: `CLAUDE.md` (ligne 13), `docs/ARCHITECTURE.md` (lignes 68 et 107, `src/shared/`), `docs/guide/04-fichiers-du-projet.md` (lignes 79 et 140), `docs/DECISIONS.md` (T20 : les précisions de ce plan), `docs/superpowers/specs/2026-12-01-ma-fiche-design.md` (rien, sauf si un écart reste)

- [ ] **Step 1: Chercher les mentions à corriger** : `grep -rn "masking.ts\|reste à coder\|domain/masking" docs README.md CLAUDE.md`. Mettre à jour chaque ligne : `masking.ts`, `trail.ts` dans `src/shared/`, l'écran de la fiche codé.
- [ ] **Step 2: `npx markdownlint-cli2 "docs/**/*.md" CLAUDE.md`.** Attendu : aucune erreur.
- [ ] **Step 3: Commit** `docs: trail screen of Ma fiche (T20)`
