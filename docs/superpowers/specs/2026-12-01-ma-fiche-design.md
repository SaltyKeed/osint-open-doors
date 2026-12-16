# Ma fiche : conception

Date : 2026-12-01. Issues liées : #31 (interface), #32 (effacement), #37 (tests
d'utilisation), #28 (plan d'action). Décisions de référence : T2, T4, T6, T9,
T10, T11, T12, T13, T14, T19. Décisions à écrire : T20 (écran), T15 (Maigret)
et T17 (recherche d'image), numéros réservés par T14.

## Pourquoi

Le stand forme les visiteurs à leurs données en ligne (T19). Le moteur
d'enquête fonctionne, mais aucun visiteur ne peut s'en servir : seule la
console `/dev` l'affiche. « Ma fiche » est l'écran du visiteur sur `/osint`.

Tiago, le 2026-12-01 : le visiteur doit comprendre comment on l'a trouvé et
quoi faire. Le but reste aussi de trouver le plus d'informations possible sur
lui.

## Terminé quand

Un visiteur qui ne connaît pas le projet va du consentement à l'effacement
sans aide, même si la fiche est presque vide. Un élève reste présent (T1).

Critère proposé, à valider avec cette spec : 5 testeurs terminent le parcours
sans aide (#37), et chacun sait citer une chose trouvée ou pas trouvée sur lui
et un geste à faire. Il remplace le seuil de 25 % de T11. Le taux de
remplissage reste noté dans `MESURES.md` comme indicateur.

## Objectifs

- Montrer, pour chaque information saisie, les sources interrogées, ce
  qu'elles ont trouvé, le chemin et le geste à faire.
- Faire d'une recherche sans résultat une information utile.
- Masquer les valeurs par défaut.
- Effacer tout, même sans action du visiteur.
- Trouver plus : ville choisie réutilisée, Maigret, trois sources, dorks
  élargis.

## Non-objectifs

- L'identité visuelle finale (#30), Docker pour tout le site et le mode
  kiosque (#33), le profil de démonstration.
- Un affichage par catégories. Il pourra s'ajouter avec les mêmes données.
- Les services payants et le contenu des fuites.

## Anti-objectifs

- Une donnée d'un homonyme montrée comme celle du visiteur : les règles de
  confiance ne sont pas assouplies pour trouver plus.
- Un visiteur qui conclut « je suis en sécurité » parce que la fiche est vide.
- Une donnée visible par le visiteur suivant.

## Approches

Choix de Tiago le 2026-12-01 : la piste.

| Approche | Avantages | Inconvénients |
| --- | --- | --- |
| **La piste : une branche par information saisie (retenue)** | Répond à « comment » et à « quoi faire » ; « rien trouvé » est un résultat. | Étend le flux du moteur ; branches à replier quand il y a beaucoup de résultats. |
| La fiche par catégories | Proche de la console ; montre beaucoup d'informations. | Le chemin est caché derrière un clic ; 2 champs sur 30 paraissent vides. |
| Trois étapes guidées | Simple, rapide. | Le chemin est séparé de la découverte ; chaque étape doit marcher sans données. |

## Lots

Une pull request par lot, dans cet ordre. Chaque lot a son plan.

| Lot | Contenu | Prévu pour |
| --- | --- | --- |
| 1 | Flux étendu, ville choisie réutilisée | 2026-12-03 |
| 2 | État dans la mise en page, formulaire, consentement | 2026-12-07 |
| 3 | Piste, cartes à confirmer, masquage, gestes, fiche vide, pannes | 2026-12-14 |
| 4 | Boîte de dialogue d'effacement et minuteur | 2026-12-16 |
| 5 | Maigret | 2026-12-23 |
| 6 | LeakCheck, Keybase, Chess.com, dorks élargis | 2027-01-06 |
| 7 | Liens de recherche d'image | 2027-01-06, si le temps le permet |

Les lots 1 à 4 suffisent pour que « Ma fiche » soit terminée. Les lots 5 à 7
peuvent être coupés sans toucher à l'écran.

## Lot 1 : flux étendu

### Événements

| Événement | Changement |
| --- | --- |
| `lead` | Reçoit `source` : la source qui a trouvé l'identifiant |
| `source-done` | Nouveau : `source`, `identifier` cherché, `records` (nombre de fiches reçues). Envoyé après chaque appel réussi, aussi avec 0 |
| `source-failed` | Reçoit `identifier` |

Pour l'étape des dorks, `identifier` est le nom saisi, sinon le pseudo. Les
fiches « possible » et « homonyme probable » restent comptées et jamais
envoyées. `source-done` ne contient aucun champ d'une fiche.

### Ville choisie dans l'annuaire

Au deuxième tour, le navigateur envoie `confirmedCities` : les villes (C1) des
cartes de l'annuaire que le visiteur a cochées. `follow-up.ts` les valide : 3
valeurs au plus, 100 caractères au plus, sinon `invalid_request`. Le moteur les
ajoute aux valeurs des dorks et aux indices confirmés. Le commentaire
`shortcut:` de `investigation.ts` est retiré. Les limites restent celles de
T11 : 2 recherches au deuxième tour.

## Lot 2 : état, formulaire, consentement

### État

Un composant client placé dans la mise en page commune (contexte React) garde
la saisie, les événements, les cartes cochées et la recherche en cours. Rien
n'est écrit sur le disque ni dans le navigateur. Deux conséquences :

- la fiche survit à la visite de plusieurs labos (Next.js ne garde que 3 pages) ;
- quitter `/osint` pendant la recherche ne l'arrête plus, donc le menu n'est
  pas bloqué.

La logique des deux tours (`cards.ts`, `ndjson.ts`, envoi, reprise) quitte
`src/app/dev/` pour être partagée avec `/osint`. La console `/dev` l'utilise
aussi.

### Formulaire

Champs : email, téléphone, pseudo, prénom, nom. Au moins un est rempli ; prénom
et nom vont ensemble. La vérification du navigateur aide à la saisie, le
serveur reste le seul juge (T8). Un refus du serveur affiche : « Une
information n'est pas valide. Vérifie l'email, le téléphone suisse et le
pseudo. » Les champs portent `autoComplete="off"`.

### Consentement

La case est vide au départ ; sans elle, le bouton reste inactif. Elle
certifie que les données sont celles du visiteur. Avant elle, la liste des
services qui reçoivent chaque information, dans `src/shared/services.ts` : un
nom affiché et les informations reçues, pour chaque identifiant de source. Un
test échoue si une source du registre n'y est pas. La liste montre aussi les
services sans clé active : elle annonce plus que ce qui part, jamais moins.

Le texte dit que les photos des comptes se chargent depuis leurs sites.

## Lot 3 : la piste

### Étapes de la page

Formulaire, recherche en direct, cartes à confirmer s'il y en a, résultat. Les
branches se remplissent dès la recherche. `aria-live="polite"` annonce un
résumé, pas chaque événement.

```text
TON EMAIL  l•••@exemple.ch
 ├─ XposedOrNot   2 fuites          [voir]   → À faire : change ces mots de passe
 └─ Hudson Rock   rien trouvé
TON PSEUDO  l•••
 └─ WhatsMyName   3 comptes         [voir]   → À faire : supprime ceux que tu n'utilises plus
      └─ Page de profil   un lien   [voir]
MAINTENANT : tes 3 gestes les plus urgents
[Ce qu'un attaquant ferait de plus]   [Labo mot de passe]
```

### Construction

`src/shared/trail.ts` contient une fonction pure `buildTrail(events)`, testée.
Elle regroupe par premier identifiant du chemin, puis par identifiant cherché,
puis par source.

| Cas | Affichage |
| --- | --- |
| Constats d'une source | Nombre et champs, valeurs masquées |
| `records` à 0 | « Rien trouvé » |
| `records` au-dessus de 0, aucun constat affiché | « Des résultats incertains, pas montrés » |
| `source-failed` erreur ou quota | « Indisponible » ou « Limite atteinte » |
| Constat trouvé par plusieurs sources | Une ligne, avec toutes ses sources, sous le chemin le plus court |
| Racine de type `PROFIL` (deuxième tour) | Branche « Comptes que tu as confirmés » |

Une branche de plus de 5 constats est repliée, avec le total visible.

### Masquage

`masking.ts` va dans `src/shared/`, car le masquage se fait dans le navigateur.
Une fonction `maskValue(field, value)` choisit le masque :

| Champ | Masque |
| --- | --- |
| B1, B2 | `maskEmail`, `maskPhone` (existants) |
| A1, J1 | Initiales |
| F2, F3, I1, I2, I3, G3 et toute adresse web | Nom du site seulement |
| A5 | Photo cachée |
| H1, H5 | Pas de masque : nom et année de la fuite, ou date de l'infection |
| Autres | `•••` |

Chaque valeur a son bouton « œil » (`aria-pressed`). Les cartes à confirmer ne
sont pas masquées : le visiteur doit reconnaître la sienne (T9, T13).

### Gestes

`Action` reçoit `field` et, si un labo correspond, `lab` (son `slug`). Chaque
geste s'affiche à côté des constats de son champ. « Maintenant » montre les 3
premiers gestes de `summarize`. Le lien vers un labo s'affiche seulement si ce
labo est dans `LABOS` ; la règle des fuites avec mot de passe vise
`mot-de-passe`. Aucune donnée n'est passée au labo.

### Fiche presque vide

Sous 3 gestes, la page complète avec des gestes généraux, dans cet ordre :
double authentification, gestionnaire de mots de passe, comptes en privé. Elle
dit : « On a trouvé peu de choses avec ces sources. C'est bon signe, mais
d'autres traces peuvent exister. » La section « Ce qu'un attaquant ferait de
plus » est toujours là.

### Pannes

Si le flux s'arrête sans `done`, la page garde ce qui est trouvé, dit que la
recherche a été interrompue et propose de recommencer. Une erreur du serveur
propose de recommencer sans effacer la saisie. La mention de search.ch reste
affichée quand une donnée en vient.

## Lot 4 : effacement

- `window.confirm` est remplacé par un élément `dialog` : un navigateur peut
  bloquer les confirmations, et le bouton n'effacerait plus rien.
- Minuteur sur tout le site, labos compris : après 3 minutes sans clic, touche
  ni mouvement, un avertissement de 30 secondes propose « Je suis encore là ».
  Sans réponse, `eraseAll()`. Le calcul compare des heures, pour rester juste
  après une mise en veille.
- Sur l'accueil, sans saisie ni fiche, le minuteur ne fait rien.

## Lot 5 : Maigret

Conteneur Python séparé, qui utilise la bibliothèque Maigret. Son interface
web n'est pas utilisée : elle écrit des rapports sur le disque.

- Une seule route, `POST /search` avec le pseudo dans le corps. Réponse : pour
  chaque compte, son adresse, et s'ils existent nom, photo, lieu, bio.
- Réseau interne au compose, `read_only`, `tmpfs`, utilisateur non-root, aucun
  log, aucun volume. Version de Maigret figée, sans mise à jour automatique.
- Liste de sites figée, versionnée dans le dépôt, lue par le conteneur et par
  Node. Elle exclut : sites pour adultes, de rencontre et de jeux d'argent ;
  `protection`, `activation`, sites désactivés ; Discord, Instagram, Facebook,
  TikTok, LinkedIn ; tout site trouvé pour un pseudo inventé.
- `profile-page` accepte aussi les domaines de cette liste (SSRF, T10).
- Adresse du service dans `MAIGRET_URL`. Sans elle, la source est sautée (T3).
- Le lieu remplit C1. La bio passe par les règles de T10 (`mentioned`).
- WhatsMyName reste jusqu'à la mesure du panel, puis l'un des deux est retiré.

## Lot 6 : sources et dorks

Chaque source a sa ligne dans `SOURCES.md` et dans `services.ts` avant le code.
Les noms et adresses des appels sont dans les adaptateurs, réponses vérifiées
par zod, fixtures inventées.

| Source | Entrée | Remplit | Règles |
| --- | --- | --- | --- |
| LeakCheck (API publique) | `EMAIL`, `PSEUDO` | H1 : nom et date | 1 requête par seconde ; mention « Powered by LeakCheck » affichée. À confirmer par l'enseignant ; se retire en une ligne du registre |
| Keybase | `PSEUDO` | A1 A5 C1 F2, rebonds `PROFIL` et `PSEUDO` | Écarté (T26) |
| Chess.com | `PSEUDO` | A1 A5 C1 F2 | Pas de source dédiée : nom et ville lus dans la réponse de WhatsMyName (T26) |

Trois contraintes du moteur :

- **Types de données de LeakCheck :** l'API les donne pour l'ensemble des
  fuites, pas fuite par fuite. `dataTypes` reste vide, pour ne jamais dire à
  tort qu'un mot de passe a fuité sur un site.
- **Fuites par pseudo :** un pseudo rare sans indice donne « possible », donc
  rien ne s'affiche (T9). `Source` reçoit `existenceOnly`, vrai pour une
  source qui ne dit que l'existence. Une fuite trouvée par pseudo devient une
  carte « à confirmer » : « As-tu eu un compte sur ce site ? » Les fiches
  complètes (Keybase, Chess.com) gardent la règle actuelle et ne s'affichent
  qu'avec un indice, comme le même nom.
- **Doublons :** XposedOrNot et LeakCheck peuvent nommer la même fuite
  autrement (`Adobe`, `adobe.com`). Deux H1 sont les mêmes si leurs noms sont
  égaux sans majuscules ni extension de domaine finale.

| Dork | Changement |
| --- | --- |
| Sport (G1) | `"{nom}"` limité par `include_domains` à des sites de résultats, au lieu de `club OR résultats OR classement`. Candidats : `datasport.com`, `football.ch`, `swiss-athletics.ch`, `swiss-ski.ch`, `swimrankings.net`. Gardé seulement si un essai réel donne des pages, sinon l'ancien dork reste |
| Pseudo (F2) | Ajout de `strava.com`, `twitch.tv`, `youtube.com` et `reddit.com` ; le filtre d'adresse suit la même liste |

Les plafonds de Tavily ne changent pas.

## Lot 7 : recherche d'image

Sur une photo « confirmée » ou « probable » (A5) : liens Google Lens et Yandex
Images, ouverts par le visiteur. Avant le lien, la page dit que l'adresse de la
photo part chez ce service. C'est une exception à « données personnelles jamais
dans l'URL », à noter dans T17. Aucune requête n'est envoyée par le serveur.

## Point ouvert

Un lien ouvert dans un nouvel onglet (compte, page, photo) n'est pas fermé par
`eraseAll()` : le suivant pourrait le voir. Jusqu'au kiosque (#33), l'élève
présent ferme les onglets entre deux visiteurs. Le lot 7 attend cette décision.

## Contraintes

- Invariants de `ARCHITECTURE.md`, section 2. Aucun log avec une saisie.
- Aucune nouvelle dépendance npm. Vitest sans navigateur : la logique est dans
  des fonctions pures testées, les écrans sont essayés dans Chrome.
- Utilisable au clavier, texte agrandi à 200 %, largeur de 375 px.
- Consentement des mineurs : à confirmer (#62) avant l'ouverture au public.

## Vérification

- À chaque lot : `npm test`, `npm run typecheck`, `npm run lint`,
  `npm run build`, markdownlint.
- Lots 2 à 4, dans Chrome sur le build de production : parcours complet,
  recherche poursuivie pendant un labo, fiche vide, panne simulée, effacement
  par bouton, par minuteur et retour par « précédent ».
- Lots 1, 5 et 6 : mesure du panel avant et après, en nombres seulement.

## Documentation

`DECISIONS.md` (T20, critère et planning de T11 revus), `ARCHITECTURE.md`,
`CADRAGE.md`, `SOURCES.md`, `MESURES.md`, guides 03 à 06, `.env.example`
(`MAIGRET_URL`), selon le lot.

## Laissé à l'élève qui code

Les textes non cités, la mise en page Tailwind, le découpage en composants et
les noms internes.
