# Ma fiche, lot 1 (flux étendu) : plan de mise en œuvre

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** le flux du moteur dit quelle source a trouvé quoi, y compris « rien », et la ville choisie dans l'annuaire sert au deuxième tour.

**Architecture:** trois changements dans les événements de `investigation.ts` (un nouveau, deux complétés), puis une liste de villes confirmées ajoutée au corps du deuxième tour (`follow-up.ts`), transmise par la route et utilisée par le moteur. La console `/dev` affiche et envoie ces données.

**Tech Stack:** TypeScript strict, zod 4, Vitest, Next.js 16.

**Spec:** `docs/superpowers/specs/2026-12-01-ma-fiche-design.md`, lot 1.

## Global Constraints

- Lire `CLAUDE.md`, `AGENTS.md`, `docs/ARCHITECTURE.md` (section 2) et la spec avant de coder.
- Code et commentaires en anglais ; docs et textes de l'écran en français.
- Tests écrits avant le code ; aucun appel réseau réel ; valeurs inventées.
- Aucun log ni message d'erreur avec une saisie. Aucune nouvelle dépendance.
- Les fiches « possible » et « homonyme probable » restent comptées et jamais envoyées. `source-done` ne contient aucun champ d'une fiche.
- 3 villes au plus, 100 caractères au plus, sinon `invalid_request`.
- Plafonds de Tavily inchangés : 2 recherches au deuxième tour.
- Ne pas commiter ni pousser : l'élève lance les commandes. Aucune mention de Claude ou de l'IA dans les messages.
- Docs sobres, sans emoji ni `---`, tableaux `| --- |`, fins de ligne LF.

## Écarts à la spec

- La liste s'appelle `confirmedCities` (des textes) au lieu de `confirmedValues` : elle ne contient que des villes.
- Le navigateur envoie seulement les villes cochées depuis le dernier tour. Renvoyer les anciennes relancerait les mêmes dorks et dépenserait des crédits Tavily.
- Pour les dorks, `source-done` part seulement si au moins une recherche a été faite. Sinon l'écran dirait « rien trouvé » alors que rien n'a été cherché.

Limite connue : `profile-page` répond « aucune fiche » quand la page est illisible. `source-done` vaut alors 0. Le lot 3 devra dire « rien lu » pour cette source.

## Review Focus

- Une source lente, en panne ou sans quota n'envoie jamais `source-done` : sinon l'écran affiche « rien trouvé » à tort. Tâche 1.
- Une fiche cachée (homonyme) compte dans `records` mais rien de son contenu ne part. Tâche 1.
- Une ville avec des guillemets ne change pas la requête du dork. Tâche 2.
- Cocher seulement une carte d'annuaire, sans compte, lance bien le deuxième tour avec la ville. Tâche 2.
- Une ville envoyée au premier tour, hors du parcours normal, ne casse rien : elle compte comme confirmée. Tâche 2.

### Task 1: Événements

**Files:**

- Modify: `src/server/investigation.ts`, `src/app/dev/investigation-console.tsx`
- Test: `src/server/investigation.test.ts`

**Interfaces:**

- Produces, dans `InvestigationEvent` :

```ts
| { type: "lead"; source: string; identifier: Identifier; confidence: Confidence; path: Identifier[] }
| { type: "source-done"; source: string; identifier: Identifier; records: number }
| { type: "source-failed"; source: string; identifier: Identifier; reason: "error" | "quota" }
```

- [ ] **Step 1: Écrire les tests** dans `describe("investigate")`

