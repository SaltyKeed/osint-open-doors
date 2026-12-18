# Budget

Le budget du projet est de zéro depuis la décision
[T14](DECISIONS.md#t14-outils-de-lenseignant-et-ping-pong-des-données) du
2026-12-01. L'enseignant a demandé que l'outil repose seulement sur des
sources ouvertes, gratuites et légales. Le contenu des fuites (fiches,
mots de passe) est écarté, et aucun service payant n'est souscrit.

Une source payante ne peut revenir que par une nouvelle décision dans
`DECISIONS.md`, acceptée par l'enseignant.

## Services gratuits utilisés

| Service | Recherche | Limite |
| --- | --- | --- |
| XposedOrNot | Fuites par email | Renvoie seulement le nom des fuites, 100 requêtes par jour par IP |
| LeakCheck (API publique) | Fuites par email et par pseudo | Sans clé, 1 requête par seconde, lien « Powered by LeakCheck » obligatoire |
| search.ch | Annuaire par téléphone ou nom | Quota mensuel à confirmer, 4 requêtes par enquête |
| Tavily | Recherche web : email, téléphone, dorks avec une valeur confirmée | 1000 crédits par mois, 14 recherches par enquête au plus (environ 70 enquêtes complètes, T31) |
| Serper | Recherche Google : email, téléphone, dorks du nom et du pseudo (T33, T34) | 2500 recherches une seule fois, 16 par enquête au plus (environ 150 enquêtes complètes) |

Les autres sources (Gravatar, GitHub, Hudson Rock, WhatsMyName, Maigret) sont
gratuites. Le détail est dans `SOURCES.md`.

## Services payants écartés

Avant T14, un budget avait été préparé (D12, T1). Il est gardé ici pour
l'historique ; aucun de ces services n'est prévu.

| Service | Ce qu'il apportait | Prix relevé le 2026-11-11 | Statut |
| --- | --- | --- | --- |
| Have I Been Pwned (Pwned 1) | Fuites par email, base de référence | Environ 4 à 5.30 USD par mois | Écarté (T14) : seul le catalogue gratuit est envisagé |
| LeakCheck (Monthly) | Fiches de fuites par email, pseudo et téléphone | 9.99 USD par mois | Écarté (T14) |
| Dehashed | Fiches de fuites par email, nom, téléphone, pseudo, adresse | 21.99 USD par mois, plus environ 0.02 par requête API | Écarté (T14) |
| Snusbase | Même usage que Dehashed | Prix non publié | Écarté (T14) |
| Tavily au-delà du gratuit | Recherches web supplémentaires | 0.008 USD par crédit | Pas nécessaire : le quota gratuit suffit pour environ 100 visiteurs |

L'API publique et gratuite de LeakCheck n'est pas concernée : elle reste
prévue dans le lot 6 (T20).
