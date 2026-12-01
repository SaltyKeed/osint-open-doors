# Socle du site : conception

Date : 2026-12-01. Issues liées : #30 (parcours), #31 (interface), #32
(effacement). Décision à écrire : T19 (T14 à T18 sont prises par la pull
request #95).

## Pourquoi

Les portes ouvertes forment les visiteurs à leurs données en ligne et à leurs
mots de passe. Le site regroupe deux parties : OSINT, où l'enquête remplit la
fiche du visiteur, et LABOS, des exercices courts et indépendants. Tiago
termine la fiche pendant qu'Enzo crée des labos sur ses branches. Le socle
donne à chacun un endroit où brancher son travail. Il est fusionné avant.

## Objectifs

- Une page d'accueil avec deux entrées, OSINT et LABOS.
- Une page `/osint`, vide pour l'instant, qui recevra « Ma fiche ».
- Une page `/labos`, qui affiche une carte par labo à partir d'une liste.
- Un menu commun, avec un bouton « Effacer et terminer ».
- Un guide pour créer un labo.
- Le site en français : langue, titre et description.

## Non-objectifs

- L'écran « Ma fiche » et les labos eux-mêmes.
- L'identité visuelle (#30). Le socle utilise Tailwind, sobrement ; shadcn/ui
  n'est pas installé.
- Le minuteur d'inactivité (#32), ajouté avec « Ma fiche ». Il appellera la
  même fonction d'effacement.
- Désactiver le menu pendant une recherche : la recherche n'existe pas encore
  sur `/osint`, cela fait partie de « Ma fiche ».
- Docker (#33).
- Un composant commun à tous les labos : à créer quand deux labos en ont
  besoin.

## Anti-objectifs

- Une donnée d'un visiteur visible par le suivant.
- Deux élèves bloqués par des conflits Git sur les mêmes fichiers.
- Un labo qui dépend de la fiche pour fonctionner.

## Contraintes

- Les invariants de `ARCHITECTURE.md`, section 2, valent aussi pour les labos.
- `cacheComponents` est activé : une page quittée reste cachée dans le
  navigateur avec son état (guide « Preserving UI state » de Next.js, qui
  recommande un chargement complet pour tout effacer).
- Vitest tourne dans Node, sans navigateur : la logique est testée, les écrans
  sont vérifiés à la main.

## Approches

Choix de Tiago le 2026-12-01 : la première.

| Approche | Avantages | Inconvénients |
| --- | --- | --- |
| **Un dossier par labo dans le même site (retenue)** | Pages fournies par Next.js ; style, tests et CI communs ; conflits limités à une ligne de la liste. | Une erreur de compilation d'un labo bloque le build du site ; la CI l'arrête avant la fusion. |
| Mini-sites séparés, intégrés en iframe | Un labo cassé ne gêne pas les autres. | Plusieurs builds et conteneurs, style différent, effacement plus difficile. |
| Moteur de labos, contenu en JSON | Très rapide pour des quiz. | Un exercice interactif n'entre pas dans un modèle de quiz. |

## Structure

```text
src/app/
├── layout.tsx            modifié : français, menu commun
├── page.tsx              remplacé : accueil
├── site-header.tsx       menu et bouton d'effacement
├── osint/page.tsx        titre et phrase d'attente
└── labos/
    ├── labos.ts          liste des labos
    ├── labos.test.ts
    └── page.tsx          cartes des labos
```

Les images d'exemple de Next.js dans `public/` sont supprimées. `/dev` n'est
pas modifiée ; le menu commun apparaît au-dessus.

### Menu

- Trois liens : Accueil, OSINT, LABOS (`next/link`), dans un élément `nav`.
  Le lien de la page ouverte porte `aria-current="page"`.
- Un bouton « Effacer et terminer », présent sur toutes les pages. Il demande
  une confirmation avec `window.confirm`, pour éviter une fiche perdue par
  erreur.

### Effacement

- Le bouton appelle `window.location.replace("/")` : un chargement complet,
  pas une navigation de Next.js, pour vider toute la mémoire de l'application.
- Le bouton « précédent » du navigateur peut rendre une page gardée en mémoire
  par le navigateur (bfcache). Un écouteur `pageshow`, dans le menu, recharge
  la page quand `event.persisted` est vrai.
- Les champs de saisie du site portent `autoComplete="off"`, pour que le
  navigateur ne propose pas les valeurs du visiteur précédent.

Passer d'une page à l'autre par le menu n'efface rien : le visiteur peut faire
un labo et revenir à sa fiche. Next.js garde au plus 3 pages (même guide) : la
fiche serait perdue en visitant OSINT, LABOS, un labo, puis une quatrième
page. « Ma fiche » devra donc garder son état dans la mise en page commune.

### Liste des labos

Chaque entrée de `labos.ts` a quatre champs :

| Champ | Contenu |
| --- | --- |
| `slug` | Nom du dossier et fin de l'adresse (`mot-de-passe`) |
| `title` | Titre affiché |
| `minutes` | Durée prévue, en minutes |
| `pitch` | Une phrase qui donne envie |

La liste est vide au départ ; `/labos` affiche alors « Les labos arrivent
bientôt ». Une carte affiche le titre, la durée et la phrase, et mène au labo.

Un test vérifie que les `slug` sont uniques et que chaque dossier contient un
`page.tsx`, pour qu'une carte ne mène jamais à une page absente.

## Règles d'un labo

Validées par Tiago le 2026-12-01. Elles sont écrites dans le nouveau guide
`docs/guide/07-creer-un-labo.md`.

- Autonome : il fonctionne sans la fiche et ne reçoit aucune donnée du
  visiteur. La fiche peut seulement afficher un lien vers un labo.
- Zéro stockage et aucun log.
- Jamais de vrai mot de passe : le labo le dit avant la saisie. Vers Pwned
  Passwords, seuls les 5 premiers caractères de l'empreinte SHA-1 partent.
- Entre 3 et 5 minutes, utilisable au clavier. Une seule idée à retenir,
  affichée à la fin.
- La logique (calculs, règles) est dans un fichier séparé de l'écran, avec
  ses tests.

Le guide donne aussi les étapes : créer une branche depuis `main`, créer le
dossier, ajouter la ligne à `labos.ts`, lancer les vérifications, ouvrir une
pull request.

## Documentation à mettre à jour

| Fichier | Changement |
| --- | --- |
| `docs/DECISIONS.md` | T19 : site en deux parties, labos, effacement par chargement complet |
| `docs/ARCHITECTURE.md` | Arborescence ; invariant « Effacement côté poste » |
| `docs/guide/03-application-web.md`, `04-fichiers-du-projet.md` | Nouvelles pages |
| `docs/guide/07-creer-un-labo.md` | Nouveau |
| `README.md`, `CLAUDE.md` | But du site, lien vers le guide |

Le critère de réussite et le planning de T11 changent avec la nouvelle
direction. Ils sont revus avec « Ma fiche », pas dans le socle.

## Vérification

- `npm test`, `npm run typecheck`, `npm run lint`, `npm run build` et
  markdownlint passent.
- Sur le build de production (`npm run build`, `npm start`), à la main :
  1. les trois liens du menu fonctionnent au clavier et à la souris ;
  2. un texte tapé dans un champ d'essai temporaire de `/osint` est toujours
     là après un passage par `/labos` ;
  3. après « Effacer et terminer », il a disparu, aussi avec « précédent » ;
  4. le champ d'essai est retiré avant le commit.

## Laissé à l'élève qui code

Le texte exact de l'accueil et des phrases d'attente, la mise en page Tailwind
et les noms des composants internes.
