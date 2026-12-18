# Labo « Enquête sur Léo » : conception

Date : 2026-12-09. Issue #104. Règles des labos :
[guide 07](../../guide/07-creer-un-labo.md), décision T19.

## But

Les visiteurs des portes ouvertes sont des jeunes. Ils publient sans y penser
des photos qui, une par une, ne disent rien. Le labo leur fait mener une petite
enquête OSINT sur le profil d'un jeune inventé, sur un réseau social inventé :
en 5 à 6 minutes, ils retrouvent où il travaille, où il habite, quand son
appartement est vide, quels soirs il sort, sa date de naissance, le prénom de
sa mère et son mot de passe probable.

Idée à retenir, affichée à la fin : **chaque photo semble anodine ; ensemble,
elles disent où te trouver et comment entrer dans tes comptes.**

## Le personnage

Tout est inventé : la personne, la ville, le club, l'entreprise et l'adresse.

| Élément | Valeur |
| --- | --- |
| Nom | Léo Varenne, 20 ans |
| Pseudo | `leo_var10` (prénom, 3 lettres du nom, numéro du maillot) |
| Réseau | Clix, réseau inventé (nom et logo à nous) |
| Ville | Montaval, NPA 2099 (n'existe pas) |
| Foot | Attaquant, numéro 10, FC Montaval |
| Travail | Apprenti informaticien chez Novatek SA |
| Adresse | Rue des Vergers 12, 2099 Montaval |
| Chien | Rocky, bouledogue français |
| Vacances | Genève vers Athènes le 14 juillet 2026, deux semaines |
| Entraînements | Mardi et jeudi à 19 h, match le samedi |
| Naissance | 3 mai 2006 |
| Mère | Sandrine Varenne |
| Mot de passe | `Rocky2006!` (nom du chien et année de naissance) |

## Parcours

```text
+ Enquete sur Leo -------------------------------------------------+
| + Clix ----------------------+   + Question 2 sur 7 -----------+ |
| | (photo) leo_var10          |   | Ou habite Leo ?             | |
| | 6 publications, 1 248 ... |   | ( ) Pres du lac             | |
| | FC Montaval #10, info ...  |   | (x) Rue des Vergers 12      | |
| | (Foot)(Taf)(Maison)(Grece) |   | ( ) Chez ses parents        | |
| | [ ] [ ] [ ]                |   | ( ) On ne peut pas savoir   | |
| | [ ] [*] [ ]  <- indices    |   |               [ Valider ]   | |
| | [ ] [ ] [ ]     surlignes  |   | Trahi par : l'etiquette du  | |
| | [ ] [ ] [ ]                |   | colis et la plaque de rue   | |
| +----------------------------+   +-----------------------------+ |
+------------------------------------------------------------------+
```

1. **Le profil**, à gauche : en-tête (photo, pseudo, compteurs, bio), six
   stories à la une en cercles, grille de 6 publications sur 3 colonnes.
   - Une publication s'ouvre en grand : image, légende, date, mentions
     « j'aime » et quelques commentaires.
   - Une story à la une s'ouvre en plein écran, au format vertical, avec des
     barres qui montrent la position et la date de la story. On passe à l'image suivante par clic ou
     par flèche, sans défilement automatique.
2. **Les questions**, à droite : 7 questions à choix multiple, une à la fois.
   Après « Valider », le labo dit si c'est juste, donne la bonne réponse, et
   surligne dans le profil les publications et stories qui la trahissaient,
   avec le détail qui trahit (« l'étiquette du colis »). Le visiteur peut
   ouvrir ces indices avant de passer à la question suivante.
3. **La fin** : le nombre de bonnes réponses, ce qu'un inconnu sait maintenant
   (travail, adresse, dates d'absence, mot de passe), et l'idée à retenir. Un
   lien vers le labo des mots de passe. Un bouton recommence le labo.

## Contenu

Peu de publications et presque aucun indice dedans : les indices sont dans les
stories à la une, qu'il faut ouvrir une par une (demande d'Enzo après le
premier essai, jugé trop facile).

### Publications (grille, de la plus récente à la plus ancienne)

| Image | Indice pour |
| --- | --- |
| Plage grecque, de dos | Absence (« 2 semaines au paradis ») |
| But, maillot VARENNE 10 | Mère (commentaire de `sandrine.varenne`) |
| Burger | Aucun |
| Photo d'équipe FC Montaval | Aucun |
| Coucher de soleil au lac avec des amis | Aucun |
| Portrait | Aucun |

La photo de profil reprend le portrait.

### Stories à la une (22 images)

| Catégorie | Images | Indice pour |
| --- | --- | --- |
| Foot | Selfie en maillot, tableau du vestiaire, terrain de nuit, vestiaire | Soirs (tableau : mardi et jeudi 19 h) |
| Taf | Devant Novatek, badge | Travail |
| Chez moi | Clés, boîte aux lettres, colis, setup avec le post-it, balcon | Adresse, mot de passe |
| 20 ans | Ballons, gâteau, carte de sa mère, baskets | Naissance (datées du 3 mai 2026), mère, mot de passe |
| Grèce | Carte d'embarquement, hublot, chambre, terrasse, gyros | Absence |
| Rocky | Rocky au parc, Rocky qui dort | Mot de passe |

Chaque story affiche sa date, comme un vrai réseau : c'est elle qui donne le
jour de l'anniversaire.

### Questions

Les mauvais choix sont proches du bon : il faut avoir regardé, pas deviné.

| Question | Bonne réponse | Autres choix | Indices |
| --- | --- | --- | --- |
| Où travaille Léo ? | Chez Novatek SA | Au FC Montaval ; dans une école d'informatique ; chez Montaval Informatique | Taf |
| Où habite Léo ? | Rue des Vergers 12, Montaval | Rue des Vergers 21 ; Chemin des Vergers 12 ; Rue du Lac 12 | Colis, balcon, boîte aux lettres |
| Quand son appartement est-il vide pendant ses vacances ? | Du 14 au 28 juillet | Du 1er au 14 juillet ; du 16 au 30 juillet ; tout le mois d'août | Carte d'embarquement, publication plage |
| Quels soirs de la semaine n'est-il jamais chez lui ? | Mardi et jeudi | Lundi et mercredi ; mercredi et vendredi ; tous les soirs | Tableau, terrain |
| Quelle est sa date de naissance ? | 3 mai 2006 | 3 mai 2005 ; 16 juillet 2006 ; 21 juin 2006 | Ballons et carte du 3 mai 2026 |
| Quel est le prénom de sa mère ? | Sandrine | Nina ; Sarah ; Valérie | Carte signée, commentaire |
| Quel mot de passe utilise-t-il sans doute ? | `Rocky2006!` | `Rocky2005!` ; `FCMontaval10` ; `Sandrine2006` | Post-it, Rocky, année de naissance |

## Décisions

| Sujet | Choix | Par |
| --- | --- | --- |
| Personnage | Un jeune de 20 ans, foot et informatique, pas un parent : le public des portes ouvertes est jeune | Enzo |
| Forme | Profil complet avec publications et stories à la une, comme un vrai compte de jeune | Enzo |
| Ce que fait le visiteur | Questions guidées à choix multiple, puis indices surlignés | Enzo (option A) |
| Difficulté | 7 questions, indices dans les stories, choix proches ; 5 à 6 minutes, un peu plus que les 3 à 5 minutes du guide 07 | Enzo, après le premier essai |
| Images | Générées par Enzo avec ChatGPT ; aucune vraie personne, aucun vrai lieu reconnaissable | Enzo |
| Pseudo | `leo_var10`, comme les pseudos des jeunes | Enzo |
| Réseau | Clix, nom et logo inventés : pas le nom ni le logo d'Instagram, que le site de l'école ne doit pas imiter | Proposé |
| Alcool | Gâteau des 20 ans refait avec des sodas : public jeune | Proposé, validé |
| Logos de marques sur les vêtements (Joma, Nike) | Gardés : réalistes, n'imitent aucun service | Proposé |
| Stories | Avancent au clic ou à la flèche, sans minuterie : le visiteur lit à son rythme, et rien ne bouge avec `prefers-reduced-motion` | Proposé |

## Approches comparées

| Approche | Raison |
| --- | --- |
| **Page React qui reproduit la mise en page d'un profil, images dans `public/` (retenu)** | Publications et stories qui s'ouvrent, indices surlignés après chaque réponse ; tout reste dans le dépôt, aucun service externe. |
| Capture d'écran figée d'un profil | Aucune story à ouvrir, aucun indice à surligner. |
| Fiche libre à remplir en cliquant les détails des images (option B) | Plus proche d'une vraie enquête mais trop longue pour 3 à 5 minutes ; écartée par Enzo. |

## Contraintes

- Règles du guide 07 : autonome, aucune donnée du visiteur, aucun stockage,
  aucun log, aucun service externe, utilisable au clavier,
  logique dans un fichier séparé et testée.
- Clavier : chaque publication, story et choix est atteignable au Tab ; les
  fenêtres de publication et de story se ferment avec Échap et rendent le
  focus ; flèches gauche et droite dans une story.
- Chaque image a un texte alternatif qui la décrit, texte visible compris.
- `prefers-reduced-motion` : pas d'animation d'ouverture ni de surlignage
  animé.
- Images converties en WebP, au plus 1080 px de large, pour un dépôt léger ;
  affichées avec `next/image`.
- Entrée dans `LABOS` : slug `enquete`, titre « Enquête sur Léo », 6 minutes.
- Documentation : une décision dans `docs/DECISIONS.md` (contenu inventé,
  images générées, réseau inventé), l'arbre de `docs/ARCHITECTURE.md` et le
  guide 04.

## Laissé au constructeur

- Découpage entre données (personnage, publications, stories, questions) et
  logique (réponse juste, indices d'une question, score), avec les tests.
- Textes exacts : légendes, commentaires, dates des publications, compteurs.
- Ordre des choix à l'écran (fixe, pour que les tests restent stables).
- Mise en page sur les petits écrans (le profil passe au-dessus des
  questions).

## Choix faits à la relecture

- Seuls les indices de la question en cours sont surlignés ; à la fin, plus
  aucun.
- Une réponse validée ne se change plus ; le visiteur passe à la suite.
- L'image de l'open space est écartée : ChatGPT y a écrit « Osmo Digital »,
  qui contredit Novatek. La story Taf garde la photo devant Novatek et le
  badge.
