# Ma fiche, lot 4 (effacement) : plan de mise en œuvre

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** les données du visiteur sont effacées même s'il part sans cliquer, et le bouton « Effacer et terminer » marche même si le navigateur bloque `window.confirm`.

**Architecture:** deux fonctions pures dans `src/app/_search/idle.ts` décident (minuteur par comparaison d'heures, données présentes ou non). Un composant client `IdleGuard`, placé dans le menu, écoute l'activité et affiche l'avertissement. La confirmation devient un élément `<dialog>`. `eraseAll()` ne change pas.

**Tech Stack:** Next.js 16, React 19, TypeScript strict, Tailwind, Vitest.

**Spec:** `docs/superpowers/specs/2026-12-01-ma-fiche-design.md`, lot 4. Issue #32.

## Global Constraints

- Lire `CLAUDE.md`, `AGENTS.md` et `docs/ARCHITECTURE.md` (section 2) avant de coder.
- Code et commentaires en anglais ; textes de l'écran en français, avec tutoiement.
- Tests écrits avant le code ; aucune nouvelle dépendance npm ; rien dans `localStorage` ni dans un cookie.
- Seuils : 3 minutes sans clic, touche ni mouvement, puis 30 secondes d'avertissement.
- Utilisable au clavier ; le focus va dans la boîte de dialogue à l'ouverture.
- Ne pas commiter ni pousser : l'élève lance les commandes. Aucune mention de Claude ou de l'IA.
- Docs sobres, sans emoji ni `---`, tableaux `| --- |`, fins de ligne LF.

## Précisions à la spec

Validées par Tiago le 2026-12-04.

- Pendant l'avertissement, un clic, une touche ou le bouton « Je suis encore là » arrêtent l'effacement. Un simple mouvement de souris ne compte pas : un passant qui frôle la souris ne garde pas la fiche ouverte.
- Le minuteur ne fait rien sur l'accueil quand la saisie est vide et qu'il n'y a aucun événement. Sur un labo, il tourne toujours : l'état d'un labo n'est pas connu du menu. Après la relecture : un labo visité compte jusqu'au rechargement, car Next.js garde sa page cachée avec son état.
- La confirmation d'effacement met le focus sur « Annuler » : une touche Entrée par erreur n'efface rien.

## Review Focus

- Mise en veille de 10 minutes pendant une fiche : au réveil, effacement immédiat, sans avertissement. Tâche 1.
- Horloge reculée (heure changée) : pas d'effacement immédiat. Tâche 1.
- Retour à l'accueil sans données après une longue pause sur un labo : le minuteur repart de zéro, il n'efface pas la page vide. Tâche 1 (`hasVisitorData`) et tâche 3.
- La touche Échap ferme l'avertissement sans effacer, comme un clic. Tâche 3.
- Le minuteur ne tourne qu'une fois, même quand on change de page (le menu reste monté dans la mise en page). Tâche 3.

### Task 1: Logique du minuteur

**Files:**

- Create: `src/app/_search/idle.ts`
- Test: `src/app/_search/idle.test.ts`

**Interfaces:**

```ts
export const IDLE_MS = 180_000;
export const WARNING_MS = 30_000;
export type IdleState = "active" | "warning" | "erase";
/** Compares two times (Date.now()): stays right after the computer slept. */
export function idleStep(now: number, lastActivity: number): { state: IdleState; secondsLeft: number }
/** False only on the home page with an empty form and no search: there is nothing to erase. */
export function hasVisitorData(pathname: string, draft: Draft, eventCount: number): boolean
```

- [ ] **Step 1: Écrire les tests**

```ts
it.each([
  [0, "active"], [179_999, "active"], [180_000, "warning"], [209_999, "warning"],
  [210_000, "erase"], [600_000, "erase"], [-5_000, "active"],
])("after %i ms the state is %s", (elapsed, state) => expect(idleStep(1_000_000 + elapsed, 1_000_000).state).toBe(state));
it("counts the seconds left during the warning", () => {
  expect(idleStep(180_000, 0).secondsLeft).toBe(30);
  expect(idleStep(209_001, 0).secondsLeft).toBe(1);
});
```

`hasVisitorData` : `"/"` avec `EMPTY_DRAFT` et 0 événement donne `false` ; `"/"` avec un prénom fait d'espaces donne `false` ; `"/"` avec un pseudo, ou avec la case cochée, ou avec 1 événement donne `true` ; `"/labos/mot-de-passe"` avec `EMPTY_DRAFT` donne `true` ; `"/osint"` avec `EMPTY_DRAFT` et 0 événement donne `false`.

- [ ] **Step 2: `npx vitest run src/app/_search/idle.test.ts`.** Attendu : FAIL, module introuvable.
- [ ] **Step 3: Écrire les deux fonctions.** `secondsLeft` vaut `Math.ceil((IDLE_MS + WARNING_MS - elapsed) / 1000)` pendant l'avertissement, 0 sinon. Un temps écoulé négatif compte comme 0. `hasVisitorData` : vrai sur une page qui commence par `/labos/`, sinon vrai seulement s'il y a un événement, un champ de texte non vide après `trim()` ou la case cochée.
- [ ] **Step 4: `npx vitest run src/app/_search/idle.test.ts` puis `npm run typecheck`.** Attendu : PASS.

### Task 2: Confirmation dans un `<dialog>`

**Files:**

- Create: `src/app/erase-dialog.tsx`
- Modify: `src/app/site-header.tsx` (le bouton ouvre la boîte de dialogue au lieu de `window.confirm`)

**Interfaces:**

```tsx
"use client";
/** The "Effacer et terminer" button and its confirmation. */
export function EraseButton(): ReactNode
```

- [ ] **Step 1: Coder `EraseButton`.** Un `<dialog>` ouvert par `showModal()` (ref) ; texte « Effacer tes données et revenir à l'accueil ? » ; boutons « Annuler » (`autoFocus`, ferme) et « Effacer » (appelle `eraseAll()`). Échap ferme sans effacer (comportement natif). `eraseAll` reste exportée par `site-header.tsx`.
- [ ] **Step 2: `npm run typecheck` et `npm run lint`.** Attendu : aucune erreur.

### Task 3: `IdleGuard` et avertissement

**Files:**

- Create: `src/app/idle-guard.tsx`
- Modify: `src/app/site-header.tsx` (rend `<IdleGuard />`)

**Interfaces:**

```tsx
"use client";
/** Erases everything after IDLE_MS + WARNING_MS without activity, with a warning first (T20, lot 4). */
export function IdleGuard(): ReactNode
```

- [ ] **Step 1: Coder `IdleGuard`.** `lastActivity` dans un `useRef(Date.now())`. Écoute sur `window` : `pointerdown`, `keydown`, `wheel`, `touchstart` remettent `lastActivity` à `Date.now()` ; `pointermove` aussi, mais seulement hors avertissement. Un `setInterval` d'une seconde calcule `idleStep` ; si `hasVisitorData(pathname, draft, events.length)` est faux, il remet `lastActivity` à maintenant et ne fait rien d'autre. `warning` ouvre un `<dialog>` (`showModal`) : « Tu es encore là ? Tes données seront effacées dans {secondsLeft} secondes. » et le bouton « Je suis encore là » (`autoFocus`), qui remet `lastActivity` et ferme. L'événement `cancel` (Échap) fait de même. `erase` appelle `eraseAll()` une seule fois. Le compte à rebours est dans un élément `role="timer"` ; une seule annonce `aria-live="assertive"` à l'ouverture.
- [ ] **Step 2: `npm test`, `npm run typecheck`, `npm run lint`, `npm run build`.** Attendu : tout passe.
- [ ] **Step 3: Essai dans Chrome sur le build de production**, avec les vrais seuils : remplir le formulaire, attendre 3 minutes, vérifier l'avertissement, cliquer « Je suis encore là » ; attendre de nouveau 3 min 30 et vérifier le retour à l'accueil vide ; sur l'accueil vide, attendre 4 minutes sans effet ; bouton « Effacer et terminer » : Annuler, Échap, puis Effacer.

### Task 4: Documentation

**Files:**

- Modify: `docs/ARCHITECTURE.md` (ligne 31, ligne 39 du schéma, arborescence `src/app/`), `docs/guide/04-fichiers-du-projet.md` (fichiers de `src/app/`), `docs/DECISIONS.md` (T20 : section « Effacement (lot 4) » avec les trois précisions ci-dessus)

- [ ] **Step 1: Mettre à jour chaque ligne** : le reset automatique est codé ; `idle-guard.tsx`, `erase-dialog.tsx`, `_search/idle.ts`.
- [ ] **Step 2: `npx markdownlint-cli2 "docs/**/*.md"`.** Attendu : aucune erreur.
