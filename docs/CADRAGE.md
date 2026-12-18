# Cadrage de l'outil d'enquête

Date : 2026-11-16, adapté le 2026-11-17

Proposé par Enzo sur la branche `sandbox` (décisions D19 à D25 de cette
branche), repris avec des modifications en T1 (`DECISIONS.md`). Validation de
l'enseignant orale, à confirmer par écrit.

## 1. Pourquoi ce document

Le premier prototype (archivé dans la branche `sandbox-v1`) a été construit
source par source (32 décisions). Il n'a jamais défini ce que l'outil doit
trouver, ni comment il doit le chercher. Résultat constaté le 2026-11-16 : il
trouve trop peu, il n'a pas de démarche d'enquête et ses résultats sont peu
fiables (homonymes, faux positifs).

Ce document fixe trois choses précises :

- la cible : une fiche de vie, liste finie de champs à remplir (section 5) ;
- le plan : une matrice qui dit, pour chaque type d'identifiant, quelle source
  interroger, quels champs elle remplit et vers quoi elle rebondit (section 6) ;
- la méthode : comment rattacher une information à la personne et quand
  rebondir (section 7).

Le périmètre n'a pas de limite : l'outil cherche à remplir toute la fiche. Ce
qui empêche de partir dans tous les sens, c'est la règle de la section 6.3 :
une source n'est ajoutée que si elle remplit un champ de la fiche ou ouvre un
rebond de la matrice.

## 2. But

OSINT Open Doors est un outil d'enquête OSINT automatique. À partir de ce
qu'une personne donne sur elle, il reconstitue sa vie complète à partir de tout
ce qui est public et légal, et la présente sous forme de fiche.

| Question | Réponse |
| --- | --- |
| Qui est enquêté ? | Un volontaire consentant, qui saisit lui-même ses informations. |
| Qui voit l'écran ? | Le volontaire et l'élève présent au stand, dans un coin privé. Pas de projection. |
| Où ? | Aux portes ouvertes du CPNE, sur un PC de l'école. |
| Jusqu'où ? | Toute la fiche de la section 5. Pas de priorité entre les champs. |
| Comment avance l'enquête ? | Automatiquement, de rebond en rebond, jusqu'à ce qu'aucun nouvel identifiant fiable n'apparaisse. |
| Quel résultat ? | La fiche de vie remplie, chaque valeur avec sa source, son niveau de confiance et son chemin. |
| Quand est-ce réussi ? | Quand le volontaire juge sa fiche juste et complète (section 11). |

Ce but remplace celui du départ (un visiteur qui voit les métadonnées des
fuites où il apparaît). Le changement est décidé en T1 ; l'enseignant l'a
validé oralement.

## 3. Scénario

```text
1. Le volontaire s'installe. Un élève explique le principe et reste présent
   pendant toute la recherche.
2. Il saisit ce qu'il veut donner sur lui : email, téléphone, nom et prénom,
   pseudo, localité, date de naissance. Tout est facultatif, au moins un champ
   est requis.
3. Il coche une case qui certifie que les données sont à lui et donne son
   accord (section 10).
4. L'enquête démarre. L'écran montre en direct la fiche qui se remplit, les
   sources interrogées et les rebonds.
5. À la fin, il voit sa fiche de vie complète. Les valeurs sont masquées ; un
   bouton « œil » à côté de chaque champ affiche la valeur.
6. Il reçoit un plan d'action (quoi supprimer, quoi changer, quels réglages).
7. Il clique sur « Effacer et terminer ». Tout est effacé.
```

## 4. Points de départ

L'outil part de ce que la personne saisit, quelle que soit la combinaison.
Chaque saisie devient un identifiant de niveau 0, de confiance « confirmé ».

| Saisie | Type d'identifiant (section 6) |
| --- | --- |
| Email | `EMAIL` |
| Téléphone | `TEL` |
| Pseudo | `PSEUDO` |
| Nom et prénom | `NOM` |
| Localité, date de naissance | Contexte : aident à départager les homonymes, ne sont pas interrogés seuls |

## 5. La fiche de vie

C'est la cible de l'enquête. Chaque champ a un code, utilisé dans la matrice
(section 6), dans le code et dans les tests. Un champ peut avoir plusieurs
valeurs (plusieurs emails, plusieurs employeurs) ; chaque valeur garde sa
source et sa confiance.

