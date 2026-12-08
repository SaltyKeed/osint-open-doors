# Labo « Forge ton mot de passe » : plan de mise en œuvre

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** premier labo de la page LABOS : le visiteur mesure un mot de passe inventé, puis une phrase de passe, et vérifie chacun dans Pwned Passwords.

**Architecture:** deux fichiers de logique testés dans `src/app/labos/mot-de-passe/` : `strength.ts` (moteur zxcvbn-ts configuré une fois, conseil pour la phrase) et `pwned.ts` (empreinte SHA-1, appel par préfixe de 5 caractères, lecture de la réponse). Un composant client `password-lab.tsx` affiche les deux étapes et la fin ; `page.tsx` (serveur) porte le titre. Tout se calcule dans le navigateur : le serveur du site n'intervient pas.

**Tech Stack:** Next.js 16, React 19, TypeScript strict, Tailwind, Vitest, zod, `@zxcvbn-ts/core` 4.3.0, `@zxcvbn-ts/language-common` 4.2.0, `@zxcvbn-ts/language-fr` 4.1.3.

**Spec:** `docs/superpowers/specs/2026-12-08-labo-mot-de-passe-design.md`. Issue #102.

## Global Constraints

- Lire `CLAUDE.md`, `AGENTS.md`, `docs/guide/07-creer-un-labo.md` et `docs/ARCHITECTURE.md` (section 2) avant de coder.
- Code et commentaires en anglais ; textes de l'écran en français, avec tutoiement.
- Tests écrits avant le code. Toute donnée externe (réponse de Pwned Passwords) passe par un schéma zod.
- Aucun stockage (`localStorage`, cookie), aucun `console.log` d'une saisie ou d'une réponse.
- Seuls les 5 premiers caractères hexadécimaux du SHA-1 quittent le poste, avec l'en-tête `Add-Padding: true`.
- Champs : `type="password"` avec un bouton œil, `autoComplete="off"`, `maxLength={64}`. Utilisable au clavier.
- Temps affiché : scénario `offlineSlowHashingXPerSecond` seulement (celui de Bitwarden ; changé le 2026-12-08, voir T22).
- Entrée `LABOS` : `{ slug: "mot-de-passe", title: "Forge ton mot de passe", minutes: 4, pitch: "Combien de temps tiendrait-il ?" }`.
- Idée à retenir, texte exact : « Une phrase longue bat un mot compliqué. »
- Pwned Passwords n'entre pas dans `src/shared/services.ts` (voir la spec, Contraintes).
- Ne pas commiter ni pousser : l'élève lance les commandes. Aucune mention de Claude ou de l'IA.
- Docs sobres, sans emoji ni `---`, tableaux `| --- |`, langage sur chaque bloc de code, fins de ligne LF.
- Tests lancés par PowerShell (`npm test`) : sous Git Bash, Vitest échoue.

## Précisions à la spec

- Le moteur donne déjà les durées en français (`crackTimes.offlineSlowHashingXPerSecond.display`). Au-delà de 100 ans, il renvoie « siècles » : l'écran affiche alors « des siècles ».
- Conseil de l'étape 2 : moins de 4 mots donne « Écris au moins 4 mots. » ; 4 mots ou plus mais moins d'un an (31 536 000 secondes) donne « Ajoute un mot qui n'a rien à voir avec le reste. » ; sinon aucun conseil.
- Un résultat de fuite est effacé dès que le texte change : il ne doit jamais s'afficher à côté d'un autre texte que celui vérifié.

## Review Focus

- Le visiteur modifie le texte après la vérification : l'ancien résultat disparaît. Tâche 3.
- Pwned Passwords ne répond pas, répond 503 ou renvoie un corps inattendu : « Vérification impossible pour l'instant », le labo continue. Tâche 2.
- Site ouvert en `http` sur une adresse IP (`crypto.subtle` absent) : même message, pas de plantage. Tâche 2.
- Les lignes de remplissage (`…:0`) ajoutées par `Add-Padding` ne comptent pas comme une fuite. Tâche 2.
- Champ vide : pas de temps affiché, bouton de vérification désactivé, « Suivant » reste possible. Tâche 3.

### Task 1: Moteur de solidité et décision T22

**Files:**

- Modify: `package.json`, `package-lock.json` (trois dépendances, versions exactes ci-dessus)
- Create: `src/app/labos/mot-de-passe/strength.ts`
- Test: `src/app/labos/mot-de-passe/strength.test.ts`
- Modify: `docs/DECISIONS.md` (T22 à la fin, et une ligne dans le récapitulatif ; prévue en T21, renumérotée car T21 a été pris sur main), `docs/ARCHITECTURE.md` (section 5, stack)

