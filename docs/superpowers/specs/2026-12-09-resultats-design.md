# Parcours de l'enquête et page des résultats : conception

Date : 2026-12-09. Issue #129. Fait suite aux tests de #34 et à la relecture
de #128 (écran d'accueil, T23). Les recommandations de l'analyse UX sont
retenues ; elles deviennent la décision T24 dans la pull request de la refonte.

## Constats

| # | Problème | Cause dans le code |
| --- | --- | --- |
| 1 | `/osint` relance une recherche | `src/app/osint/page.tsx` affiche `SearchForm`, qui appelle `start()`. |
| 2 | Le deuxième tour ne se voit pas | Les cartes ne sont que sur `/osint` et `/dev`. Le Stepper de l'accueil passe à l'étape 3 dès `done`. « Voir ma piste détaillée » s'affiche pendant l'enquête. Après « Continuer », rien ne dit « +N » ou « rien de plus ». Une carte d'annuaire ne relance qu'un dork sur la ville, une page web ne relance rien (T6). Les arcs du globe sont calculés sur tous les événements : au deuxième tour ils sont déjà pleins. |
| 3 | « Ta piste » est peu digeste | Elle suit l'arbre du moteur (saisie, identifiant, source), avec des statuts techniques et un encadré « À faire » répété sous chaque source. |
| 4 | Compteurs de l'accueil incomplets | `sheetCounts` (`src/lib/intake-search.ts`) ne compte ni B (téléphone, adresse) ni C (ville). |
| 5 | Saisie refusée sans issue | Sur `refused`, l'accueil demande de vérifier la saisie alors que le formulaire a disparu. |

## Parcours

Tout ce qui envoie une requête se passe sur l'accueil, avec le globe : saisie,
premier tour, confirmation des cartes, deuxième tour. `/osint` sert seulement
à consulter les résultats.

```mermaid
flowchart TD
    A["Accueil : saisie et consentement"] -->|"Lancer"| B["Accueil : enquête en direct, tour 1"]
    A -->|"saisie refusée"| A
    B -->|"done, au moins une carte"| C["Accueil : Est-ce bien toi ?"]
    B -->|"done, aucune carte"| E["Accueil : ta fiche est prête"]
    B -->|"failed ou interrupted"| E
    C -->|"Continuer avec N cartes"| D["Accueil : deuxième tour"]
    C -->|"Aucun n'est à moi"| E
    D -->|"done, nouvelles cartes"| C
    D -->|"done"| E
    E -->|"Voir mes résultats"| F["/osint : résultats et plan d'action"]
    F -->|"lien vers un labo"| G["/labos/..."]
    G --> F
    E -->|"Effacer et terminer"| H["Dialogue de confirmation"]
    F -->|"Effacer et terminer"| H
    H -->|"Oui"| A
    I["Inactivité"] --> A
```

| Étape | Écran | Changement | Raison |
| --- | --- | --- | --- |
| 1. Saisie | Accueil, formulaire | Sur `refused`, retour au formulaire avec les valeurs et l'erreur sous le champ. | Supprime une impasse. |
| 2. Tour 1 | Accueil, panneau fiche | Pas de lien vers `/osint` pendant l'enquête ; six tuiles de thème au lieu de quatre blocs. | Le visiteur ne quitte pas l'écran avant la confirmation. |
| 3. Est-ce bien toi ? | Accueil, même panneau | Nouvel état, seulement si `done` et au moins une carte. | Le deuxième tour devient une étape visible. |
| 4. Tour 2 | Accueil, globe et panneau | Les arcs repartent de zéro avec les événements du tour ; légende « Deuxième tour : on suit ce que tu as reconnu ». | Le visiteur voit l'effet de son choix. |
| 5. Fiche prête | Accueil, panneau | Résumé par thème et bilan du tour ; bouton « Voir mes résultats et mon plan d'action ». | Fin claire de l'enquête. |
| 6. Résultats | `/osint` | Plus de formulaire ; page refaite. | Consultation seule. |
| 7. Effacer | Dialogue existant | Bouton en haut de `/osint` et dans le panneau de l'accueil. | Partir à tout moment. |