### A. Identité

| Code | Champ |
| --- | --- |
| A1 | Nom et prénom, variantes et noms d'usage |
| A2 | Date de naissance ou âge |
| A3 | Sexe (tel qu'indiqué dans une source) |
| A4 | Langues, nationalité (telles qu'indiquées dans une source) |
| A5 | Photos de profil |

### B. Coordonnées

| Code | Champ |
| --- | --- |
| B1 | Adresses email |
| B2 | Numéros de téléphone |
| B3 | Adresses postales, actuelle et anciennes |

### C. Lieux

| Code | Champ |
| --- | --- |
| C1 | Ville de résidence |
| C2 | Lieux de vie passés |
| C3 | Lieux fréquentés cités publiquement (club, école, salle de sport) |

### D. Formation

| Code | Champ |
| --- | --- |
| D1 | Écoles et formations, avec les années |

### E. Vie professionnelle

| Code | Champ |
| --- | --- |
| E1 | Employeurs et postes, actuels et passés |
| E2 | Fonctions au registre du commerce |
| E3 | Projets et publications (code, articles, travaux) |

### F. Présence en ligne

| Code | Champ |
| --- | --- |
| F1 | Pseudos |
| F2 | Comptes : site, adresse du profil, date de création, bio, ville et liens déclarés |
| F3 | Sites personnels et noms de domaine |

### G. Activités et centres d'intérêt

| Code | Champ |
| --- | --- |
| G1 | Sports, clubs, associations, résultats |
| G2 | Loisirs visibles sur les comptes (jeux, musique, vidéo) |
| G3 | Mentions dans la presse |

### H. Exposition et sécurité

| Code | Champ |
| --- | --- |
| H1 | Fuites : nom, date, types de données exposées |
| H2 | Contenu de la fiche de la personne dans chaque fuite (écarté, T14) |
| H3 | Mots de passe exposés (écarté, T14) |
| H4 | Adresses IP connues et localisation approximative (écarté, T14) |
| H5 | Ordinateurs infectés par un logiciel espion |

Les champs H2 et H3 viennent du contenu des fuites, que seuls des services
payants donnent. H4 vient des adresses IP trouvées dans ces fiches. Depuis T14,
l'outil utilise seulement des sources ouvertes et gratuites : ces trois champs
ne sont plus cherchés.

### I. Traces sur le web

| Code | Champ |
| --- | --- |
| I1 | Pages qui citent un identifiant, avec l'extrait |
| I2 | Pages supprimées retrouvées dans les archives |
| I3 | Documents (PDF) qui citent un identifiant |

### J. Entourage

| Code | Champ |
| --- | --- |
| J1 | Proches identifiables (famille, amis, collègues) : nom, prénom, âge et adresse si trouvés |

L'entourage est limité à ces informations de surface (T1). Ce sont des tiers
qui n'ont pas donné leur accord : le risque est accepté en T1. Les
identifiants des proches ne sont jamais renvoyés dans la boucle d'enquête :
l'outil n'enquête pas sur eux.

## 6. Matrice de rebond

### 6.1 Types d'identifiants

Un identifiant est une valeur qu'on peut donner à une source.

| Type | Exemple | Unique ? |
| --- | --- | --- |
| `EMAIL` | `lea.martin@example.ch` | Oui |
| `TEL` | `+41 79 123 45 67` | Oui |
| `PSEUDO` | `lmartin_06` | Seulement s'il est rare |
| `NOM` | Léa Martin (+ localité, année) | Non |
| `PROFIL` | `https://github.com/lmartin06` | Oui |
| `DOMAINE` | `leamartin.ch` | Oui |
| `IP` | `85.1.2.3` | Non (partagée, change) |
| `ORGA` | CPNE, Club de volley de Neuchâtel | Non |

### 6.2 Matrice

Pour chaque type d'identifiant : les sources à interroger, les champs qu'elles
remplissent et les nouveaux identifiants qu'elles produisent (rebonds). Le détail
de chaque source (adresse appelée, champs renvoyés, prix, statut) est dans
`SOURCES.md`. Le
statut « à tester » veut dire que la source n'a pas encore été vérifiée à la
main sur nos propres données.

Statuts :

- En place : un adaptateur existe dans `main`.
- Prototype : un adaptateur existe dans `sandbox-v1`, à reprendre et tester.
- Partiel : l'adaptateur de `sandbox-v1` couvre une partie de la ligne.
- À refaire : l'adaptateur de `sandbox-v1` est à réécrire.
- Nouveau : jamais codé ; l'adresse vient de la documentation officielle
  (`SOURCES.md`).
- Retenu : source choisie par Enzo (`SOURCES.md`, section 10), pas encore
  codée.
- Écarté (T14) : source payante, plus prévue. L'outil repose seulement sur
  des sources ouvertes et gratuites.

| Entrée | Source | Remplit | Nouveaux identifiants | Accès | Statut |
| --- | --- | --- | --- | --- | --- |
| `EMAIL` | Fiches de fuites (`SOURCES.md`, section 1.1) | A1 A2 A3 B2 B3 H1 H2 H3 H4 | `TEL` `PSEUDO` `NOM` `IP` `EMAIL` | Payant | Écarté (T14) |
| `EMAIL` | XposedOrNot | H1 | aucun | Gratuit, quota | En place |
| `EMAIL` | LeakCheck public (empreinte de l'email) | H1 | aucun | Gratuit, 1 requête par seconde | En place (T29) |
| `PSEUDO` | LeakCheck public | H1, en carte « à confirmer » si le pseudo est rare | aucun | Gratuit, 1 requête par seconde | En place (T29) |
| `EMAIL` | Have I Been Pwned Core 1, catalogue HIBP | H1 | aucun | Abonnement et gratuit | Core 1 écarté (T14) ; catalogue retenu |
| `EMAIL` | Infostealers et combolists : Hudson Rock (en place, H5 seulement), LeakRadar Enterprise | H3 H5 | `DOMAINE` `PROFIL` | Gratuit et payant | En place (Hudson Rock) ; LeakRadar écarté (T14) |
| `EMAIL` | Gravatar (en place), Libravatar | A1 A5 C1 E1 F1 F2 | `PSEUDO` `PROFIL` | Gratuit | En place (Gravatar) |
| `EMAIL` | GitHub (commits, puis comptes) | A1 A5 B1 C1 E1 E3 F1 F2 F3 | `PSEUDO` `EMAIL` `DOMAINE` | Gratuit | En place |
| `EMAIL` | Serveurs de clés PGP | A1 B1 | `EMAIL` | Gratuit | Prototype |
| `EMAIL` | Moteur de recherche (valeur exacte) : Tavily | I1 | aucun | Clé gratuite | En place (T5) |
| `EMAIL` | Domaine de l'email (hors webmail) | E1 | `ORGA` `DOMAINE` | Gratuit | Nouveau |
| `TEL` | Fiches de fuites : LeakCheck Pro, Leak-Lookup, HackCheck | A1 A2 B1 B3 C1 E1 H1 H2 H3 | `EMAIL` `NOM` `PSEUDO` | Payant | Écarté (T14) |
| `TEL` | Annuaire search.ch | A1 B3 C1 (J1 si le titulaire n'est pas le visiteur) | aucun | Clé gratuite, quota | En place (T13) |
| `TEL` | Analyse locale du numéro | pays, type de ligne, opérateur d'origine | aucun | Local | Prototype |
| `TEL` | Moteur de recherche (plusieurs formats) : Tavily | I1 | aucun | Clé gratuite | En place (T5) |
| `PSEUDO` | Base de sites (WhatsMyName figé dans le dépôt, 569 sites ; Maigret dans son conteneur, 1876 sites) | A1 A5 C1 F2 | aucun | Gratuit | En place (WhatsMyName T7, T9, T10 ; Maigret T15) |
| `PSEUDO` | Fiches de fuites (`SOURCES.md`, section 1.1) | A1 B1 B2 B3 H1 H2 H3 | `EMAIL` `TEL` | Payant | Écarté (T14) |
| `NOM` | Fiches de fuites : Leak-Lookup, Snusbase, HackCheck | A2 B1 B2 B3 H1 H2 | `EMAIL` `TEL` (seulement si la fiche est « confirmé ») | Payant | Écarté (T14) |
| `IP` | Fiches de fuites : Leak-Lookup, Snusbase, HackCheck | H2 | `EMAIL` | Payant | Écarté (T14) |
| `PSEUDO` | Moteur de recherche | I1 | `PROFIL` | Clé gratuite | Pas pour l'instant : aucun champ à comparer (T5) |
| `PSEUDO` | Infostealers : Hudson Rock | H5 | aucun | Gratuit | En place |
| `PSEUDO` | GitHub (compte du même nom) | A1 A5 B1 C1 E1 F1 F2 F3 | `PSEUDO` `EMAIL` `DOMAINE` | Gratuit | En place |
| `PROFIL` | Page de profil d'un compte confirmé (balises `og:`, domaines de WhatsMyName et de Maigret ; Maigret `/profile` pour la ville) | A1 A5 C1 | `PROFIL` `EMAIL` (de la bio, « probable » au plus) | Gratuit | En place (T10) |
| `PROFIL` | API publique du site (GitHub, GitLab, Mastodon, YouTube, Twitch, Steam, Chess.com...) | A1 A5 C1 E1 F2 G2 | `PSEUDO` `PROFIL` `DOMAINE` | Gratuit | Partiel |
| `PROFIL` | Listes publiques d'abonnés, d'amis et mentions | J1 | aucun (identifiants de tiers, jamais relancés) | Gratuit | Nouveau |
| `PROFIL` | Wayback Machine | I2 | `PROFIL` | Gratuit | Prototype |
| `NOM` | Moteur de recherche ciblé, nom et valeur confirmée (C1, E1, D1) | I1 E1 D1 | aucun | Clé gratuite | En place (T6, T11) : « probable » |
| `NOM` | Moteur de recherche ciblé : fichiers PDF, nom dans l'ordre nom puis prénom, LinkedIn, résultats sportifs, presse, réseaux sociaux (T34) | F2 G1 G3 I1 I3 | aucun | Clé gratuite | En place (T11) : au plus 5 cartes « à confirmer » (T34) |
| `PSEUDO` | Moteur de recherche ciblé : Instagram, TikTok, Facebook, Strava, Twitch, YouTube, Reddit (T27) | F2 | aucun | Clé gratuite | En place (T11) : « probable » si le pseudo est rare, sinon « à confirmer » |
| `PSEUDO` | Moteur de recherche, pseudo rare seul, tous les sites (T34) | I1 | aucun | Clé gratuite | En place : « probable » |
| `NOM` | Zefix, FOSC | E2 | `ORGA` | Gratuit | Nouveau |
| `NOM` | ORCID, OpenAlex | E3 | `ORGA` | Gratuit | Partiel |
| `NOM` | Annuaire search.ch | A1 B3 C1 | aucun | Clé gratuite, quota | En place (T13) : au plus 3 cartes « à confirmer », sinon le nombre |
| `DOMAINE` | RDAP, crt.sh, Wayback Machine | F3 I2 | `EMAIL` `NOM` | Gratuit | Partiel |
| `IP` | ip-api.com | H4 C1 (approximatif) | aucun | Gratuit | Écarté (T14) : les adresses IP venaient des fiches de fuites |
| `ORGA` | Moteur de recherche « nom + organisation » | D1 | aucun | Clé gratuite | En place (T6) : une `ORGA` confirmée sert au dork 3 |

Lecture d'un exemple, écrit avant T14 (les fiches de fuites sont depuis
écartées) : un email saisi est donné au service de fiches de fuites.
La fiche Pandabuy contient un téléphone et un pseudo. Le téléphone est un
nouvel identifiant `TEL` confirmé (même fiche que l'email) : il repart dans la
matrice (annuaire, autres fuites). Le pseudo repart dans la base de sites, qui
trouve un profil Steam, dont la page publique donne une ville.

### 6.3 Règle d'ajout d'une source

Une source entre dans la matrice seulement si :

1. elle remplit au moins un champ de la fiche, ou produit un nouvel identifiant ;
2. elle est légale à interroger automatiquement (section 6.4) ;
3. elle est décrite dans `SOURCES.md` : adresse appelée, entrées, champs
   renvoyés, accès et prix, d'après sa documentation officielle.

Une idée de source qui ne passe pas ces trois points va dans `IDEES.md`, pas
dans le code.

### 6.4 Ce qui ne sera pas fait

| Technique | Raison |
| --- | --- |
| Tester les formulaires d'inscription ou de mot de passe oublié (holehe) | Contraire aux conditions des sites ; agit chez des tiers |
| Se connecter avec un compte pour lire des profils (GHunt, Instaloader) | Session authentifiée ; contraire aux conditions des sites |
| Lire les publications et les amis sur Instagram, TikTok, LinkedIn, Facebook | Plus d'API publique ; scraping interdit. Ces profils sont trouvés par moteur de recherche (titre et extrait). Maigret lit seulement ce qu'une page de profil montre sans connexion (nom, photo, lieu, bio), sur les réseaux qui ont passé l'essai de T15 ; Instagram et LinkedIn n'en font pas partie. |
| Reconnaissance faciale | Données biométriques sensibles (nLPD) |
| Contourner Cloudflare ou un CAPTCHA | Contournement d'une protection |

Ces techniques sont expliquées au visiteur dans le plan d'action, sans être
exécutées.

## 7. Méthode d'enquête

### Vocabulaire

| Terme | Sens |
| --- | --- |
| Identifiant | Une valeur d'un type de la section 6.1, donnée à une source. |
| Constat | Une valeur d'un champ de la fiche, avec les sources qui l'ont renvoyée, son niveau de confiance et son chemin. Deux écritures de la même valeur (`079 123 45 67` et `+41791234567`) forment un seul constat (T2). |
| Rebond | Un nouvel identifiant trouvé, renvoyé dans la matrice. |
| Chemin | La suite de rebonds qui a mené à un constat (email, puis fuite Pandabuy, puis pseudo, puis profil Steam). |

### Boucle

```mermaid
flowchart TD
    A["Identifiants saisis, niveau « confirmé »"] --> B["File des identifiants"]
    B --> C{"File vide ?"}
    C -- oui --> Z["Fin de l'enquête"]
    C -- non --> D["Prendre un identifiant"]
    D --> E{"Déjà cherché ?"}
    E -- oui --> B
    E -- non --> F["Interroger les sources qui acceptent son type"]
    F --> G["Fiches renvoyées par les sources"]
    G --> H["Niveau de confiance de chaque fiche"]
    H --> I["Constats regroupés et envoyés à l'écran"]
    H --> J{"Nouvel identifiant qui doit relancer ?"}
    J -- oui --> B
    J -- non --> I
```

Un identifiant déjà cherché est reconnu par sa clé `TYPE:valeur`, après
normalisation (section 6.1). Les constats arrivent à l'écran au fur et à
mesure (T4).

Il n'y a pas de limite de profondeur ni de durée totale (décision du
2026-11-16). Chaque appel à une source a 8 secondes. L'enquête s'arrête
d'elle-même quand les rebonds ne donnent plus rien de nouveau, ou quand le
visiteur efface ses données, recharge ou ferme le site, ou lance une autre
recherche (T20). Une source dont le quota est atteint (HTTP 429) est
sautée jusqu'à la fin de l'enquête et l'écran l'indique ; une source en
panne ne saute que l'appel en cours.

### Rattachement et niveaux de confiance

| Niveau | Condition | Affiché | Sert au rebond |
| --- | --- | --- | --- |
| Confirmé | La fiche contient aussi un `EMAIL`, un `TEL` ou un `PROFIL` déjà confirmé, ou elle a été trouvée par un identifiant unique confirmé (`EMAIL`, `TEL`, `PROFIL`, `DOMAINE`) | Oui | Oui |
| Probable | `PSEUDO` rare et au moins un indice cohérent : même nom (A1), même date de naissance (A2) ou même ville (C1) qu'un constat confirmé | Oui, marqué « probable » | Oui, sauf si l'identifiant qui l'a trouvé était lui-même « probable » |
| À confirmer | `PSEUDO` rare et pas courant, sans indice cohérent, compte trouvé par une source à liste de sites (son adresse, avec nom affiché et photo comme détails) | À la fin, pour confirmation par le visiteur | Non (oui une fois confirmé, T9) |
| À confirmer | `NOM` dans une source d'annuaire qui connaît au plus 3 personnes de ce nom, sans tenir compte des indices (T13) : le nom, l'adresse et la ville de chacune | À la fin, une carte par personne | Non |
| Possible | `PSEUDO` court ou courant, `IP`, `ORGA`, ou `NOM` avec un indice | Total seulement | Non |
| Homonyme probable | `NOM` seul, ou avec plus de 3 personnes de ce nom dans la source | Total seulement (le nombre de personnes) | Non |

Le niveau est choisi par `assessConfidence` (`src/server/domain/confidence.ts`) :

```mermaid
flowchart TD
    A["Fiche renvoyée par une source"] --> B{"Contient un EMAIL, TEL ou PROFIL déjà confirmé ?"}
    B -- oui --> C["Confirmé"]
    B -- non --> D{"Type de l'identifiant cherché ?"}
    D -- "EMAIL, TEL, PROFIL, DOMAINE" --> E["Niveau de l'identifiant cherché"]
    D -- PSEUDO --> F{"Pseudo rare et pas courant ?"}
    F -- non --> H["Possible"]
    F -- oui --> L{"Au moins un indice ?"}
    L -- oui --> G["Probable"]
    L -- non --> N{"Source à liste de sites ?"}
    N -- oui --> M["À confirmer"]
    N -- non --> H
    D -- NOM --> I{"Au moins un indice ?"}
    I -- oui --> H
    I -- non --> P{"Au plus 3 personnes de ce nom ?"}
    P -- oui --> M
    P -- non --> J["Homonyme probable"]
    D -- "IP, ORGA" --> H
    E --> K["Jamais plus sûr que l'identifiant cherché"]
    G --> K
    M --> K
    H --> K
    J --> K
```

Règles :

- Sauf dans le cas « confirmé », un résultat n'est jamais plus sûr que
  l'identifiant qui l'a trouvé.
- Ce qu'un identifiant « probable » trouve relance une recherche seulement
  s'il est « confirmé ». Sans cette règle, l'enquête pourrait passer d'un
  homonyme à l'autre (T2).
- Un identifiant trouvé chez un proche ne relance jamais de recherche (T1).
- Un `NOM` seul ne sert jamais de rebond. C'est la principale source de faux
  résultats du prototype.
- Exception décidée, pas encore codée (T6, #80) : une page trouvée par une
  recherche web « nom et valeur confirmée » (ville, école, employeur) est
  « probable » si elle contient le nom et cette valeur. Elle ne relance pas
  de recherche.
- Un indice cohérent est une valeur de A1, A2 ou C1 identique à celle d'un
  constat confirmé ; le nom saisi par le visiteur compte comme A1 confirmé.
  Pour le nom (A1), « identique » veut dire : chaque mot du nom confirmé
  (prénom et nom) est un mot entier du nom affiché, sans tenir compte des
  majuscules ni des accents. « Léa Martin (@lmartin_06) • Instagram »
  correspond à « Lea Martin », « Léa Martinez » non (T10).
  La photo (A5) sera ajoutée avec une source qui donne une empreinte
  comparable (T4).
- Une fiche est rattachée au visiteur si ses identifiants contiennent un
  `EMAIL`, un `TEL` ou un `PROFIL` déjà confirmé. Les mappers mettent donc tout
  email, téléphone ou profil d'une fiche dans ses identifiants (T4).
- Un pseudo est rare s'il a au moins 6 caractères dont une lettre, et s'il
  n'existe pas sur un nombre anormal de sites. Le premier critère est vérifié
  dans le domaine ; le second par le moteur : une source de pseudos déclare
  le nombre de sites qu'elle teste, et au-delà de 10 % de sites où le pseudo
  existe, il est courant (valeur de départ, T4). Pas de
  liste de prénoms ou de mots courants : elle sera ajoutée seulement si les
  essais sur volontaires montrent des homonymes (T2).
- Un compte trouvé par une liste de sites (WhatsMyName) a son adresse, et le
  nom affiché et la photo de sa page quand elle les publie (T10). Si le nom
  affiché correspond au nom confirmé, c'est un indice cohérent. Sans indice,
  il est « à confirmer » si le pseudo cherché est rare et pas courant : le
  visiteur dit à la fin s'il est à lui (T9, qui remplace l'exception de T7).
  Une fiche « à confirmer » n'envoie que son adresse (F2), avec le nom et la
  photo comme détails de cette adresse, jamais comme constats séparés. Il ne
  relance pas de recherche tant qu'il n'est pas confirmé. Un profil complet trouvé par pseudo sur une autre source
  (GitHub, Hudson Rock) reste « possible » sans indice : les données d'un
  inconnu ne sont jamais affichées.
- Une source de noms (l'annuaire search.ch) donne le nombre total de personnes
  de ce nom. Jusqu'à 3, chacune est une carte « à confirmer » avec son nom,
  son adresse (B3) et sa ville (C1) : les constats d'une carte partagent une
  clé de carte, et le visiteur les confirme ensemble. Au-delà de 3, aucune
  adresse n'est envoyée, seul le nombre est compté dans les « homonymes
  probables ».
- Une fiche d'annuaire trouvée par le nom ne tient pas compte des indices :
  si son adresse (B3) est déjà confirmée (trouvée par le téléphone), c'est la
  fiche du visiteur, « confirmée » et sans carte ; sinon elle est « à
  confirmer » (au plus 3 personnes) ou comptée comme homonyme. Seule une carte
  d'annuaire envoie tous ses champs : tout autre constat « à confirmer »
  n'envoie que l'adresse d'un compte (F2), et rien sans F2 (T10, T13).
- Un annuaire par téléphone donne le nom du titulaire de la ligne, qui peut
  être un parent. Le moteur le range en A1 s'il correspond au nom confirmé,
  sinon en J1 (entourage), qui ne relance rien (T13).
- Les identifiants cités dans le texte libre d'une page (la bio d'un compte
  confirmé) sont au plus « probable », même si la page est celle d'un compte
  confirmé : une bio cite aussi d'autres personnes (T10).
- Un site qui ne répond pas clairement donne « inconnu », jamais « trouvé ».
- Chaque constat garde son chemin, pour que l'écran explique « trouvé grâce
  à… ».

## 8. Restitution

- La fiche de vie, dans l'ordre de la section 5, avec le taux de remplissage
  par catégorie.
- Chaque valeur masquée, avec un bouton « œil », sa source, son niveau de
  confiance et son chemin.
- Pour chaque fuite : nom, date et description. La fiche de la personne dans
  la fuite (H2) et ses mots de passe (H3) ne sont pas montrés : le contenu
  des fuites est écarté (T14).
- Le chemin des rebonds, en direct pendant l'enquête.
- La liste des services qui ont reçu les données du visiteur.
- Un plan d'action par constat, construit par des règles écrites à l'avance,
  sans IA (T1). Le contenu des règles est dans T11 et le calcul, fait par le
  navigateur avec `summarize` (`src/shared/summary.ts`), dans T12.

L'enquête, la confirmation des cartes et le deuxième tour se passent sur
l'accueil, avec le globe. La page `/osint` montre les résultats par thème,
avec une ligne « Trouvé grâce à » sous chaque valeur, et le plan d'action
(T24, qui remplace la piste de T20). L'identité visuelle est dans T23. La
console `/dev` sert seulement aux tests.

## 9. Invariants

| Invariant | Statut |
| --- | --- |
| Zéro stockage : données en mémoire le temps de l'enquête, pas de base, de fichier, de cookie ni de `localStorage` | Gardé |
| Aucune donnée personnelle dans les logs ni dans l'URL (`POST` uniquement) | Gardé |
| Clés API côté serveur uniquement | Gardé |
| Liste blanche de champs dans chaque adaptateur de source (les champs de la fiche) | Gardé |
| Effacement à la fin et après inactivité | Gardé |
| Consentement par case à cocher, un élève présent pendant la recherche | Gardé (T1) |
| Aucune donnée trouvée envoyée à une IA | Nouveau (T1) |
| Fiche trouvée par nom détaillée seulement si elle contient un autre identifiant saisi | Remplacé par les niveaux de confiance (section 7, T1) |
| Pas d'exposition de tiers | Changé : entourage limité au nom, prénom, âge et adresse (J1, T1) |
| Valeurs masquées | Changé : masquées par défaut, visibles avec le bouton « œil » (T1) |
| Jamais de mot de passe ni de hash affiché | Changé en T1 (affiché derrière le bouton « œil »), puis gardé : le contenu des fuites est écarté (T14) |

Ces invariants s'appliquent au moteur d'enquête. Tant qu'il n'est pas codé,
`ARCHITECTURE.md`, section 2, décrit ceux du code actuel.

## 10. Décisions et validations

Les propositions d'Enzo du 2026-11-16 ont été reprises par Tiago en T1
(`DECISIONS.md`), avec l'accord d'Enzo.

| Sujet | Proposition d'Enzo | Retenu (T1) |
| --- | --- | --- |
| But | Enquête automatique sur la vie complète d'un volontaire consentant | Repris |
| Périmètre, durée, profondeur | Toute la fiche, sans limite ; arrêt quand plus rien de nouveau | Repris |
| Affichage | Tout est affiché, masqué par défaut, visible avec le bouton « œil » | Repris |
| Mots de passe | Affichés derrière le bouton « œil » | Repris |
| Entourage | Détaillé | Limité au nom, prénom, âge et adresse si trouvés |
| Preuve de possession | Case à cocher | Case à cocher et un élève présent pendant la recherche |
| Sources | Catalogue `SOURCES.md`, XposedOrNot supprimé | Catalogue repris, XposedOrNot gardé |
| Budget | Plus de 150 CHF | Sources gratuites d'abord ; payantes après l'acceptation du budget |
| Plan d'action | Rédigé par l'API Anthropic | Règles écrites à l'avance, sans IA |
| Organisation | `sandbox` fusionnée dans `main` en fin de projet | Les idées sont refaites dans `main`, une pull request par étape |

### Validé par l'enseignant (oralement, 2026-11-16)

Chaque point a été présenté par Enzo avec son risque. La validation est à
confirmer par écrit.

| Point | Risque présenté |
| --- | --- |
| Changement de but : d'un outil de sensibilisation aux fuites à une enquête complète | Le cadre D12 a été donné pour l'ancien but. |
| Contenu complet des fiches de fuites (H2) | Données issues de bases volées, affichées en clair derrière l'œil. |
| Mots de passe affichés (H3) | Un mot de passe encore utilisé s'affiche en clair sur un poste partagé ; l'élève présent peut le voir. Alternative : indice seulement (longueur, deux premiers caractères). |
| Entourage (J1) | Données de tiers qui n'ont pas donné leur accord (nLPD). T1 limite l'entourage aux informations de surface. |
| Case à cocher comme seule preuve | N'empêche pas un visiteur de taper l'email d'un autre et de voir sa fiche de fuite. Alternative : code envoyé à l'email. T1 ajoute la présence d'un élève. |
| Budget de plus de 150 CHF | À détailler dans `BUDGET.md`. |

Le 2026-12-01, l'enseignant a écarté le contenu des fuites (H2, H3) et les
services payants (T14). Le budget est de zéro (`BUDGET.md`).

### À régler pendant le développement

| Point | Comment |
| --- | --- |
| Forme exacte des réponses des sources | Relevée avec la console `/dev` (D18) au moment de coder l'adaptateur. |
| Critère de pseudo rare | Longueur et lettre dans le domaine ; part des sites testés mesurée par le moteur, 10 % au départ (T4) ; liste de prénoms seulement si les essais montrent des homonymes (T2). |
| Durée réelle d'une enquête | Mesurée sur les premiers essais, pour organiser le stand. |

## 11. Critères de réussite

Le critère du stand est dans T20 (`DECISIONS.md`). Cette section mesure la
justesse de l'enquête.

Mesure sur des volontaires de test (Enzo, Tiago, d'autres élèves
consentants) :

1. On lance l'outil avec leurs saisies.
2. Le volontaire relit sa fiche et marque chaque valeur « juste » ou « fausse »,
   et signale ce qu'il sait être en ligne mais qui manque.
3. Une valeur fausse montre une erreur de rattachement ; une valeur manquante
   montre un trou dans la matrice (section 6.3).

L'outil est réussi si :

- chaque source de `SOURCES.md` a répondu au moins une fois pendant les
  essais ;
- aucune valeur d'un homonyme n'est affichée « confirmé » ou « probable » ;
- chaque valeur affichée a une source et un chemin vérifiables.

## 12. Étapes suivantes

Les portes ouvertes ont lieu en janvier 2027. Chaque étape a son issue et sa
pull request vers `main`.

1. Obtenir la confirmation écrite de l'enseignant.
2. Écrire le modèle de données (identifiant, constat, chemin, confiance,
   champs de la fiche) et ses tests.
3. Construire le moteur d'enquête avec les sources gratuites, en commençant
   par XposedOrNot, GitHub, Gravatar et Hudson Rock ; tester l'accès aux
   sources depuis le réseau de l'école.
4. Décider et construire l'interface.
5. Essais sur volontaires et corrections.

Le budget et les sources payantes, prévus au départ, sont écartés depuis T14.