**Interfaces:**

- Produces:
  - `interface Strength { seconds: number; display: string; warning: string | null; suggestions: string[] }`
  - `checkStrength(password: string): Strength`
  - `phraseAdvice(phrase: string, strength: Strength): string | null`
  - `ONE_YEAR_SECONDS = 31_536_000`

- [ ] **Step 1: Installer les dépendances**

Run: `npm install --save-exact @zxcvbn-ts/core@4.3.0 @zxcvbn-ts/language-common@4.2.0 @zxcvbn-ts/language-fr@4.1.3`
Expected: les trois paquets dans `dependencies`, sans `^`.

- [ ] **Step 2: Écrire les tests**

```ts
it("finds a first name and a year quickly", () => {
  const s = checkStrength("Marie2008!");
  expect(s.seconds).toBeLessThan(ONE_YEAR_SECONDS);
});
it("explains a keyboard pattern in French", () => {
  expect(checkStrength("azertyuiop").warning).toMatch(/clavier/i);
});
it("rates a long phrase far above a short password", () => {
  expect(checkStrength("ma tortue mange des pneus bleus").seconds)
    .toBeGreaterThan(checkStrength("Marie2008!").seconds * 1000);
});
it("shows 'des siècles' beyond a century", () => {
  expect(checkStrength("ma tortue mange des pneus bleus le mardi").display).toBe("des siècles");
});
it("gives nothing to show for an empty field", () => {
  expect(checkStrength("")).toEqual({ seconds: 0, display: "", warning: null, suggestions: [] });
});
const weak = { seconds: 10, display: "10 secondes", warning: null, suggestions: [] };
const strong = { ...weak, seconds: ONE_YEAR_SECONDS };
it("asks for 4 words", () => expect(phraseAdvice("jaime mon chien", strong)).toBe("Écris au moins 4 mots."));
it("asks for an unrelated word", () =>
  expect(phraseAdvice("je suis le meilleur", weak)).toBe("Ajoute un mot qui n'a rien à voir avec le reste."));
it("has no advice for a strong phrase", () => expect(phraseAdvice("ma tortue mange des pneus", strong)).toBeNull());
```

- [ ] **Step 3: Lancer les tests, ils échouent**

Run: `npm test -- strength`
Expected: FAIL, module `./strength` introuvable.

- [ ] **Step 4: Écrire `strength.ts`**

Une seule `new ZxcvbnFactory({ translations, graphs, dictionary })` au niveau du module (dictionnaires `language-common` et `language-fr` fusionnés, traductions françaises). Les mots sont comptés sur les espaces après `trim`.

- [ ] **Step 5: Lancer les tests, ils passent**

Run: `npm test -- strength`
Expected: PASS. Si `azertyuiop` ou les seuils ne donnent pas le résultat prévu, ajuster l'exemple, pas le seuil.

- [ ] **Step 6: Documenter T22**

T22 « Labo des mots de passe : moteur de solidité », daté du 2026-12-08 : tableau des approches de la spec (zxcvbn-ts dans le navigateur marqué « (retenu) », site externe, calcul maison), et la raison pour laquelle Pwned Passwords reste hors de `services.ts`. Ajouter zxcvbn-ts à la stack de `ARCHITECTURE.md`.

### Task 2: Vérification Pwned Passwords

**Files:**

- Create: `src/app/labos/mot-de-passe/pwned.ts`
- Test: `src/app/labos/mot-de-passe/pwned.test.ts`
- Modify: `docs/SOURCES.md` (nouvelle section `## 11. Labos` à la fin)

**Interfaces:**

- Produces:
  - `type PwnedResult = { status: "found"; count: number } | { status: "absent" } | { status: "unavailable" }`
  - `sha1Hex(text: string): Promise<string>` (40 caractères, majuscules)
  - `checkPwned(password: string, fetchImpl?: typeof fetch): Promise<PwnedResult>`
  - `PWNED_RANGE_URL = "https://api.pwnedpasswords.com/range/"`

- [ ] **Step 1: Écrire les tests**

Fausse fonction `fetch` passée en paramètre ; corps inventés.

```ts
it("hashes like SHA-1", async () =>
  expect(await sha1Hex("password")).toBe("5BAA61E4C9B93F3F0682250B6CF8331B7EE68FD8"));
it("sends only the first 5 characters, with padding", async () => {
  const fake = vi.fn(async () => new Response("1E4C9B93F3F0682250B6CF8331B7EE68FD8:42\r\n"));
  await checkPwned("password", fake);
  expect(fake).toHaveBeenCalledWith(`${PWNED_RANGE_URL}5BAA6`, expect.objectContaining({ headers: { "Add-Padding": "true" } }));
});
it("returns the count when the suffix is listed", ...)        // { status: "found", count: 42 }
it("ignores padding lines with a count of 0", ...)            // suffix listed with :0 -> { status: "absent" }
it("is absent when the suffix is not listed", ...)
it("is unavailable on an HTTP error", ...)                    // new Response("", { status: 503 })
it("is unavailable when fetch throws", ...)
it("is unavailable when a line is malformed", ...)            // "pas une réponse"
```

