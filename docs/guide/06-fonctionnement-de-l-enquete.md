# Fonctionnement de l'enquête

Cette page explique simplement comment l'outil mène une enquête : ce qu'il
cherche, comment il décide qu'une information appartient bien au visiteur et
quand il relance une recherche. Le détail complet est dans
[CADRAGE.md](../CADRAGE.md), les sources dans [SOURCES.md](../SOURCES.md).

État au 2026-11-25 : le modèle de données (issue #63), XposedOrNot sur le
port `Source` (#64) et le moteur d'enquête (#65) sont en place. Dix
sources sont branchées : XposedOrNot, LeakCheck (fuites par email et par
pseudo, T29), Gravatar, Hudson Rock, GitHub, la
recherche web Tavily (avec sa clé), la recherche Google Serper (avec sa clé,
pour l'email, le téléphone et les dorks du nom et du pseudo, T33, T34), l'annuaire search.ch (avec sa clé), WhatsMyName et la page de profil. Un téléphone saisi donne l'adresse et la
ville ; un nom donne au plus 3 cartes « à confirmer » (T13). Les pseudos trouvés (par
Gravatar ou GitHub) sont cherchés chez Hudson Rock, GitHub et WhatsMyName ;
l'email public et le site d'un compte GitHub repartent aussi dans la file.
Les comptes que le visiteur confirme (`PROFIL`) sont lus par la source page de
profil (T10) ; les domaines seront cherchés quand une source pour ce type sera
branchée.

## L'idée en une phrase

Le visiteur donne une ou plusieurs informations sur lui. L'outil les envoie à
des sources publiques ; chaque nouvelle information trouvée et jugée fiable
est envoyée à son tour, jusqu'à ce que plus rien de nouveau n'apparaisse.

```mermaid
flowchart TD
    A["Le visiteur saisit email, téléphone, pseudo, nom"] --> B["File des identifiants à chercher"]
    B --> C{"Déjà cherché ?"}
    C -- oui --> B
    C -- non --> D["Interroger les sources qui acceptent ce type"]
    D --> E["Fiches renvoyées par les sources"]
    E --> F["Niveau de confiance de chaque information"]
    F --> G["Fiche de vie : constats affichés"]
    F --> H{"Assez fiable pour relancer ?"}
    H -- oui --> B
    H -- non --> G
```

L'enquête s'arrête quand la file est vide. Il n'y a pas de limite de durée ni
de nombre de rebonds : ce sont les règles de rebond qui empêchent de partir
dans tous les sens.

## Les identifiants

Un identifiant est une valeur qu'on peut donner à une source. Chaque valeur
est d'abord nettoyée (normalisée), pour que deux écritures de la même valeur
soient reconnues comme une seule.

| Type | Exemple | Unique ? | Nettoyage |
| --- | --- | --- | --- |
| `EMAIL` | `lea.martin@example.ch` | Oui | Minuscules, espaces retirés, format vérifié |
| `TEL` | `+41791234567` | Oui | Format `+41`, numéros suisses seulement pour l'instant |
| `PSEUDO` | `lmartin_06` | Seulement s'il est rare | Minuscules, `@` retiré |
| `NOM` | `Léa Martin` | Non | Espaces en trop retirés, majuscules gardées |
| `PROFIL` | `https://github.com/lmartin06` | Oui | Adresse `http` ou `https` seulement, `/` final retiré |
| `DOMAINE` | `leamartin.ch` | Oui | Minuscules, `www.` retiré |
| `IP` | `85.1.2.3` | Non (partagée, change) | Format IPv4 ou IPv6 vérifié |
| `ORGA` | `CPNE` | Non | Espaces en trop retirés |

Une valeur invalide est simplement écartée. L'outil ne produit jamais de
message d'erreur qui contiendrait la saisie du visiteur.

Le moteur garde la liste des identifiants déjà cherchés, sous la forme
`TYPE:valeur` (par exemple `EMAIL:lea.martin@example.ch`). Le type fait partie
de la clé : le pseudo `martin` et le nom `martin` sont deux recherches
différentes.

## La fiche de vie

Ce que l'outil cherche à remplir. Chaque champ a un code, utilisé dans le code
et dans les tests (`src/shared/fiche-fields.ts`).

| Catégorie | Exemples de champs |
| --- | --- |
| A. Identité | A1 nom et prénom, A2 date de naissance, A5 photos de profil |
| B. Coordonnées | B1 emails, B2 téléphones, B3 adresses postales |
| C. Lieux | C1 ville de résidence |
| D. Formation | D1 écoles et formations |
| E. Vie professionnelle | E1 employeurs, E2 registre du commerce |
| F. Présence en ligne | F1 pseudos, F2 comptes |
| G. Activités | G1 sports et clubs, G3 presse |
| H. Exposition et sécurité | H1 fuites, H5 ordinateur infecté |
| I. Traces sur le web | I1 pages qui citent un identifiant |
| J. Entourage | J1 proches : nom, prénom, âge et adresse seulement |

Toutes les valeurs sont masquées par défaut à l'écran et visibles avec un
bouton « œil ».

## Les niveaux de confiance

Une source peut renvoyer la fiche d'un homonyme : une autre personne qui porte
le même nom ou le même pseudo. Chaque information reçoit donc un niveau de
confiance.

| Niveau | Quand | Affiché en détail | Relance une recherche |
| --- | --- | --- | --- |
| Confirmé | La fiche contient aussi un email, un téléphone ou un profil déjà confirmé, ou elle a été trouvée avec un email, un téléphone, un profil ou un domaine confirmé | Oui | Oui |
| Probable | Trouvé par un pseudo rare, avec au moins un indice cohérent (même ville, même nom affiché, même année) | Oui, marqué « probable » | Oui, une seule fois |
| À confirmer | Compte trouvé par un pseudo rare et pas courant sur une liste de sites (WhatsMyName), sans indice cohérent | À la fin, pour que le visiteur dise s'il est à lui | Non (oui une fois confirmé) |
| À confirmer (annuaire) | Trouvé par un nom, sans tenir compte des indices, dans une source d'annuaire qui connaît au plus 3 personnes de ce nom : une carte par personne, avec nom, adresse et ville | À la fin, pour que le visiteur dise laquelle est la sienne | Non |
| Possible | Trouvé par un pseudo court ou courant, une IP, une organisation, ou un nom avec un indice | Non, compté dans un total | Non |
| Homonyme probable | Trouvé par un nom seul, ou par un nom porté par plus de 3 personnes dans la source | Non, compté dans un total (le nombre de personnes) | Non |

Les saisies du visiteur sont « confirmé » : il a certifié qu'elles sont à lui.

Comment le niveau est choisi (`assessConfidence` dans `confidence.ts`) :

```mermaid
flowchart TD
    A["Fiche renvoyée par une source"] --> B{"Contient un email, téléphone ou profil déjà confirmé ?"}
    B -- oui --> C["Confirmé"]
    B -- non --> D{"Trouvée avec quel type ?"}
    D -- "EMAIL, TEL, PROFIL, DOMAINE" --> E["Même niveau que l'identifiant cherché"]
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
```

Sauf dans le cas « confirmé », un résultat n'est jamais plus sûr que
l'identifiant qui l'a trouvé : ce qu'un identifiant « probable » trouve est au
mieux « probable ». Le niveau « à confirmer » se place entre « probable » et
« possible » : un pseudo rare ne dit pas que ce compte-là est celui du
visiteur, alors c'est lui qui répond (T9). Seulement pour un compte dont
on ne garde que l'adresse (avec le nom affiché et la photo comme détails de
cette adresse, pour aider le visiteur à reconnaître le compte) : un profil complet (nom, email, ville) trouvé par
pseudo sur GitHub ou Hudson Rock reste « possible », pour ne jamais montrer
les données d'un inconnu.

Une source d'annuaire donne en plus le nombre de personnes qui portent le
nom cherché (`homonyms`). Jusqu'à 3, chacune devient une carte « à confirmer » :
ses constats (nom, adresse, ville) partagent une clé de carte (`card`), pour
que le visiteur les confirme ensemble. Au-delà, aucune adresse n'est envoyée,
seul le nombre est compté. Si l'adresse d'une de ces personnes est déjà
confirmée (trouvée par le téléphone), c'est la fiche du visiteur : elle est
« confirmée », sans carte. Un annuaire par téléphone donne aussi le nom du
titulaire de la ligne : le moteur le garde en A1 s'il correspond au nom
saisi, sinon il va en J1 (un parent), sans relancer de recherche.

Un nom affiché sur un compte est un indice quand chaque mot du nom confirmé
est un mot entier du nom affiché, sans tenir compte des majuscules ni des
accents (`name-match.ts`). « Léa Martin (@lmartin_06) • Instagram »
correspond à « Lea Martin » ; « Léa Martinez » ne correspond pas.

## Le pseudo rare

Un pseudo court ou sans lettre (`lea`, `123456`) est porté par beaucoup de
gens : un compte qui le porte n'est pas forcément celui du visiteur. Le
domaine vérifie seulement deux choses : au moins 6 caractères et au moins une
lettre (`pseudo.ts`). Un mot courant comme `thomas` passe ce premier filtre ;
le moteur l'attrape parce qu'il existe sur trop de sites : une source de
pseudos dit combien de sites elle teste, et un pseudo présent sur plus de
10 % d'entre eux n'est pas rare (`evidence.ts`).

WhatsMyName vérifie un pseudo sur 569 sites. Un compte trouvé a son
adresse, et le nom affiché et la photo de sa page quand elle les publie
(balises `og:title` et `og:image`, T10) : le nom affiché peut servir
d'indice (voir plus haut). Si le pseudo est rare et pas courant, il est
« à confirmer » : il est envoyé au navigateur à la fin de l'enquête, mais ne
fait pas partie de la fiche tant que le visiteur ne le confirme pas (T9). Par
exemple, `octocat` existe sur 105 sites de la liste (18 %) : c'est un pseudo
courant, ses comptes sont seulement comptés.

## Les rebonds

Un rebond, c'est un nouvel identifiant trouvé qui repart dans la file de
recherche. Exemple :

```mermaid
flowchart LR
    A["EMAIL saisi"] -- "fuite Pandabuy" --> B["TEL, confirmé : même fiche que l'email"]
    A -- "fuite Pandabuy" --> C["PSEUDO lmartin_06"]
    C -- "liste de sites" --> D["Profil Steam"]
    D -- "page publique" --> E["Ville : Neuchâtel"]
```

Chaque information garde ce chemin, pour que l'écran puisse dire « trouvé
grâce à… ».

## Les constats

Un constat est une information de la fiche avec sa provenance : le champ
(`B2`), la valeur, les sources qui l'ont renvoyée, le niveau de confiance et
le chemin.

Plusieurs sources peuvent renvoyer la même information, écrite autrement.
Avant l'affichage, `mergeFindings` (`finding.ts`) regroupe les constats qui
ont le même champ et la même valeur :

| Champ | Deux valeurs sont identiques quand… |
| --- | --- |
| `B1` emails | elles sont égales en minuscules, sans espaces |
| `B2` téléphones | elles donnent le même numéro au format `+41` |
| Autres champs | elles sont égales en minuscules, sans espaces autour |

Le constat fusionné garde la première écriture rencontrée, toutes les sources
(chacune une fois), le niveau de confiance le plus haut et le chemin le plus
court.

Deux valeurs différentes pour le même champ (`Neuchâtel` et `Lausanne` en
ville de résidence) restent deux constats : l'outil ne choisit pas à la place
du visiteur.

Règles (`shouldRebound` dans `confidence.ts`) :

- un `NOM` ne relance jamais de recherche : c'était la principale source de
  faux résultats du premier prototype ;
- un identifiant trouvé chez un proche ne relance jamais de recherche :
  l'outil n'enquête pas sur l'entourage ;
- seuls les niveaux « confirmé » et « probable » relancent ;
- ce qu'un identifiant « probable » trouve ne relance que s'il est
  « confirmé ». Sans cette règle, l'enquête pourrait passer d'un homonyme à
  l'autre.

## Les sources

Toutes les sources respectent le même contrat, l'interface `Source`
(`source.ts`). Le moteur ne connaît que ce contrat : ajouter une source ne
change pas le moteur.

| Élément | Rôle |
| --- | --- |
| `id` | Nom court de la source, repris dans les constats |
| `accepts` | Types d'identifiants que la source sait chercher ; le moteur ne lui envoie que ceux-là |
| `investigate` | Cherche un identifiant et renvoie des fiches |
| `inspect` | Même recherche, avec la réponse brute, pour la console `/dev` |

Une fiche renvoyée (`SourceRecord`) contient les champs trouvés, les nouveaux
identifiants et indique si elle concerne le visiteur ou un proche. La source
ne donne pas de niveau de confiance : c'est le moteur qui le calcule, parce que
lui seul sait quels identifiants sont déjà confirmés. Le moteur transforme
ensuite chaque fiche en constats.

Un champ qui décrit un événement porte aussi ses détails. Pour une fuite (H1),
la valeur est le nom de la fuite, et `breach` donne le site, l'année, les
types de données exposées, le nombre de comptes et si la fuite est vérifiée.
Ce sont des métadonnées : « un mot de passe a fuité », jamais le mot de passe.
Quand deux sources décrivent la même fuite, les détails sont fusionnés.

Pour un ordinateur infecté par un logiciel espion (H5), la valeur est la date
de l'infection, et `infection` donne le système d'exploitation et le nombre
d'identifiants volés. Le nom de l'ordinateur, son adresse IP et les
identifiants eux-mêmes ne sont jamais gardés.

Pour une page web qui cite l'email ou le téléphone (I1), la valeur est
l'adresse de la page, et `page` donne son titre. Le texte de la page n'est
jamais gardé : il peut citer d'autres personnes. Pour un téléphone, une page dont
l'extrait contient plus de 5 numéros est écartée : c'est un annuaire qui
publie des plages de numéros, pas une page sur le visiteur (T25). La recherche web coûte un
crédit par appel, donc le moteur la limite à 12 recherches au premier tour et
2 au deuxième (T31).

Quand la file est vide, le moteur lance l'étape « dorks » (T6, T11) : il
appelle une fois la méthode facultative `dork` de la source avec le nom saisi,
les valeurs confirmées (ville, employeur, école) et le pseudo saisi. La source
envoie une liste fermée de requêtes à deux informations, par exemple
`"Léa Martin" "Neuchâtel"` ou `"lmartin_06" site:instagram.com`. Une page n'est
gardée que si son titre ou son extrait contient les deux informations. Le genre
du dork décide du niveau : « probable » pour le nom et une valeur confirmée,
« probable » ou « à confirmer » pour un pseudo selon qu'il est rare, et « à
confirmer » (cinq cartes au plus, T34) pour un nom et un mot-clé. Une page ne
donne aucun nouvel identifiant : il n'y a pas de rebond. Au deuxième tour,
seuls les dorks sur une valeur confirmée pendant ce tour partent, ou sur la
ville d'une carte d'annuaire que le visiteur vient de cocher (T20).

## En direct

Le moteur n'attend pas la fin de l'enquête pour répondre. Il envoie un
message au navigateur à chaque étape :

| Message | Quand |
| --- | --- |
| `finding` | Un constat « confirmé », « probable » ou « à confirmer » est trouvé, ou complété (nouvelle source, chemin plus court) |
| `lead` | Un nouvel identifiant part dans la file de recherche ; donne la source qui l'a trouvé |
| `source-done` | Une source a répondu pour un identifiant ; donne le nombre de fiches reçues, 0 si rien, cachées comprises, jamais leur contenu (T20) |
| `source-failed` | Une source est en panne (`error`) ou n'a plus de quota (`quota`) pour un identifiant |
| `done` | L'enquête est finie ; donne le nombre de fiches « possible » et « homonyme probable », jamais leur contenu |

Une source sans quota n'est plus appelée jusqu'à la fin. Une source en panne
est réessayée pour l'identifiant suivant. Chaque appel a 8 secondes.

Limite connue : si un identifiant n'est confirmé qu'en cours d'enquête, les
fiches déjà traitées ne sont pas recalculées. Elles gardent le niveau qu'elles
avaient au moment où elles sont arrivées.

## Deuxième tour

Les fiches « à confirmer » arrivent à la fin de l'enquête, regroupées en cartes
(une carte par clé `card`) : un compte trouvé par pseudo (adresse, photo et
nom), ou une personne de l'annuaire trouvée par le nom (nom, adresse et ville,
T13). Elles s'affichent sur l'accueil, à l'étape « Est-ce bien toi ? », en
trois groupes : annuaire, pages web, comptes (T24). Le visiteur coche les
cartes qui sont à lui, puis le bouton « Continuer l'enquête » envoie une
nouvelle requête à `/api/search`. « Aucun n'est à moi » retire les cartes sans
requête. Chaque tour peut amener de nouvelles cartes ; l'accueil dit ce que le
tour a ajouté (« +N » ou « rien de plus »). Le serveur ne garde rien entre deux
requêtes : le navigateur renvoie donc la saisie de départ et trois listes.

| Liste | Contenu | Limite |
| --- | --- | --- |
| `confirmedProfiles` | Adresses des comptes cochés (les cartes d'annuaire n'en font pas partie : aucune source ne cherche leurs adresses), traitées comme une saisie « confirmé » | 60 |
| `searched` | Identifiants déjà cherchés au premier tour (la saisie et tous les rebonds), chacun avec `confirmed: true` si le premier tour l'a confirmé | 300 |
| `confirmedCities` | Villes des cartes d'annuaire cochées depuis le dernier tour : valeurs pour les dorks et indices (T20) | 3 |

Le moteur ne redonne jamais aux sources un identifiant de `searched`, même
quand une source le trouve de nouveau : les 569 sites de WhatsMyName et le
quota de Tavily ne servent pas deux fois pour la même valeur. Un compte
confirmé est lu par la source page de profil (T10) : son nom, sa photo et les
liens de sa bio sont des indices. Les adresses et emails de la bio sont
« probable » au plus, jamais « confirmé » : une bio cite souvent une autre
personne. Ils relancent l'enquête une seule fois. Les identifiants marqués `confirmed` comptent comme confirmés pour
le moteur (`alreadyConfirmed`), sans être cherchés de nouveau : une fiche du
deuxième tour qui contient un email trouvé et confirmé au premier tour est
reconnue comme confirmée. Le serveur
refuse une liste trop longue ou une valeur invalide avec une erreur 400 au
message fixe, sans répéter la saisie (`follow-up.ts`). Une carte décochée est
retirée de l'écran, et le visiteur certifie que les cartes cochées sont à lui
(T9, T13). Tous les constats d'une carte cochée passent ensemble en
« confirmé ».

## Taux de remplissage et plan d'action

La fonction `summarize` (`src/shared/summary.ts`) reçoit tous les constats de
l'enquête, des deux tours, et renvoie le taux de remplissage, le plan d'action
et la liste « Ce qu'un attaquant pourrait faire de plus ». Elle est pure : même
entrée, même sortie, sans réseau. Elle est dans `src/shared/` parce que le
navigateur l'appelle lui-même, sur les constats qu'il a déjà reçus : le calcul
ne renvoie aucune donnée au serveur (T12).

Le taux se calcule sur les 30 champs de la fiche. Un champ compte s'il a au
moins un constat « confirmé » ou « probable », et il compte une seule fois,
même avec deux emails. Un champ avec un constat confirmé et un probable compte
comme confirmé. Les niveaux « à confirmer », « possible » et « homonyme
probable » ne comptent pas et ne produisent aucune action. Le taux est donné
en tout et pour chaque catégorie, de A à J.

Le plan d'action a une règle par type de constat. Les règles sont écrites à
l'avance dans le code, sans IA (T1). Le plan est classé en trois niveaux :

| Niveau | Constats |
| --- | --- |
| Urgent | Ordinateur infecté (H5) |
| Important | Fuites (H1), téléphone public (B2), adresse publique (B3) |
| À revoir | Comptes (F2), pages qui citent la personne (I1), photos de profil (A5) |

Une action ne contient jamais une valeur du visiteur : seulement un nombre
(« 3 comptes »), le nom d'une fuite et un conseil. La liste « Ce qu'un
attaquant pourrait faire de plus » est toujours présente. Elle explique les
cinq techniques que l'outil refuse (`CADRAGE.md`, section 6.4).

La console `/dev` appelle `summarize` à chaque nouvel événement, sur les
constats des deux tours. Une carte cochée compte comme confirmée avant
même le deuxième tour. Si un constat vient de search.ch, elle affiche sous les
résultats « Données d'annuaire : search.ch, Swisscom Directories AG ». Elle affiche le taux global avec son pourcentage, un tableau par
catégorie, puis le plan d'action en trois listes (Urgent, Important, À revoir)
et « Ce qu'un attaquant pourrait faire de plus ».

## Où est le code

| Fichier | Rôle |
| --- | --- |
| `src/shared/fiche-fields.ts` | Codes, libellés et catégories des champs de la fiche |
| `src/shared/summary.ts` | `summarize` : taux de remplissage, plan d'action et « Ce qu'un attaquant pourrait faire de plus » |
| `src/server/domain/identifier.ts` | Types d'identifiants, nettoyage, clé `TYPE:valeur` |
| `src/server/domain/pseudo.ts` | Règle du pseudo rare |
| `src/server/domain/confidence.ts` | Niveaux de confiance et règle de rebond |
| `src/server/domain/finding.ts` | Constats et fusion des doublons |
| `src/server/domain/follow-up.ts` | Schéma du deuxième tour : comptes et villes confirmés, identifiants déjà cherchés et déjà confirmés |
| `src/server/domain/name-match.ts` | Compare un nom affiché au nom confirmé |
| `src/server/domain/source.ts` | Contrat commun à toutes les sources, erreur de quota |
| `src/server/domain/evidence.ts` | Indices cohérents, rattachement, pseudo courant |
| `src/server/investigation.ts` | Le moteur : file, rebonds, étape « dorks », événements envoyés en direct |
| `src/server/providers/dorks.ts` | Liste fermée des dorks, filtre des deux informations, envoi et relances, commun à Tavily et Serper (T33) |

Chaque fichier a ses tests à côté (`*.test.ts`), avec des valeurs inventées.
