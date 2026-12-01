# Outils de l'enseignant et ping-pong des données : plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Étudier les outils proposés par l'enseignant le 2026-12-01 (Maigret, theHarvester, Have I Been Pwned, recherche d'image inversée) et allonger la chaîne de rebonds (« ping-pong ») quand elle apporte un constat, sans rien retirer de l'existant.

**Architecture:** Chaque outil retenu devient une source derrière le port `Source` (T3), ou un lien que le visiteur ouvre lui-même quand aucune API gratuite et légale n'existe. Le ping-pong passe par le moteur existant (T4) : une source renvoie de nouveaux identifiants dans `SourceRecord.identifiers`, le moteur décide du rebond avec `shouldRebound` (T2).

**Tech Stack:** Next.js 16, TypeScript strict, zod, Vitest (lancer `npm test` depuis PowerShell).

**Spec:** réponse de l'enseignant du 2026-12-01 (sources ouvertes, gratuites et légales seulement ; un écran presque vide est acceptable), `docs/CADRAGE.md` section 6, `docs/SOURCES.md`, décisions T1 à T14 et T19.

## Global Constraints

- Ne rien retirer de ce qui existe (demande d'Enzo, 2026-12-01).
- Sources ouvertes, gratuites et légales seulement : aucun service payant, aucun contenu de fuite, pas de requête automatique vers Google ni Yandex (conditions d'utilisation).
- Un rebond n'est ajouté que s'il apporte un constat : une requête de plus sans constat nouveau est refusée (revue de la #95).
- Les dorks par Tavily (#80, #86) appartiennent à Tiago : ne pas les coder ici.
- Une issue GitHub et une pull request relue par étape ; une décision T par étape dans `docs/DECISIONS.md`, documentation mise à jour dans la même pull request (CLAUDE.md).
- Invariants de confidentialité de CLAUDE.md, en particulier : liste blanche de champs, aucune saisie dans les logs, fixtures inventées.

## Étapes

| Étape | Contenu | Décision |
| --- | --- | --- |
| 1 | Direction de l'enseignant, outils proposés, rebond des comptes trouvés par pseudo reporté (documentation seulement) | T14 |
| 2 | Maigret (MIT) : la façon de l'intégrer est décidée au début de l'étape, avec le rebond `PROFIL` | T15 |
| 3 | Domaine personnel (esprit theHarvester) : domaine d'un email hors webmail, page d'accueil du domaine, emails et comptes cités | T16 |
| 4 | Recherche d'image inversée : liens Yandex Images et Google Lens sur chaque photo trouvée, ouverts par le visiteur | T17 |
| 5 | Have I Been Pwned : catalogue gratuit des fuites seulement | T18 |

Chaque étape a son plan, écrit au début de l'étape.

## Review Focus

- T14 ne change aucun code : WhatsMyName ne renvoie toujours aucun identifiant (T7).
- T14 et T19 sont toutes deux dans `DECISIONS.md`, dans l'ordre des numéros, avec leurs lignes du récapitulatif.

---

### Task 1: Documenter T14

**Files:**

- Modify: `docs/DECISIONS.md` (section T14 avant T19, deux lignes du récapitulatif)
- Create: ce plan

- [ ] **Step 1: Écrire T14** : réponse de l'enseignant, tableau des outils proposés (piste et étape), tableau d'options pour le rebond des comptes trouvés par pseudo, option retenue « garder T7 pour l'instant » avec la raison de la revue de la #95, à revoir avec T15.
- [ ] **Step 2: Lancer le lint de la documentation** (PowerShell) : `npx markdownlint-cli2 docs/DECISIONS.md docs/superpowers/plans/2026-12-01-outils-prof-ping-pong.md`. Attendu : aucune erreur.
- [ ] **Step 3: Commit** : `docs: teacher's tools and data ping-pong (T14)`.