```ts
it("says what each source found, also when it found nothing", async () => {
  const full = fake("full", ["EMAIL"], () => [record({ fields: [{ field: "H1", value: "ExampleShop" }] })]);
  const empty = fake("empty", ["EMAIL"], () => []);
  const events = await run([email], [full, empty]);
  expect(ofType(events, "source-done")).toEqual([
    { type: "source-done", source: "full", identifier: email, records: 1 },
    { type: "source-done", source: "empty", identifier: email, records: 0 },
  ]);
  expect(events.map((e) => e.type)).toEqual(["finding", "source-done", "source-done", "done"]);
});

it("counts a hidden record in source-done without its content", async () => {
  const byName = fake("a", ["NOM"], () => [record({ fields: [{ field: "C1", value: "Lausanne" }] })]);
  const events = await run([name], [byName]);
  expect(ofType(events, "source-done")).toEqual([{ type: "source-done", source: "a", identifier: name, records: 1 }]);
  expect(JSON.stringify(events)).not.toContain("Lausanne");
});

it("does not say done for a source that fails", async () => {
  vi.spyOn(console, "error").mockImplementation(() => {});
  const broken = fake("broken", ["EMAIL"], () => {
    throw new Error("boom");
  });
  const events = await run([email], [broken]);
  expect(ofType(events, "source-done")).toEqual([]);
  expect(ofType(events, "source-failed")).toEqual([
    { type: "source-failed", source: "broken", identifier: email, reason: "error" },
  ]);
});
```

Dans `describe("dorks")` :

```ts
it("says what the dorks found, on the typed name, else on the pseudo", async () => {
  const result = { calls: 2, records: [page("value", "I1", "https://club.example/a")] };
  expect(ofType(await run([name, pseudo], [web(result)]), "source-done")).toEqual([
    { type: "source-done", source: "web", identifier: name, records: 1 },
  ]);
  expect(ofType(await run([pseudo], [web({ calls: 1, records: [] })]), "source-done")).toEqual([
    { type: "source-done", source: "web", identifier: pseudo, records: 0 },
  ]);
});

it("says nothing when no dork was sent", async () => {
  expect(ofType(await run([name], [web(none)]), "source-done")).toEqual([]);
});
```

Adapter les attentes existantes :

| Test | Changement |
| --- | --- |
| « searches again a phone found with the email » | `lead` avec `source: "a"` |
| « caps at probable what a bio only cites » | `lead` avec `source: "profile-page"` |
| « reports a failing source », « stops calling a source whose quota is reached », « fails a source slower » | `source-failed` avec `identifier: email` |
| « ends with a done event » | `source-done` (`a`, `email`, 0) avant `done` |
| « keeps the pages found before a quota answer » | `source-failed` avec `identifier: name` ; l'ordre des types ne change pas |

- [ ] **Step 2: Les voir échouer**

Run: `npx vitest run src/server/investigation.test.ts`
Expected: FAIL sur les 5 tests nouveaux, sauf « says nothing when no dork was sent » qui passe déjà, et sur les tests adaptés.

- [ ] **Step 3: Modifier `investigation.ts`**

- `lead` : `source: source.id`.
- Après les fiches d'une source qui a répondu : `source-done` avec `item.identifier` et `records.length`.
- `source-failed` : `item.identifier`.
- Étape des dorks : identifiant `nameInput ?? pseudoInput`. Échec : `source-failed`, comme aujourd'hui, sans `source-done`. Réussite avec `result.calls > 0` : `source-done` après les fiches.
- Commentaire du type : `records` compte aussi les fiches cachées, jamais leur contenu.

- [ ] **Step 4: Les voir passer**

Run: `npx vitest run src/server/investigation.test.ts`
Expected: PASS.

Vérifier que « says nothing when no dork was sent » peut échouer : retirer à la main la condition `result.calls > 0`, relancer (attendu : échec), la remettre.

- [ ] **Step 5: Console `/dev`**

La liste « Identifiants relancés » affiche la source. Une liste « Sources interrogées » affiche `source`, identifiant et nombre de fiches. « Sources en échec » affiche l'identifiant.

- [ ] **Step 6: Vérifier**

Run: `npm test`, `npm run typecheck`, `npm run lint`
Expected: aucun échec.

