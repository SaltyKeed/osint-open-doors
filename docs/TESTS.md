# Rapport de tests

Ce fichier garde les résultats des tests de l'outil sur une installation
identique à celle des portes ouvertes. Aucune donnée réelle n'y est notée :
les valeurs de test sont inventées ou publiques, et une donnée d'un élève est
écrite « mon numéro ».

## Tests de fonctionnement (#34)

Date : 9.12.2026. Testé par Tiago sur le PC de l'école, avec
`docker compose` et le lanceur kiosque (T21), version `main` à jour.

### Méthode

1. Une enquête par cas, depuis la page OSINT, avec seulement les champs
   indiqués. Le bouton « Effacer » est utilisé entre deux cas.
2. Les cas de panne sont provoqués avec `docker compose` sur le service
   Maigret, et le quota en retirant le jeton GitHub de `.env.local`.
3. La console `/dev` sert seulement à lire la réponse brute d'une source quand
   un résultat est inattendu.

### Résultats

| Cas | Saisie | Attendu | Obtenu | Résultat |
| --- | --- | --- | --- | --- |
| 1. Email avec fuites | `test@example.com` | XposedOrNot : liste de fuites, sans mot de passe, valeurs masquées, fuites dans « Important » du plan d'action | Comme attendu | OK |
| 2. Email sans fuite | `zz-nobody-7f3k2q@example.org` | XposedOrNot : « rien trouvé », aucune action pour les fuites | Comme attendu | OK |
| 3. Téléphone d'une personne | Numéro d'une personne inscrite dans l'annuaire (type `Person`) | search.ch : adresse et ville, masquées | Comme attendu | OK |
| 3 bis. Téléphone d'une organisation | Numéro d'une entrée de type `Organisation` | search.ch : « rien trouvé », une organisation n'est jamais rattachée au visiteur | Comme attendu | OK |
| 4. Nom courant seul | Prénom `Pierre`, nom `Martin` | Annuaire : seulement un total d'homonymes | search.ch : total seulement (98 personnes). Recherche web : 3 cartes « à confirmer » | OK, voir anomalie A1 |
| 5. Nom inconnu seul | Prénom `Zorvak`, nom `Quintelbaum` | « rien trouvé » partout | Comme attendu | OK |
| 6. Nom sans prénom | Nom `Martin` seul | Formulaire refusé : « Remplis le prénom et le nom ensemble. » | Comme attendu | OK |
| 7. Source indisponible | `docker compose stop maigret` | Maigret : « indisponible », les autres sources répondent | Comme attendu | OK |
| 8. Délai dépassé | `docker compose pause maigret` | Maigret : « indisponible » après environ 45 s, l'enquête se termine | Comme attendu | OK, voir anomalie A2 |
| 9. Quota atteint (429) | Jeton GitHub retiré, plusieurs recherches en moins d'une minute | GitHub : « limite atteinte » | Comme attendu | OK |

### Anomalies

A1. Cartes de la recherche web pour un nom courant. Avec un prénom et un nom
seuls, les dorks de mot-clé (LinkedIn, club, presse, PDF) montrent jusqu'à
3 cartes « à confirmer » (5 depuis T34). C'est l'exception décidée en T6 et T11, donc le
comportement est conforme. Mais quand l'annuaire compte beaucoup de personnes
de ce nom (98 pour le cas 4), ces pages concernent presque sûrement des
inconnus. Piste à trancher : ne pas lancer les dorks de mot-clé quand
l'annuaire trouve plus de 3 personnes de ce nom.

A2. Un délai dépassé s'affiche « indisponible », comme une panne. Le message
reste clair pour un visiteur, mais ne distingue pas les deux cas.

A3. Pendant la préparation, l'API XposedOrNot a répondu 429 dès le deuxième
appel dans la même seconde. Une enquête qui cherche plusieurs emails à la
suite pourrait afficher « limite atteinte » pour XposedOrNot. Pas observé
pendant les tests, à surveiller pendant la répétition générale (#40).

### Remarques

- Un téléphone inscrit comme organisation (indépendant, commerce) ne donne pas
  d'adresse : le visiteur concerné ne la verra pas. C'est voulu.
- Les cas 3 et 4 consomment le quota de search.ch et de Tavily : chaque cas a
  été lancé une seule fois.