Stepper de l'accueil en quatre étapes : Saisie, Enquête, Est-ce toi ?,
Résultats. Sans carte, l'étape 3 passe à « terminée » (texte pour lecteur
d'écran : « rien à confirmer »).

### Confirmation des cartes

Dans le panneau droit de l'accueil : une liste qui défile, des boutons fixes
en bas.

- Trois groupes, du plus facile au plus difficile à reconnaître : « Dans
  l'annuaire » (au plus 3, « coche la tienne si elle y est »), « Pages web »
  (au plus 3), « Comptes trouvés avec ton pseudo ».
- Une ligne par carte : case, photo et nom affiché pour un compte, site en
  gros et adresse complète en petit. Les cartes ne sont pas masquées : seul le
  visiteur peut les reconnaître (T9, T13).
- Certification au-dessus des boutons : « En cochant, tu confirmes que ces
  éléments sont à toi. »
- « Continuer l'enquête (N cochés) », en `aria-disabled` à zéro avec l'aide
  « Coche au moins un élément, ou passe ». « Aucun n'est à moi » retire les
  cartes sur place, sans requête.
- Pas de « tout cocher » : il ferait confirmer des homonymes.
- Une `fieldset` par groupe ; le focus va sur le titre du panneau à chaque
  changement d'état.
- Pas de limite au nombre de tours : le visiteur s'arrête avec « Aucun n'est à
  moi ». La durée réelle est mesurée aux tests d'utilisation (#37).

## Page des résultats

### Hiérarchie

| Temps | Ce que le visiteur voit | Élément |
| --- | --- | --- |
| 5 secondes | Combien on a trouvé, le plus grave, quoi faire | Bandeau « On a trouvé 14 informations sur toi », le constat le plus grave en une phrase, les 3 premiers gestes en haut du plan |
| 30 secondes | Ce qui est public, par thème | Six cartes de thème avec mini-jauge et valeurs masquées |
| Détail | D'où ça vient, ce qui manque | « Trouvé grâce à… » sous chaque valeur, « Comment on a cherché », résultats écartés, section attaquant |

### Thèmes

Les résultats sont regroupés par thème de la fiche, plus par source. Cela
revient sur T20 (piste par source) : décision T24. L'apport de T20 reste sous
chaque valeur : « Trouvé grâce à : ton email → GitHub », tiré de
`finding.path` et `finding.sources`, identifiants masqués.

| Thème | Champs | Raison |
| --- | --- | --- |
| Où te joindre et te trouver | B1 B2 B3 C1 C2 C3 | Ce qui inquiète le plus ; actions « Important » du plan. |
| Qui tu es | A1 à A5, D1, E1 à E3 | Identité, études, travail. |
| Tes comptes en ligne | F1 F2 F3 G2 | Le plus gros volume. |
| Tes données dans des fuites | H1 H5 | Actions « Urgent » et « Important ». |
| Ce que le web dit de toi | I1 I2 I3 G1 G3 | Pages, presse, résultats sportifs. |
| Tes proches | J1 | Seulement s'il y a un constat ; des tiers, pas mis en avant. |

Les mêmes thèmes remplacent les quatre blocs de l'accueil, avec la même
fonction (corrige le constat 4). Un thème vide se réduit à une ligne « Rien de
public trouvé : Formation, Proches ».

### Jauge

Pas de pourcentage global à l'écran : le taux de `summarize` porte sur 30
champs, dont H2 à H4 écartés (T14) et plusieurs sans source ; « 17 % » se
lirait « je suis peu exposé ». Le taux reste dans `/dev` et `MESURES.md`.
Chaque thème a une mini-jauge en pastilles, une par champ cherchable du thème,
pleine si le champ a un constat.

### Niveaux de confiance

