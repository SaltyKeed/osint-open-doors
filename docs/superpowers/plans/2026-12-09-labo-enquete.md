# Labo « Enquête sur Léo » : plan d'implémentation

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** un labo où le visiteur parcourt le profil inventé de Léo sur le réseau Clix et répond à 4 questions dont les réponses sont trahies par ses publications et stories.

**Architecture:** un dossier `src/app/labos/enquete/` : les données du personnage (`profile.ts`), la logique du quiz (`quiz.ts`), chacun testé, et l'écran en composants client. Les images, converties en WebP, sont dans `public/labos/enquete/`.

**Tech Stack:** Next.js 16, React 19, Tailwind v4, `<dialog>` natif, comme les autres fenêtres du site, `next/image` avec `unoptimized`, Vitest.

**Spec:** `docs/superpowers/specs/2026-12-09-labo-enquete-design.md`

## Global Constraints

- Règles du guide 07 : aucune donnée du visiteur, aucun stockage, aucun log, aucun service externe, 3 à 5 minutes, clavier.
- Slug `enquete`, titre « Enquête sur Léo », 4 minutes.
- Pseudo `leo_var10`, réseau « Clix », mot de passe `Rocky2006!`, adresse « Rue des Vergers 12, 2099 Montaval », départ le 14 juillet.
- Interface en français, code et commentaires en anglais.
- Images WebP, au plus 1080 px de large, affichées avec `next/image` en `unoptimized` : elles sont déjà réduites, et l'image Docker n'a pas à les retraiter.
- Pas de commit sans demande d'Enzo (règle de la session).

## Review Focus

- Le visiteur valide sans choisir : le bouton « Valider » reste inactif tant qu'aucun choix n'est fait.
- Une fenêtre de story ouverte sur la dernière image : la flèche droite ne sort pas du tableau, elle ferme la story.
- Une image manquante dans `public/` : un test échoue au lieu d'une image cassée au stand.
- Un indice qui vise un identifiant qui n'existe pas : un test échoue.
- Recommencer après la fin : tout revient à la question 1, aucun indice surligné.

---

### Task 1: Images

**Files:**

- Create: `public/labos/enquete/*.webp` (23 fichiers au plus)

- [ ] Convertir les images collées par Enzo avec `sharp` (déjà dans `node_modules`), script dans le dossier temporaire, pas dans le dépôt : largeur maximale 1080 px, qualité 80.
- [ ] Noms : `profil`, `post-plage`, `post-anniversaire`, `post-rocky`, `post-setup`, `post-novatek`, `post-but`, `post-equipe`, `post-selfie`, `post-lac`, `post-burger`, `post-baskets` (le portrait reprend `profil`), `story-vestiaire`, `story-badge`, `story-colis`, `story-balcon`, `story-carte`, `story-terrasse`, `story-gyros`, `story-rocky`.
- [ ] Vérifier : chaque fichier fait moins de 250 Ko.

### Task 2: Données et logique

**Files:**

- Create: `src/app/labos/enquete/profile.ts`, `src/app/labos/enquete/quiz.ts`
- Test: `src/app/labos/enquete/profile.test.ts`, `src/app/labos/enquete/quiz.test.ts`

**Interfaces:**

- Produces (`profile.ts`) :
  - `interface Post { id: string; image: string; alt: string; caption: string; date: string; likes: number; comments: readonly Comment[] }`
  - `interface Story { id: string; image: string; alt: string; text?: string }`
  - `interface Highlight { id: string; title: string; emoji: string; stories: readonly Story[] }`
  - `interface Clue { target: string; detail: string }` (`target` est l'id d'une publication ou d'une story)
  - `interface Question { id: string; prompt: string; choices: readonly string[]; answer: string; clues: readonly Clue[] }`
  - `PROFILE` (pseudo, nom, bio, compteurs, avatar), `POSTS`, `HIGHLIGHTS`, `QUESTIONS`, `TAKEAWAY`
- Produces (`quiz.ts`) :
  - `isRight(question: Question, choice: string): boolean`
  - `highlighted(question: Question | undefined): { posts: Set<string>; highlights: Set<string> }` : les publications visées, et les stories à la une qui contiennent une story visée
  - `score(questions: readonly Question[], answers: readonly string[]): number`

- [ ] **Tests `profile.test.ts`** :
  - `gives 12 posts and 4 questions`
  - `puts the answer of each question among its choices, once`
  - `points every clue to an existing post or story`
  - `finds every image in public/labos/enquete` (lit le disque avec `node:fs`)
  - `keeps the persona of the spec` : `PROFILE.handle === "leo_var10"`, une question a la réponse `Rocky2006!`
- [ ] **Tests `quiz.test.ts`** :
  - `accepts only the right choice`
  - `highlights the posts and the highlights that hold the clues` (question de l'adresse : aucune publication, la story à la une « Chez moi »)
  - `highlights nothing without a question` (fin du labo)
  - `counts the right answers`
- [ ] Lancer : `npx vitest run src/app/labos/enquete` (PowerShell), échec attendu.
- [ ] Écrire les données (textes de la spec, légendes et commentaires inventés) et la logique.
- [ ] Relancer : succès attendu.

### Task 3: Écran

**Files:**

- Create: `src/app/labos/enquete/page.tsx`, `modal.tsx`, `investigation-lab.tsx` (état du quiz), `profile-view.tsx` (en-tête, stories à la une, grille), `post-dialog.tsx`, `story-dialog.tsx`, `quiz-panel.tsx`
- Modify: `src/app/labos/labos.ts` (entrée `enquete`)

**Interfaces:**

- Consumes : Task 2.
- `ProfileView({ highlightedPosts, highlightedHighlights, onOpenPost, onOpenHighlight })`
- `PostDialog({ post, open, onOpenChange })`, `StoryDialog({ highlight, open, onOpenChange })` (`<dialog>` natif dans `modal.tsx` : focus rendu au déclencheur, Échap ferme)
- `QuizPanel({ step, ... })` : question, choix en `radiogroup`, « Valider », retour, « Question suivante » ; à la fin, score, liste de ce qu'un inconnu sait, idée à retenir, lien vers `/labos/mot-de-passe`, « Recommencer »

- [ ] Page dans `PageShell` (`width="wide"`), profil à gauche, questions à droite ; une colonne sous 1024 px.
- [ ] Story : image verticale, barres de position, flèches gauche et droite, clic sur la moitié gauche ou droite ; après la dernière, la story se ferme.
- [ ] Indices : contour bleu et badge « indice » sur les publications et cercles visés ; aucune animation avec `motion-reduce`.
- [ ] Vérifier `npm run typecheck`, `npm run lint`, test `labos.test.ts`.

### Task 4: Documentation et vérification

**Files:**

- Modify: `docs/DECISIONS.md` (T25), `docs/ARCHITECTURE.md` (arbre), `docs/guide/04-fichiers-du-projet.md`, `README.md` si la liste des labos y est

- [ ] T25 : contenu inventé, images générées par Enzo avec ChatGPT, réseau Clix, approches comparées (reprend la spec).
- [ ] `npm test`, `npm run typecheck`, `npm run lint`, `npm run build`, markdownlint sur `docs/`.
- [ ] Scénario CDP : Tab jusqu'à une publication, Entrée ouvre, Échap rend le focus ; une story au clavier ; les 4 questions ; capture d'écran ; URL, stockage et console vides.
