# Socle du site : plan de mise en œuvre

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** un site avec un accueil, les pages OSINT et LABOS, un menu commun et un bouton qui efface tout, pour que Tiago (Ma fiche) et Enzo (labos) travaillent en parallèle.

**Architecture:** des pages statiques de l'App Router. La liste `labos.ts` est la seule chose partagée entre les labos ; un test la compare aux dossiers. Le menu est un composant client placé dans la mise en page commune.

**Tech Stack:** Next.js 16, React 19, Tailwind 4, TypeScript strict, Vitest.

**Spec:** `docs/superpowers/specs/2026-12-01-socle-site-design.md`

## Global Constraints

- Lire `CLAUDE.md`, `AGENTS.md`, `docs/ARCHITECTURE.md` (section 2) et la spec avant de coder.
- Code et commentaires en anglais ; docs et textes de l'écran en français, avec tutoiement.
- Aucune nouvelle dépendance ; shadcn/ui n'est pas installé.
- Zéro stockage, aucun log. Les champs de saisie portent `autoComplete="off"`.
- `/dev` n'est pas modifiée.
- Ne pas commiter ni pousser : l'élève lance les commandes. Aucune mention de Claude ou de l'IA dans les messages.
- Docs sobres, sans emoji ni `---`, tableaux `| --- |`, fins de ligne LF.

## Écart à la spec

Le test des labos vérifie aussi l'inverse : un dossier de labo qui a un `page.tsx` doit être dans la liste. Sinon un labo fusionné resterait invisible sans erreur.

## Review Focus

- « Précédent » après l'effacement : les données ne reviennent pas. Tâche 2, vérification 4.
- « Annuler » dans la confirmation : rien n'est effacé. Tâche 2, vérification 3.
- Un `slug` avec majuscule, accent ou espace casse l'adresse : le test le refuse. Tâche 1.
- Un labo oublié dans la liste, ou une carte sans page : le test échoue. Tâche 1.
- Aller d'OSINT à LABOS par le menu puis revenir : la saisie est toujours là. Tâche 2, vérification 2.

### Task 1: Pages OSINT et LABOS

**Files:**

- Create: `src/app/labos/labos.ts`, `src/app/labos/page.tsx`, `src/app/osint/page.tsx`
- Test: `src/app/labos/labos.test.ts`

**Interfaces:**

- Produces: `export interface Labo { slug: string; title: string; minutes: number; pitch: string }` et `export const LABOS: readonly Labo[]` (vide), dans `labos.ts`.

- [ ] **Step 1: Écrire le test**

```ts
import { existsSync, readdirSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { expect, it } from "vitest";
import { LABOS } from "./labos";

const directory = fileURLToPath(new URL(".", import.meta.url));
const slugs = LABOS.map((labo) => labo.slug);

it("gives each lab its own address", () => {
  expect(new Set(slugs).size).toBe(slugs.length);
});

it("uses only lowercase letters, digits and hyphens in addresses", () => {
  for (const slug of slugs) expect(slug).toMatch(/^[a-z0-9]+(-[a-z0-9]+)*$/);
});

it("lists exactly the folders that have a page", () => {
  const folders = readdirSync(directory, { withFileTypes: true })
    .filter((entry) => entry.isDirectory() && existsSync(`${directory}/${entry.name}/page.tsx`))
    .map((entry) => entry.name);
  expect([...slugs].sort()).toEqual(folders.sort());
});
```

- [ ] **Step 2: Le voir échouer**

Run: `npx vitest run src/app/labos`
Expected: FAIL, `./labos` introuvable.

- [ ] **Step 3: Créer `labos.ts`** avec l'interface et la liste vide (Interfaces ci-dessus).

- [ ] **Step 4: Voir le test passer, puis échouer pour la bonne raison**

Run: `npx vitest run src/app/labos`. Expected: 3 tests passent.
Ajouter à la main `{ slug: "Essai Faux", title: "x", minutes: 1, pitch: "x" }`, relancer. Expected: 2 tests échouent (format, dossier absent). Retirer l'entrée, relancer. Expected: 3 tests passent.

- [ ] **Step 5: Écrire les deux pages** (Server Components, `export default function`, `metadata.title` « LABOS » et « OSINT »)

- `labos/page.tsx` : titre `h1` « LABOS ». Liste vide : « Les labos arrivent bientôt ». Sinon une liste `ul`, un `Link` par labo vers `/labos/${slug}` avec le titre (`h2`), « {minutes} min » et la phrase.
- `osint/page.tsx` : titre `h1` « OSINT » et « La recherche de ta fiche arrive bientôt ».

- [ ] **Step 6: Vérifier**

Run: `npm test`, `npm run typecheck`, `npm run lint`
Expected: aucun échec.

