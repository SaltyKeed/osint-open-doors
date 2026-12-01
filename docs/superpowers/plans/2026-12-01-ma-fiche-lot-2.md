# Ma fiche, lot 2 (état, formulaire, consentement) : plan de mise en œuvre

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** le visiteur remplit le formulaire de `/osint` après avoir lu qui reçoit ses données, et sa recherche continue pendant qu'il visite un labo.

**Architecture:** la logique des deux tours sort de la console `/dev` vers un dossier privé `src/app/_search/` (Next.js n'en fait pas une adresse). Un fournisseur de contexte placé dans la mise en page garde l'état ; `/osint` et `/dev` l'utilisent. Les services qui reçoivent les données sont une liste fixe dans `src/shared/`.

**Tech Stack:** Next.js 16, React 19, TypeScript strict, Vitest.

**Spec:** `docs/superpowers/specs/2026-12-01-ma-fiche-design.md`, lot 2.

## Global Constraints

- Lire `CLAUDE.md`, `AGENTS.md`, `docs/ARCHITECTURE.md` (section 2) et la spec avant de coder.
- Code et commentaires en anglais ; docs et textes de l'écran en français, avec tutoiement.
- Tests écrits avant le code ; aucun appel réseau réel ; valeurs inventées. Aucune nouvelle dépendance.
- L'état vit seulement en mémoire : pas de `localStorage`, de cookie ni de fichier. Aucun log.
- Les champs portent `autoComplete="off"`. La case de consentement est vide au départ.
- Le serveur reste le seul juge de la saisie (T8).
- Ne pas commiter ni pousser : l'élève lance les commandes. Aucune mention de Claude ou de l'IA dans les messages.
- Docs sobres, sans emoji ni `---`, tableaux `| --- |`, fins de ligne LF.

## Écarts à la spec

- `/dev` et `/osint` partagent le même état : un seul fournisseur, moins de code. La console voit donc la recherche lancée sur `/osint`.
- `/osint` n'affiche après la recherche qu'un résumé d'une phrase. La piste est le lot 3.
- Le résultat « flux interrompu » (spec, lot 3, pannes) est détecté ici, car il dépend de la lecture du flux. Son écran complet reste au lot 3.

## Review Focus

- Quitter `/osint` pendant la recherche ne l'arrête pas, et les résultats sont là au retour. Tâche 3.
- Une nouvelle recherche lancée pendant l'ancienne : aucun résultat de l'ancienne n'arrive dans la nouvelle. Tâche 1.
- Un événement JSON coupé entre deux morceaux, ou une ligne abîmée, ne fait pas planter la page. Tâche 1.
- Cocher le consentement puis vider tous les champs : le bouton redevient inactif. Tâche 2.
- Un prénom fait d'espaces ne compte pas comme saisi. Tâche 2.
- « Effacer et terminer » vide aussi le formulaire et la case, même pendant une recherche. Tâche 3.

### Task 1: Logique partagée

**Files:**

- Move: `src/app/dev/cards.ts`, `cards.test.ts`, `ndjson.ts`, `ndjson.test.ts` vers `src/app/_search/`
- Create: `src/app/_search/rounds.ts`, `src/app/_search/run-search.ts`
- Modify: `src/app/dev/investigation-console.tsx` (imports)
- Test: `src/app/_search/rounds.test.ts`, `src/app/_search/run-search.test.ts`

**Interfaces:**

```ts
// rounds.ts
export interface SearchInput { consent: true; email?: string; phone?: string; pseudo?: string; firstName?: string; lastName?: string }
export interface Round { body: Record<string, unknown>; events: InvestigationEvent[]; confirmedAccounts: string[] }
export function inputIdentifiers(input: SearchInput): Identifier[]
/** What the second round sends, and the events it starts from: ticked cards confirmed, the others dropped (T9, T13). */
export function nextRound(state: { input: SearchInput; events: readonly InvestigationEvent[]; ticked: ReadonlySet<string>; confirmedAccounts: readonly string[] }): Round
export interface SearchView { findings: Finding[]; cards: Card[]; hidden: { possible: number; namesake: number } }
export function searchView(events: readonly InvestigationEvent[]): SearchView

// run-search.ts
export type SearchOutcome = "done" | "interrupted" | "refused" | "failed" | "aborted"
export function runSearch(body: Record<string, unknown>, signal: AbortSignal, onEvents: (events: InvestigationEvent[]) => void): Promise<SearchOutcome>
```

| Résultat de `runSearch` | Quand |
| --- | --- |
| `done` | Le flux contient `done` |
| `interrupted` | Le flux se termine ou se casse sans `done`, ou une ligne n'est pas du JSON |
| `refused` | Réponse 400 |
| `failed` | Autre réponse d'erreur, ou le serveur ne répond pas |
| `aborted` | `signal` annulé ; `onEvents` n'est plus appelé |

- [ ] **Step 1: Déplacer les quatre fichiers** avec `git mv`, corriger l'import de la console, lancer `npm test`. Attendu : tout passe.

- [ ] **Step 2: Écrire les tests de `rounds.ts`**

Les événements inventés : un `lead` `confirmed` (`TEL`), un `lead` `probable` (`PROFIL`), une carte de compte `F2:a`, une carte d'annuaire `A1:x#1` (A1, B3, C1 « Neuchâtel »), un `done` avec `hidden: { possible: 1, namesake: 2 }`.

| Test | Attendu |
| --- | --- |
| `inputIdentifiers` avec tout, puis avec le prénom seul | EMAIL, TEL, PSEUDO, NOM « Léa Martin » ; puis `[]` |
| `nextRound`, compte coché | `body` contient la saisie, `confirmedProfiles: [adresse]`, `confirmedCities: []` |
| `nextRound`, carte d'annuaire seule cochée | `confirmedProfiles: []`, `confirmedCities: ["Neuchâtel"]` |
| `nextRound`, `searched` | Saisie avec `confirmed: true` ; `lead` confirmé avec `true`, `lead` probable avec `false` ; une entrée par identifiant |
| `nextRound`, comptes d'un tour précédent | Ils restent dans `confirmedProfiles` et entrent dans `searched` avec `confirmed: true` |
| `nextRound`, `events` | La carte cochée est « confirmed » sans clé `card`, l'autre n'y est plus |
| `searchView` | Constats fusionnés par `findingId`, cartes groupées, `hidden` additionné sur deux `done` |

- [ ] **Step 3: Écrire les tests de `run-search.ts`**, avec `fetch` simulé (`vi.stubGlobal`) et un `ReadableStream`

| Test | Attendu |
| --- | --- |
| Deux lignes, dont une coupée entre deux morceaux, avec « é » coupé au milieu de ses octets | Les deux événements, valeur intacte, `done` |
| Dernière ligne sans `\n` | Lue, `done` |
| Flux fini sans `done` | Événements gardés, `interrupted` |
| Ligne qui n'est pas du JSON | `interrupted`, pas d'exception ; les événements des lignes valides du même morceau peuvent être perdus |
| Flux qui casse (`controller.error`) | `interrupted` |
| 400 ; 500 ; `fetch` rejeté | `refused` ; `failed` ; `failed` |
| Signal annulé entre deux morceaux | `aborted`, aucun `onEvents` ensuite |
| Requête envoyée | `POST /api/search`, corps JSON, en-tête `Content-Type` |

- [ ] **Step 4: Les voir échouer**

Run: `npx vitest run src/app/_search`
Expected: FAIL, modules absents.

- [ ] **Step 5: Écrire `rounds.ts` et `run-search.ts`**. Le contenu vient de `investigation-console.tsx` (`inputIdentifiers`, `continueInvestigation`, `runRound`, calcul de `findings` et `hidden`), sans changement de règle. Mettre à jour le commentaire de `splitNdjson`, qui ne sert plus seulement à la console.

- [ ] **Step 6: Les voir passer**

Run: `npm test`, `npm run typecheck`, `npm run lint`
Expected: aucun échec.

### Task 2: Services et formulaire

**Files:**

- Create: `src/shared/services.ts`, `src/app/_search/form.ts`
- Test: `src/shared/services.test.ts`, `src/app/_search/form.test.ts`

**Interfaces:**

```ts
// services.ts
export interface Service { name: string; receives: readonly string[] }
export const SERVICES: Readonly<Record<string, Service>>

// form.ts
export interface Draft { email: string; phone: string; pseudo: string; firstName: string; lastName: string; consent: boolean }
export const EMPTY_DRAFT: Draft
export type DraftProblem = "empty" | "name" | "consent"
/** Null when the draft can be sent. Order: empty, name, consent. */
export function draftProblem(draft: Draft): DraftProblem | null
export function toInput(draft: Draft): SearchInput
```

| Identifiant | `name` | `receives` |
| --- | --- | --- |
| `xposedornot` | XposedOrNot | email |
| `gravatar` | Gravatar | empreinte de l'email |
| `hudsonrock` | Hudson Rock | email, pseudo |
| `github` | GitHub | email, pseudo |
| `whatsmyname` | 569 sites de la liste WhatsMyName | pseudo |
| `profile-page` | Sites des comptes trouvés | adresse du compte |
| `tavily` | Tavily | email, téléphone, nom, pseudo, ville ou employeur trouvés |
| `searchch` | search.ch | téléphone, nom |

- [ ] **Step 1: Écrire les tests**

`services.test.ts` : les clés de test sont posées avec `vi.stubEnv` (`TAVILY_API_KEY`, `SEARCH_CH_API_KEY`) avant `await import("@/server/providers/registry")`.

```ts
it("lists every source of the registry", async () => {
  const { SOURCES } = await import("@/server/providers/registry");
  expect(SOURCES.map((s) => s.id).filter((id) => !(id in SERVICES))).toEqual([]);
  expect(SOURCES).toHaveLength(Object.keys(SERVICES).length);
});

it("gives the real number of sites", async () => {
  const { WMN_SITES } = await import("@/server/providers/whatsmyname");
  expect(SERVICES.whatsmyname?.name).toContain(String(WMN_SITES.length));
});
```

`form.test.ts` :

| Test | Attendu |
| --- | --- |
| Brouillon vide, consentement coché | `empty` |
| Espaces seulement | `empty` |
| Prénom sans nom, et nom avec prénom fait d'espaces | `name` |
| Email seul sans consentement | `consent` |
| Email et consentement | `null` |
| `toInput` | Valeurs sans espaces autour, champs vides absents, `consent: true` |

- [ ] **Step 2: Les voir échouer**

Run: `npx vitest run src/shared src/app/_search`
Expected: FAIL, modules absents.

- [ ] **Step 3: Écrire `services.ts` et `form.ts`**, puis relancer. Attendu : PASS.

### Task 3: Fournisseur et écran

**Files:**

- Create: `src/app/_search/search-provider.tsx`, `src/app/osint/search-form.tsx`
- Modify: `src/app/layout.tsx`, `src/app/osint/page.tsx`, `src/app/dev/investigation-console.tsx`

**Interfaces:**

- Consumes: tâches 1 et 2.
- Produces:

```ts
export type SearchStatus = "idle" | "running" | Exclude<SearchOutcome, "aborted">
export function SearchProvider({ children }: { children: ReactNode })
export function useSearch(): {
  draft: Draft; setDraft(draft: Draft): void;
  status: SearchStatus; events: InvestigationEvent[]; ticked: ReadonlySet<string>;
  start(input: SearchInput): void; toggle(card: string): void; continueSearch(): void;
}
```

- [ ] **Step 1: Écrire `search-provider.tsx`** (`"use client"`)

- État React, plus des références pour la saisie, les comptes confirmés et l'`AbortController`. `start` vide les événements, les cases et les comptes, puis lance `runSearch`. `continueSearch` utilise `nextRound`.
- Une recherche lancée annule la précédente ; un résultat `aborted` ne change pas le statut.
- Aucun nettoyage ne coupe la recherche quand une page est cachée. Commentaire : le composant vit dans la mise en page, le chargement complet de `eraseAll` l'arrête.
- `useSearch` hors du fournisseur lève une erreur.

- [ ] **Step 2: `layout.tsx`** : `SearchProvider` autour de `SiteHeader` et `{children}`.

- [ ] **Step 3: `search-form.tsx`** (`"use client"`)

- Cinq champs contrôlés par `draft`, `autoComplete="off"`. Email en `type="email"`. Téléphone en `type="tel"` avec `pattern="[+0-9 .\(\)\-]{10,20}"`. Pseudo avec `pattern="@?[A-Za-z0-9._\-]{1,40}"`. Chaque `pattern` a un `title` qui dit la forme attendue.
- Section « Qui reçoit tes informations », avant la case : une ligne par service de `SERVICES`. Puis : « Les informations trouvées en route (email, pseudo, adresse d'un compte) partent aussi à ces services. » et « Les photos des comptes se chargent depuis leurs sites. »
- Case : « Ces informations sont à moi et j'accepte qu'elles soient envoyées à ces services. »
- Bouton « Lancer la recherche », inactif si `draftProblem` n'est pas nul ou si la recherche est en cours. Sous le bouton, la raison en une phrase.
- Message selon le statut, dans un élément `role="status"` :

| Statut | Texte |
| --- | --- |
| `running` | « Recherche en cours. Tu peux visiter un labo en attendant. » |
| `done` | « Recherche terminée : {n} informations trouvées. » (constats « confirmé » et « probable ») |
| `refused` | « Une information n'est pas valide. Vérifie l'email, le téléphone suisse et le pseudo. » |
| `failed` | « Le serveur ne répond pas. Recommence. » |
| `interrupted` | « La recherche a été interrompue. Ce qui a été trouvé est gardé. » |

- [ ] **Step 4: `osint/page.tsx`** affiche `SearchForm` à la place de la phrase d'attente.

- [ ] **Step 5: `investigation-console.tsx`** utilise `useSearch`, `searchView` et `toInput`. Son affichage ne change pas. Son formulaire reste le sien, avec sa case déjà cochée (console de test).

- [ ] **Step 6: Vérifier automatiquement**

Run: `npm test`, `npm run typecheck`, `npm run lint`, `npm run build`
Expected: aucun échec ; `/`, `/osint`, `/labos` restent `○ (Static)`.

- [ ] **Step 7: Vérifier dans Chrome**, sur le build de production, `/api/search` simulé par l'outil de test (aucune vraie source, aucun crédit)

| N° | Action | Attendu |
| --- | --- | --- |
| 1 | Bouton avec champs vides, puis email, puis case | Inactif, inactif, actif ; redevient inactif si on vide l'email |
| 2 | Lancer, aller sur LABOS, attendre la fin, revenir | « Recherche terminée », bon nombre |
| 3 | Visiter quatre pages, revenir | Brouillon et résultat gardés |
| 4 | Réponse 400, 500, flux coupé | Les trois textes du tableau, brouillon gardé |
| 5 | « Effacer et terminer » pendant une recherche, puis « précédent » | Formulaire et case vides, aucune donnée |
| 6 | Tout au clavier ; largeur 375 px ; texte à 200 % | Utilisable, sans défilement horizontal |
| 7 | `/dev` avec `npm run dev`, les deux tours simulés | Comme avant |

### Task 4: Documentation

**Files:**

- Modify: `docs/DECISIONS.md`, `docs/ARCHITECTURE.md`, `docs/guide/03-application-web.md`, `docs/guide/04-fichiers-du-projet.md`, `docs/guide/05-flux-des-donnees.md`, `docs/guide/06-fonctionnement-de-l-enquete.md`, `README.md`, `CLAUDE.md`

- [ ] **Step 1: `DECISIONS.md`, T20** : section « État et consentement (lot 2) » : état dans la mise en page et non par page (tableau court avec l'option « une page à la fois »), menu jamais bloqué, liste des services fixe et plus large que les envois, dossier `_search`. Dire que la phrase de T19 sur l'état dans la mise en page est faite.

- [ ] **Step 2: Autres documents** : arborescences (ARCHITECTURE, guide 04), rôle des fichiers déplacés, `/osint` n'est plus une page d'attente, `SERVICES` à compléter quand une source est ajoutée (guide 05 et `CLAUDE.md`, section Architecture), écran en partie codé (`README.md`, `CLAUDE.md`).

- [ ] **Step 3: Vérifier**

Run: `npx markdownlint-cli2 "docs/**/*.md"`. Expected: `0 issues`.
Run: `git grep -n -e "dev/cards" -e "dev/ndjson" -e "phrase d'attente" -- README.md CLAUDE.md docs src ":!docs/superpowers"`. Expected: aucun résultat.

- [ ] **Step 4: Commit et pull request (par l'élève)**

```powershell
git add -A src
git commit -m "feat(osint): search form, consent and state kept in the layout (T20)"
git add README.md CLAUDE.md docs
git commit -m "docs: search form and consent (T20)"
git push -u origin feat/ma-fiche-formulaire
gh pr create --base main --title "feat(osint): search form and consent (T20)" --body "Second step of the visitor record: form with consent and the list of services, and a search that goes on while the visitor does a lab. See T20."
```