| Niveau | Affichage |
| --- | --- |
| Confirmé | Pas de badge. |
| Confirmé par une carte cochée | Badge « reconnu par toi ». |
| Probable | Badge « probable », aide « trouvé avec ton pseudo, pas certain à 100 % ». |
| À confirmer | Jamais sur `/osint` : les cartes non cochées sont retirées. |
| Possible, homonyme probable | Totaux seulement, dans « Résultats écartés », sans compter de « personnes » (au-delà de 3 dans l'annuaire, `records` vaut 1). |

### Plan d'action

- Colonne droite fixe pendant le défilement.
- Une seule liste : « Commence par » avec les 3 premières actions de
  `nowActions`, numérotées, puis les autres groupées Urgent, Important, À
  revoir (jetons `danger`, `accent`, `muted`).
- Chaque action a une ancre vers son thème et le lien vers son labo s'il
  existe dans `LABOS`.
- Les encadrés « À faire » sous chaque valeur deviennent une puce
  « Important · voir le plan ».
- « Ce qu'un attaquant ferait de plus » en bandeau pleine largeur sous la
  fiche, cinq tuiles repliables, présent même avec une fiche vide.

### Pied de page

- « Comment on a cherché », replié : services et statut (répondu,
  indisponible, pas interrogé), avec `sourcesFor` de `globe-arcs.ts`.
- Mention search.ch si la source a servi.
- « Effacer et terminer ».

### Masquage

- Un bouton œil par valeur (`MaskedValue`), libellé avec le nom du champ :
  « Montrer l'email », pas seulement « Montrer ».
- Pas de « tout montrer » : regards par-dessus l'épaule sur le stand.
- Rappel des saisies masquées en haut : « À partir de : `l•••@exemple.ch` ·
  +41 79 ••• •• 42 · L. M. », tiré du `draft` avec `maskLead`.

## Maquettes (1920 x 1080)

### Accueil, Est-ce bien toi ?

```text
+------------------------------------------------------------------------------------------------------+
| [Logo] OSINT Open Doors                                     [ OSINT | LABOS ]  CPNE · Portes ouvertes |
|                                                       +--------------------------------------------+ |
|            globe, arcs pleins (tour 1)                | (v)Saisie --(v)Enquête --(3)Est-ce toi ?--4 | |
|                                                       |--------------------------------------------| |
|                                                       | Est-ce bien toi ?                          | |
|                                                       | On a trouvé 9 éléments qui te ressemblent. | |
|                                                       | Coche ceux qui sont à toi : l'enquête      | |
|                                                       | continue avec eux.                         | |
|                                                       | Dans l'annuaire - coche la tienne          | |
|                                                       | [ ] Léa Martin   Rue des Parcs 3, Neuchâtel| |
|                                                       | Pages web                                  | |
|                                                       | [ ] "Résultats volley U18" - swissvolley.ch| |
|                                                       | Comptes trouvés avec ton pseudo (6)        | |
|                                                       | [x] [photo] Léa M.  steamcommunity.com     | |
|  Tour 1 terminé · 11 services ont répondu, 1 indisp.  | [ ] ...                     (liste défile) | |
|                                                       |--------------------------------------------| |
|                                                       | En cochant, tu confirmes qu'ils sont à toi.| |
|                                                       | [ Continuer l'enquête (1 coché) -> ]       | |
|                                                       | [ Aucun n'est à moi ]                      | |
+------------------------------------------------------------------------------------------------------+
```

### Accueil, deuxième tour et fiche prête

```text
|                                                       | (v)Saisie --(v)Enquête --(v)Est-ce toi ?--4 | |
|  globe : arcs du tour 2 seulement                     | Deuxième tour en cours...                  | |
|                                                       | Reconnu par toi : 1 compte, 1 adresse      | |
|  Deuxième tour : on suit ce que tu as reconnu         | [Où te trouver  3 +2] [Qui tu es       2 ] | |
|  o Page de profil   o Maigret   o Tavily              | [Comptes        5 +1] [Fuites          3 ] | |

|                                                       | Ta fiche est prête                         | |
|                                                       | 16 informations publiques sur toi.         | |
|                                                       | Deuxième tour : +3 informations.           | |
|                                                       | [6 tuiles de thème avec leurs compteurs]   | |
|                                                       | [ Voir mes résultats et mon plan d'action ]| |
|                                                       | [ Effacer et terminer ]                    | |
```

### /osint, premier écran

```text
+------------------------------------------------------------------------------------------------------+
| [Logo]                                                  [ OSINT | LABOS ]     [ Effacer et terminer ] |
|  Tes résultats                                                                                       |
|  On a trouvé 16 informations publiques sur toi. Ton email est dans 3 fuites.                         |
|  À partir de : l•••@gmail.com · +41 79 ••• •• 42 · L. M.        Recherche complète (2 tours)         |
|  ! 1 service n'a pas répondu : résultats partiels.                                                   |
|                                                                                                      |
|  +-- Où te joindre et te trouver -- ●●●○○○ ------+   +-- Ton plan d'action ------------------------+ |
|  | Téléphone  +41 79 ••• •• 42   [voir]          |   | Commence par                                | |
|  |   Trouvé grâce à : ton téléphone -> search.ch |   | (1) Tes données sont dans des fuites        | |
|  |   Important · voir le plan                    |   |     Essaie le labo « Mot de passe »         | |
|  | Adresse    •••          [voir] reconnu par toi|   | (2) Ton numéro de téléphone est public      | |
|  +-----------------------------------------------+   | (3) Ton adresse est publique                | |
|  +-- Tes données dans des fuites -- ●○ ----------+   |---------------------------------------------| |
|  | Canva (2019) · email, nom, mot de passe       |   | À revoir                                    | |
|  +-----------------------------------------------+   |  Des comptes sont liés à toi (5)            | |
|  +-- Tes comptes en ligne -- ●●○○ ---------------+   +---------------------------------------------+ |
|  | steamcommunity.com [voir] reconnu par toi     |                  (colonne fixe au défilement)    |
+------------------------------------------------------------------------------------------------------+
   en défilant : Qui tu es · Ce que le web dit de toi · Rien de public trouvé · Résultats écartés
   · Ce qu'un attaquant ferait de plus · Comment on a cherché · mention search.ch · Effacer
```

Largeur d'environ 1520 px, deux colonnes (fiche 900 px, plan 560 px).

### /osint sans recherche terminée

```text
|  Tes résultats                                                                                       |
|  (aucune recherche)  Aucune recherche pour l'instant.            [ Commencer sur l'accueil -> ]      |
|  (en cours)          Ton enquête est en cours sur l'accueil.     [ La suivre -> ]                    |
|  (cartes en attente) 9 éléments attendent ta réponse.            [ Les vérifier -> ]                 |
```

Dans ces trois cas, ni plan d'action ni données partielles.

## Cas limites

| Cas | Comportement |
| --- | --- |
| Aucun résultat | « On n'a rien trouvé de public avec ces sources. C'est bon signe, mais d'autres traces peuvent exister. » Les gestes généraux, la section attaquant, les thèmes vides en une ligne. |
| Service en panne ou quota | Arc rouge (existant) ; bandeau « N services n'ont pas répondu : résultats partiels » sur `/osint`. |
| Saisie refusée | Retour au formulaire, valeurs gardées, erreurs affichées. |
| Serveur muet (`failed`) | « Le serveur ne répond pas », avec « Réessayer » (même saisie) et « Effacer ». |
| Interrompu | Fiche prête avec « Recherche coupée : on montre ce qui a été trouvé ». |
| Nom courant | Un total dans « Résultats écartés », sans nom ni adresse. |
| Deuxième tour sans résultat | « Rien de plus au deuxième tour. Ce que tu as reconnu (N) compte dans ta fiche. » |
| Deuxième tour avec de nouvelles cartes | Retour à « Est-ce bien toi ? », titré « Nouveaux éléments trouvés ». |
| Retour d'un labo pendant l'enquête | L'accueil reprend l'état de la recherche (voir le risque plus bas). |
| Inactivité | Inchangé (T20). |

## Changements dans le code

Le moteur, les providers et l'API ne changent pas.

| Fichier | Changement |
| --- | --- |
| `src/app/osint/page.tsx` | Retirer `SearchForm` ; vue des résultats et « Effacer et terminer » en haut ; largeur « full » dans `PageShell` (environ 1520 px). |
| `src/app/osint/search-form.tsx` | Supprimé. `form.ts` reste pour `/dev`. |
| `src/app/osint/trail-view.tsx` | Remplacé par la vue des résultats (thèmes, plan, pied de page). |
| `src/shared/trail.ts` et son test | Supprimés : plus aucun écran ne les utilise. |
| `src/app/osint/next-steps.tsx` | Une seule liste pour « Maintenant » et le plan ; section attaquant en tuiles. |
| `src/app/osint/masked-value.tsx` | Libellé avec le nom du champ ; badge « reconnu par toi ». |
| `src/shared/` (nouvelle fonction pure) | Thèmes et leurs champs, constats confirmés et probables par thème, champs cherchables. Tests Vitest d'abord. Remplace `sheetCounts`. |
| `src/app/_search/search-provider.tsx` | Numéro du tour et indice de début du tour dans `events` ; « Aucun n'est à moi » applique `nextRound` sans appeler `run`. |
| `src/app/_search/cards-to-confirm.tsx` | Version pour le panneau de l'accueil : trois groupes, liste qui défile, boutons fixes. `/dev` garde son usage. |
| `src/components/intake/IntakeScreen.tsx` | Phases « est-ce toi » et « deuxième tour » ; arcs du tour en cours ; légende du tour ; `refused` ramène au formulaire ; phase dérivée du provider au remontage. |
| `src/components/intake/LifeSheetPanel.tsx` | Six tuiles et bilan du tour ; lien vers `/osint` seulement à « fiche prête ». |
| `src/components/intake/Stepper.tsx` | Quatre étapes. |
| `src/lib/globe-arcs.ts` | Inchangé : il reçoit les événements du tour. |
| Documentation | T24 dans `DECISIONS.md` ; `CADRAGE.md` section 8 ; guides 03 et 06 ; `ARCHITECTURE.md`. |

## Confidentialité

- Rien dans l'URL : `/osint` sans paramètre, ancres fixes (`#fuites`),
  recherche en `POST`.
- Rien de stocké : état en mémoire dans le provider, effacement par
  rechargement.
- Valeurs masquées partout, rappel des saisies compris. Seule exception : les
  cartes de l'étape « Est-ce bien toi ? » (T9, T13), retirées ensuite si elles
  ne sont pas cochées.
- Aucun détail d'homonyme ; les textes du plan ne contiennent aucune valeur
  (`summary.ts`).

## Décisions retenues

| Point | Choix |
| --- | --- |
| Présentation des résultats | Par thème avec « Trouvé grâce à » (T24) |
| Jauge | Mini-jauge par thème ; pourcentage seulement dans `/dev` |
| Lieu de la confirmation | Accueil seulement |
| Cartes d'annuaire | Cases, texte « coche la tienne » |
| Nombre de tours | Sans limite, arrêt par « Aucun n'est à moi » |
| `trail.ts` | Supprimé |
| Largeur de `/osint` | Deux colonnes, environ 1520 px |
| « Tout montrer » | Non |
| Couleur « Important » | Accent bleu ; un jeton orange éventuel passe par le sous-agent `ui-designer` |

## Risques et points à vérifier

- L'état de l'accueil (`phase`, `values`) est local au composant. Au retour
  d'un labo, l'accueil pourrait afficher un formulaire vide alors qu'une
  enquête tourne : la phase doit être dérivée du `SearchProvider`. À vérifier
  en premier.
- La source « page de profil » n'a pas de lieu dans `SERVICES` : au deuxième
  tour, elle n'a pas d'arc et apparaît seulement dans la liste sous le globe.