- [ ] **Step 2: Lancer les tests, ils échouent**

Run: `npm test -- pwned`
Expected: FAIL, module `./pwned` introuvable.

- [ ] **Step 3: Écrire `pwned.ts`**

`crypto.subtle.digest("SHA-1", …)`. Une ligne valide suit `/^[0-9A-F]{35}:\d+$/` (schéma zod sur le tableau des lignes non vides, `\r\n` ou `\n`). Toute exception (y compris `crypto.subtle` absent hors contexte sécurisé) donne `unavailable`. Aucun log.

- [ ] **Step 4: Lancer les tests, ils passent**

Run: `npm test -- pwned`
Expected: PASS.

- [ ] **Step 5: Ajouter Pwned Passwords à `docs/SOURCES.md`**

Une ligne : appel `GET https://api.pwnedpasswords.com/range/{5 caractères}`, en-tête `Add-Padding: true` ; entrée : début de l'empreinte SHA-1 ; renvoie : suffixes et nombre d'apparitions ; gratuit, sans clé ; utilisé par le labo `mot-de-passe` seulement, pas par l'enquête.

### Task 3: Écran du labo et entrée dans LABOS

**Files:**

- Create: `src/app/labos/mot-de-passe/page.tsx` (serveur, `metadata.title = "Forge ton mot de passe"`)
- Create: `src/app/labos/mot-de-passe/password-lab.tsx` (`"use client"`)
- Modify: `src/app/labos/labos.ts` (entrée des contraintes globales)
- Modify: `docs/guide/07-creer-un-labo.md` (l'exemple renvoie au labo réel), `README.md` si une liste des labos ou des services y figure

**Interfaces:**

- Consumes: `checkStrength`, `phraseAdvice`, `Strength` (tâche 1) ; `checkPwned`, `PwnedResult` (tâche 2).

- [ ] **Step 1: Écrire l'écran**

Trois vues dans un état local (`step: 1 | 2 | 3`), comme le croquis de la spec :

- Étape 1 : consigne « Invente-le. Ne tape jamais un vrai mot de passe. » au-dessus du champ ; temps (« Temps pour le casser : … »), `warning` et `suggestions` sous le champ ; bouton « Est-il dans une fuite ? » avec, à côté, « Seuls 5 caractères de son empreinte partent vers Pwned Passwords. » ; bouton « Suivant ».
- Étape 2 : « Écris une phrase d'au moins 4 mots, à toi. » ; temps de la phrase et « (avant : … ) » ; conseil `phraseAdvice` ; même bouton de fuite (« Est-elle dans une fuite ? ») ; bouton « Terminer ».
- Étape 3 : « Une phrase longue bat un mot compliqué. », les deux temps côte à côte, lien « Retour aux labos » vers `/labos`.
- Résultats de fuite : « Vu N fois dans des fuites » (N avec séparateur de milliers `fr-CH`), « Jamais vu dans une fuite connue », « Vérification impossible pour l'instant ». Le résultat est remis à `null` à chaque changement du texte ; le bouton est désactivé pendant l'appel et si le champ est vide.
- Résultats annoncés dans une zone `aria-live="polite"`. Le focus va au champ de l'étape affichée.

- [ ] **Step 2: Ajouter l'entrée à `LABOS`**

- [ ] **Step 3: Vérifications**

Run (PowerShell) : `npm test; npm run typecheck; npm run lint; npm run build`
Expected: tout passe, `labos.test.ts` compris.

- [ ] **Step 4: Essai dans le navigateur**

Run: `npm run dev`, ouvrir `http://localhost:3000/labos/mot-de-passe`.
Expected: `Marie2008!` donne un temps court et une raison ; la vérification affiche un nombre ; modifier le texte efface le résultat ; tout le parcours se fait au clavier (Tab, Entrée) ; l'onglet Réseau ne montre qu'un appel `range/XXXXX` par clic.

- [ ] **Step 5: Commandes pour l'élève**

```powershell
git add package.json package-lock.json src/app/labos docs
git commit -m "feat(labos): password lab with strength estimate and Pwned Passwords check (#102)"
git push -u origin feat/labo-mot-de-passe
```

Puis la pull request vers `main`, avec `Closes #102`.