- [ ] **Step 7: Commit (par l'élève)**

```powershell
git add src/app/labos src/app/osint
git commit -m "feat(app): OSINT and LABOS pages"
```

### Task 2: Menu, effacement et accueil

**Files:**

- Create: `src/app/site-header.tsx`
- Modify: `src/app/layout.tsx`, `src/app/page.tsx` (remplacé)
- Delete: `public/file.svg`, `public/globe.svg`, `public/next.svg`, `public/vercel.svg`, `public/window.svg`

**Interfaces:**

- Consumes: les adresses `/osint` et `/labos` (tâche 1).
- Produces: `export function SiteHeader()` et `export function eraseAll(): void` dans `site-header.tsx`. Le minuteur d'inactivité (#32) appellera `eraseAll`.

- [ ] **Step 1: Écrire `site-header.tsx`** (`"use client"`)

- `eraseAll()` : `window.location.replace("/")`. Commentaire : un chargement complet vide aussi les pages que Next.js garde cachées (`cacheComponents`).
- `SiteHeader` : `header` avec un `nav` (`aria-label="Menu principal"`) et les liens `next/link` Accueil (`/`), OSINT (`/osint`), LABOS (`/labos`). `aria-current="page"` si `usePathname()` est égal à l'adresse du lien, avec une marque visible.
- Un `button type="button"` « Effacer et terminer » : si `window.confirm("Effacer tes données et revenir à l'accueil ?")` est vrai, appeler `eraseAll()`.
- Un `useEffect` ajoute à `window` un écouteur `pageshow` qui fait `window.location.reload()` quand `event.persisted` est vrai, et le retire au nettoyage.

- [ ] **Step 2: Modifier `layout.tsx`** : `lang="fr"` ; `title: { default: "OSINT Open Doors", template: "%s | OSINT Open Doors" }` ; description « Découvre ce qu'internet sait de toi et apprends à te protéger. » ; `<SiteHeader />` avant `{children}`.

- [ ] **Step 3: Remplacer `page.tsx`** : `main` avec un `h1`, une phrase, et deux liens visibles vers `/osint` et `/labos`, chacun avec une phrase d'explication. Aucune image. Supprimer les cinq fichiers SVG.

- [ ] **Step 4: Vérifier automatiquement**

Run: `npm test`, `npm run typecheck`, `npm run lint`, `npm run build`
Expected: aucun échec ; le build liste `/`, `/osint` et `/labos`, marquées `○ (Static)`.

- [ ] **Step 5: Vérifier à la main**

Ajouter un champ temporaire à `osint/page.tsx` : `<input aria-label="Essai" autoComplete="off" />`. Lancer `npm run build` puis `npm start` et ouvrir `http://localhost:3000`.

| N° | Action | Attendu |
| --- | --- | --- |
| 1 | Parcourir le menu avec Tab et Entrée, puis à la souris | Les trois liens et le bouton répondent ; le lien courant est marqué |
| 2 | Taper un texte dans OSINT, aller sur LABOS par le menu, revenir | Le texte est là |
| 3 | « Effacer et terminer », puis Annuler | Le texte est là |
| 4 | « Effacer et terminer », puis OK, puis « précédent » plusieurs fois | Le texte n'est nulle part, y compris en retournant sur OSINT |
| 5 | Ouvrir `/dev` avec `npm run dev` | La console est comme avant, sous le menu |

Retirer le champ temporaire. `git diff src/app/osint` ne doit rien montrer.

- [ ] **Step 6: Commit (par l'élève)**

```powershell
git add -A src/app public
git commit -m "feat(app): common menu, home page and full erase"
```

### Task 3: Documentation

**Files:**

- Create: `docs/guide/07-creer-un-labo.md`
- Modify: `docs/DECISIONS.md`, `docs/ARCHITECTURE.md`, `docs/guide/03-application-web.md`, `docs/guide/04-fichiers-du-projet.md`, `README.md`, `CLAUDE.md`

**Interfaces:**

- Consumes: noms et comportements des tâches 1 et 2.

- [ ] **Step 1: `DECISIONS.md`, T19** « Site en deux parties, OSINT et LABOS », datée 2026-12-01, placée avant le récapitulatif : la nouvelle direction (former les visiteurs, garder l'enquête et ses rebonds, sources gratuites), le tableau des trois approches de la spec, l'effacement par chargement complet et sa raison, la limite de 3 pages gardées. Dire que le critère et le planning de T11 seront revus avec « Ma fiche ». Deux lignes au récapitulatif : « Site » et « Effacement ».

- [ ] **Step 2: `07-creer-un-labo.md`** : les règles d'un labo de la spec, mot pour mot, puis les étapes (branche `feat/labo-<nom>` depuis `main`, dossier, ligne dans `labos.ts`, `npm test`, `npm run typecheck`, `npm run lint`, `npm run build`, pull request). Ajouter le guide à la liste de `README.md` entre 06 et le glossaire, renuméroter.

- [ ] **Step 3: Autres documents**

| Fichier | Changement |
| --- | --- |
| `ARCHITECTURE.md` | Arborescence (section 4) ; invariant « Effacement côté poste » : bouton en place (T19), minuteur pas encore codé (#32) |
| `guide/03` | `/osint` et `/labos` dans la liste des adresses |
| `guide/04` | Arborescence, rôle des nouveaux fichiers, `page.tsx` est l'accueil, section `public/` |
| `README.md`, `CLAUDE.md` | But : deux parties, renvoi à T19 ; dans `CLAUDE.md`, lire le guide 07 avant de créer un labo |

- [ ] **Step 4: Vérifier**

Run: `npx markdownlint-cli2 "docs/**/*.md"`
Expected: `0 issues`.
Run: `git grep -n -e "next.svg" -e "page par défaut de Next" -- README.md CLAUDE.md docs ":!docs/superpowers"`
Expected: aucun résultat.

- [ ] **Step 5: Commit et pull request (par l'élève)**

```powershell
git add README.md CLAUDE.md docs
git commit -m "docs: two-part site and lab guide (T19)"
git push -u origin feat/socle-site
```