- [ ] **Step 7: Commit (par l'élève)**

```powershell
git add src/server/investigation.ts src/server/investigation.test.ts src/app/dev/investigation-console.tsx
git commit -m "feat(engine): tell what each source found, also nothing (T20)"
```

### Task 2: Ville choisie au deuxième tour

**Files:**

- Modify: `src/server/domain/follow-up.ts`, `src/app/api/search/route.ts`, `src/server/investigation.ts`, `src/app/dev/cards.ts`, `src/app/dev/investigation-console.tsx`
- Test: `src/server/domain/follow-up.test.ts`, `src/app/api/search/route.test.ts`, `src/server/investigation.test.ts`, `src/app/dev/cards.test.ts`, `src/server/providers/tavily/dorks.test.ts`

**Interfaces:**

- Consumes: rien de la tâche 1.
- Produces: `FollowUp.confirmedCities: string[]`, `MAX_CONFIRMED_CITIES = 3`, `InvestigationOptions.confirmedCities?: readonly string[]`, `cardCities(cards: readonly Card[], ticked: ReadonlySet<string>): string[]`.

- [ ] **Step 1: Écrire les tests**

`follow-up.test.ts` (les deux attentes existantes du schéma entier reçoivent `confirmedCities: []`) :

```ts
it("keeps the cities of the directory cards the visitor ticked", () => {
  expect(followUpSchema.parse({ confirmedCities: [" Neuchâtel "] }).confirmedCities).toEqual(["Neuchâtel"]);
});
```

et trois lignes dans le tableau des refus : 4 villes, une ville de 101 caractères, une ville vide (`" "`).

`route.test.ts` : une ligne « a city that is too long » dans le tableau 400, avec `{ confirmedCities: ["secret_visitor_value".repeat(6)] }`. Plus un test de transmission :

```ts
it("gives the confirmed cities to the dorks of the second round", async () => {
  dorkFake.mockClear();
  const body = {
    firstName: "Léa",
    lastName: "Martin",
    consent: true,
    searched: [{ type: "NOM", value: "Léa Martin" }],
    confirmedCities: ["Neuchâtel"],
  };
  await (await post(JSON.stringify(body))).text();
  expect(dorkFake.mock.calls[0]?.[0]).toMatchObject({ values: { C1: ["Neuchâtel"] }, onlyValues: true });
});
```

`dorkFake` est créé dans `vi.hoisted`, à côté de `investigateFake`, répond `{ calls: 0, records: [] }` et devient le `dork` de la source simulée.

`investigation.test.ts` (ajouter `confirmedCities?: string[]` aux options de `run`) :

```ts
it("uses the city of a ticked directory card in the dorks of the second round", async () => {
  const source = web(none);
  await run([name], [source], { alreadySearched: [name], confirmedCities: ["Neuchâtel"] });
  expect(contextOf(source)[0]).toMatchObject({ values: { C1: ["Neuchâtel"] }, onlyValues: true });
});
```

et dans `describe("investigate")` :

```ts
it("treats a confirmed city as a hint", async () => {
  const pseudo: Identifier = { type: "PSEUDO", value: "lmartin_06" };
  const byPseudo = fake("p", ["PSEUDO"], () => [record({ fields: [{ field: "C1", value: "neuchâtel" }, { field: "E1", value: "Exemple SA" }] })]);
  const without = await run([pseudo], [byPseudo]);
  expect(ofType(without, "finding")).toEqual([]);
  const withCity = await run([pseudo], [byPseudo], { confirmedCities: ["Neuchâtel"] });
  expect(ofType(withCity, "finding").map((e) => e.finding.confidence)).toEqual(["probable", "probable"]);
});
```

`cards.test.ts` :

```ts
describe("cardCities", () => {
  it("gives the city of the ticked directory cards only, once", () => {
    const cards = cardsToConfirm([...account, ...first, ...second]);
    expect(cardCities(cards, new Set(["F2:a", "A1:léa martin#1", "A1:léa martin#2"]))).toEqual(["Neuchâtel"]);
    expect(cardCities(cards, new Set(["F2:a"]))).toEqual([]);
  });

  it("gives each city once and at most three", () => {
    const cards = ["Neuchâtel", "Neuchâtel", "Bienne", "Morat", "Aigle"].map((value, i) => ({
      key: `A1:x#${i}`,
      findings: [finding({ field: "C1", value, card: `A1:x#${i}` })],
    }));
    expect(cardCities(cards, new Set(cards.map((c) => c.key)))).toEqual(["Neuchâtel", "Bienne", "Morat"]);
  });
});
```

`dorks.test.ts` : avec `values: { C1: ['Neuchâtel" OR "x'] }` et `onlyValues: true`, la requête du premier dork est `"Léa Martin" "Neuchâtel OR x"`.

- [ ] **Step 2: Les voir échouer**

Run: `npx vitest run src/server src/app`
Expected: FAIL sur les tests nouveaux, sauf celui de `dorks.test.ts`, qui passe déjà : il protège une règle existante dont dépend maintenant une valeur du navigateur.

- [ ] **Step 3: Écrire le code**

- `follow-up.ts` : `confirmedCities`, textes nettoyés (`trim`), de 1 à 100 caractères, `MAX_CONFIRMED_CITIES` au plus, `[]` par défaut. Le message d'erreur ne contient pas la saisie.
- `route.ts` : transmettre `confirmedCities`.
- `investigation.ts` : pour chaque ville, ajouter à `dorkValues.C1` et à `confirmedValues` (`findingKey("C1", …)`). Retirer le commentaire `shortcut:`.
- `cards.ts` : `cardCities`, valeurs C1 des cartes cochées, sans doublon, 3 au plus. Commentaire : le serveur refuse une liste plus longue.
- `investigation-console.tsx`, `continueInvestigation` : envoyer `confirmedCities: cardCities(cards, ticked)`.

- [ ] **Step 4: Les voir passer**

Run: `npm test`, `npm run typecheck`, `npm run lint`, `npm run build`
Expected: aucun échec.

- [ ] **Step 5: Commit (par l'élève)**

```powershell
git add src
git commit -m "feat(engine): city of a ticked directory card used by the second round (T20)"
```

### Task 3: Documentation et mesure

**Files:**

- Modify: `docs/DECISIONS.md`, `docs/ARCHITECTURE.md`, `docs/CADRAGE.md`, `docs/MESURES.md`, `docs/guide/06-fonctionnement-de-l-enquete.md`

- [ ] **Step 1: `DECISIONS.md`, T20** « Écran Ma fiche : la piste », datée 2026-12-01, après T19 : réponse de Tiago (comment on l'a trouvé, quoi faire, trouver le plus possible), tableau des trois approches de la spec, événements du lot 1 et écarts de ce plan, nouveau critère (5 testeurs, voir la spec) qui remplace le seuil de 25 % de T11, tableau des lots avec leurs dates, qui remplace le planning de T11. Une ligne « Remplacé par T20 » dans T11, sous le critère et sous le planning. Deux lignes au récapitulatif : « Écran de la fiche » et « Critère de réussite ».

- [ ] **Step 2: Autres documents**

| Fichier | Changement |
| --- | --- |
| `ARCHITECTURE.md` | Événements dans le diagramme de séquence, `confirmedCities` dans le deuxième tour et dans la ligne de `follow-up.ts` |
| `guide/06` | Tableau des messages (`source-done`, identifiant des échecs), tableau du deuxième tour (`confirmedCities`, limite 3), phrase « les cartes d'annuaire ne relancent rien » corrigée : leur ville sert aux dorks |
| `MESURES.md` | Le seuil de 25 % devient un indicateur, renvoi à T20 |
| `CADRAGE.md` | Section 11, seulement si elle contredit T20 |

- [ ] **Step 3: Vérifier**

Run: `npx markdownlint-cli2 "docs/**/*.md"`
Expected: `0 issues`.
Run: `git grep -n -e "ne relancent rien" -e "25 %" -- docs ":!docs/superpowers"`
Expected: chaque ligne restante est à jour ou marquée « Remplacé par T20 ».

- [ ] **Step 4: Mesure du panel (par l'élève)**

Avec `npm run dev` et la console, Tiago et Enzo notent dans `MESURES.md` une ligne avant (`main`) et une après, en nombres seulement. Cocher leur fiche search.ch. Chaque essai dépense des crédits Tavily et search.ch : une seule mesure par personne.

- [ ] **Step 5: Commit et pull request (par l'élève)**

```powershell
git add docs
git commit -m "docs: Ma fiche screen and new success criterion (T20)"
git push -u origin feat/ma-fiche-flux
gh pr create --base main --title "feat(engine): wider event stream and chosen city (T20)" --body "First step of the visitor record: each source says what it found, and the city of a ticked directory card feeds the second round. See T20."
```
