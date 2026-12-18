# Catalogue des sources

Date : 2026-11-16, adapté le 2026-11-17

Catalogue établi par Enzo sur la branche `sandbox` (décisions D20 à D24 de
cette branche), repris en T1 (`DECISIONS.md`). Les références D20 à D24 citées
plus bas renvoient à ces décisions de `sandbox`.

Ce document dit sur quoi l'outil tape pour remplir la fiche de vie
(`CADRAGE.md`, section 5). Pour chaque source : l'adresse appelée, ce qu'on lui
envoie, ce qu'elle renvoie, les champs de la fiche qu'elle remplit, les
nouveaux identifiants qu'elle produit (rebonds) et son accès.

Une source qui n'est pas dans ce catalogue n'est pas appelée par l'outil. Une
nouvelle source y entre selon la règle de `CADRAGE.md`, section 6.3.

Statuts :

- En place : un adaptateur existe dans `main`.
- Prototype : un adaptateur existe dans la branche `sandbox-v1` et a déjà
  répondu ; il est à reprendre.
- Nouveau : jamais codé ; l'adresse vient de la documentation officielle.
- Retenu : source nouvelle choisie le 2026-11-16 (section 10).
- Écarté : ne sera pas utilisé (raison donnée). Depuis T14 (2026-12-01),
  toutes les sources payantes sont écartées : l'outil repose seulement sur
  des sources ouvertes, gratuites et légales, et le contenu des fuites
  (fiches, mots de passe) n'est plus cherché.

Les prix ont été relevés le 2026-11-16. Ceux marqués « source tierce » ne
viennent pas de la page officielle et sont à vérifier avant l'achat.

## 1. Fuites de données

Toutes les sources accessibles de fuites, de bases volées et de journaux
d'infostealers ont été recensées (D21), comparées pour retirer les doublons
(D22), puis mesurées sur leur couverture réelle (D23, D24). Le cadre est celui
de D12 : on interroge des services qui indexent les fuites, y compris celles
qui circulent sur le dark web et sur Telegram ; on ne télécharge jamais de
fuite et on ne va pas sur les forums criminels.

Depuis T14, seules les sources gratuites de cette section restent prévues.
Les services payants (fiches de fuites, Have I Been Pwned Core, LeakRadar)
sont gardés dans les tableaux pour l'historique, avec le statut « Écarté
(T14) ». Les mesures des sections 1.2 et 1.3 datent d'avant T14.

### 1.1 Sources retenues

| Service | Appel | Entrées | Renvoie | Remplit | Accès et prix | Statut |
| --- | --- | --- | --- | --- | --- | --- |
| LeakCheck Pro | `GET https://leakcheck.io/api/v2/query/{valeur}?type=…`, en-tête `X-API-Key` | `email`, `username`, `phone`, `keyword`, `domain`, `hash` | Par fiche : `source` (nom, date), `email`, `username`, `first_name`, `last_name`, `dob`, `address`, `zip`, `phone`, `password`, liste `fields` | A1 A2 B1 B2 B3 H1 H2 H3 | Monthly : 9.99 USD par mois, 200 recherches par jour | Écarté (T14) : payant, contenu des fuites |
| Leak-Lookup (API privée) | `POST https://leak-lookup.com/api/search`, paramètres `key`, `type`, `query` | `email_address`, `username`, `ipaddress`, `phone`, `domain`, `password`, `fullname` | Par fuite, les fiches en paires colonne et valeur : email, téléphone, IP, nom, pays, mot de passe, hash ; adresse sur demande | A1 B1 B2 B3 H1 H2 H3 H4 | Sur devis, accordé au cas par cas ; 5 requêtes par minute | Écarté (T14) : payant, contenu des fuites |
| Snusbase | `POST https://api.snusbase.com/data/search`, en-tête `Auth` ; aussi `tools/combo-lookup` et `tools/hash-lookup` | `email`, `username`, `lastip`, `password`, `hash`, `name`, `_domain`, avec jokers `%` et `?` | Fiches groupées par base, avec les champs de la table (nom, adresse, téléphone, date de naissance, IP, mot de passe en clair ou hash) | A1 A2 A3 B1 B2 B3 H1 H2 H3 H4 | API incluse pour les membres payants, 2048 recherches par 12 heures ; prix non publié (dès 6.49 USD par semaine selon une source tierce) | Écarté (T14) : payant, contenu des fuites |
| HackCheck Diamond | API REST (adresse à relever dans la documentation après souscription) | Email, pseudo, nom complet, hash, IP, téléphone, mot de passe, domaine | Fiches de fuites | A1 B1 B2 B3 H1 H2 H3 H4 | 39.49 USD par mois, 10 requêtes par seconde ; 15 % de réduction avec une adresse scolaire | Écarté (T14) : payant, contenu des fuites |
| Have I Been Pwned Core 1 | `GET https://haveibeenpwned.com/api/v3/breachedaccount/{email}?truncateResponse=false`, en-tête `hibp-api-key` | Email | Fuites où l'email apparaît, avec titre, date, description, types de données, logo ; y compris les compilations d'infostealers et les données saisies par la police | H1 | 4.39 USD par mois, 10 requêtes par minute | Écarté (T14) : payant ; le catalogue gratuit reste prévu |
| LeakRadar Enterprise | API REST | Email, pseudo, domaine | Journaux d'infostealers (identifiant, mot de passe, adresse du site), combolists (dont celles diffusées sur Telegram) et dark web | H3 H5 F2 | 58.33 EUR par mois (699.99 par an), 100 000 révélations par jour | Écarté (T14) : payant, mots de passe |
| XposedOrNot | `GET https://api.xposedornot.com/v1/breach-analytics?email=…` | Email | Fuites où l'email apparaît, avec date, types de données et gravité | H1 | Gratuit, 100 requêtes par jour par IP (D15) | En place |
| Hudson Rock | `GET https://cavalier.hudsonrock.com/api/json/v2/osint-tools/search-by-email?email=…` et `search-by-username?username=…` | Email, pseudo | Ordinateur infecté : date, système, nombre d'identifiants volés. Le nom de l'ordinateur, l'adresse IP, les chemins, les identifiants et mots de passe (même masqués) ne sont pas gardés | H5 | Gratuit, sans clé (outils OSINT gratuits) | En place |
| Catalogue HIBP | `GET https://haveibeenpwned.com/api/v3/breaches` | aucune | Titre, date, description, types de données et logo de 1052 fuites | H1 (présentation d'une fuite trouvée par un autre service) | Gratuit | Prototype |
| ransomware.live | `GET https://api.ransomware.live/v2/searchvictims/{organisation}` | Domaine de l'email ou employeur | Organisation revendiquée par un rançongiciel | H1 (fuite de l'employeur) | Gratuit | Prototype |

Les services à fiches renvoient des mots de passe en clair. T1 prévoyait de
les garder pour le champ H3, derrière le bouton « œil ». Depuis T14, ces
services sont écartés : les champs H2 et H3 ne sont plus remplis.

### 1.2 Couverture mesurée

Mesure du 2026-11-16. Les catalogues publics de Snusbase
(`GET https://api.snusbase.com/data/stats`, 2251 bases), de Leak-Lookup (page
des fuites, 4776 bases) et de LeakCheck (`https://leakcheck.io/breaches`, 1471
sources) ont été comparés, par nom de site, au catalogue de Have I Been Pwned
(1052 fuites). Le rapprochement par nom est approximatif. DeHashed, OathNet et
HackCheck ne publient pas leur liste.

| Années des fuites | Fuites connues de HIBP | Snusbase | Leak-Lookup | LeakCheck | Dans l'un des trois |
| --- | --- | --- | --- | --- | --- |
| Avant 2019 | 442 | 268 | 337 | 248 | 354 |
| 2019 à 2022 | 320 | 161 | 234 | 199 | 253 |
| 2023 | 48 | 18 | 22 | 21 | 29 |
| 2024 | 87 | 24 | 42 | 36 | 49 |
| 2025 | 63 | 14 | 27 | 16 | 32 |
| 2026 | 92 | 25 | 25 | 52 | 62 |

Ce que la mesure montre :

- LeakCheck est le plus à jour (52 des 92 fuites de 2026) et contient Pandabuy,
  Ticketek, Carhartt, Paidwork, National Public Data et Boulanger.
- Leak-Lookup couvre le plus de fuites anciennes ; environ 900 bases de
  Snusbase n'apparaissent pas chez Leak-Lookup. Les trois se complètent.
- Les fuites de 2023 à 2026 encore manquantes sont de trois types :
  compilations d'infostealers et combolists diffusées sur Telegram (Synthient,
  Alien, DataTroll), couvertes par LeakRadar Enterprise ; données saisies par la
  police ou des chercheurs (Operation Endgame, Genesis Market), que seul HIBP a
  reçues ; fuites d'entreprises (Hot Topic, Suno, Canadian Tire, Dell,
  Ticketmaster, Doctolib), peut-être chez HackCheck, sans moyen de le vérifier.
- HIBP Core signale la présence de l'email dans toutes les fuites de son
  catalogue, y compris celles qu'aucun service à fiches n'a.
- Les sites suisses sont presque absents partout : 2 bases chez Snusbase, 5
  chez Leak-Lookup.

### 1.3 Comparaison et doublons

Un service dont tout l'apport est déjà couvert par un service retenu est un
doublon. La comparaison porte sur les entrées acceptées, le contenu renvoyé,
l'apport unique, le prix et, quand c'est possible, la couverture mesurée.

| Service | Recherche par | Renvoie | Apport unique | Prix | Verdict |
| --- | --- | --- | --- | --- | --- |
| LeakCheck Pro | Email, pseudo, téléphone, mot-clé, domaine | Fiche structurée | Le plus à jour sur 2026 | 9.99 USD par mois | Écarté (T14) |
| Leak-Lookup | Email, pseudo, IP, téléphone, domaine, mot de passe, nom complet | Fiche complète | Plus grande couverture des fuites anciennes | Sur devis | Écarté (T14) |
| Snusbase | Email, pseudo, nom, IP, mot de passe, hash, domaine, jokers | Fiche complète | Environ 900 bases absentes de Leak-Lookup, jokers | Non publié | Écarté (T14) |
| HackCheck | Email, pseudo, nom, IP, téléphone, hash, domaine | Fiche | Liste non publiée : peut contenir des fuites récentes manquantes | 39.49 USD par mois | Écarté (T14) |
| Have I Been Pwned Core 1 | Email | Liste des fuites | Fuites récentes et données de la police absentes des services à fiches | 4.39 USD par mois | Écarté (T14) |
| LeakRadar Enterprise | Email, pseudo, domaine | Infostealers, combolists, dark web | Seule source mesurable pour les combolists Telegram de 2024 à 2026 | 58.33 EUR par mois | Écarté (T14) |
| LeakRadar Starter | Comme Enterprise | Infostealers seulement | Couvert par l'offre Enterprise | 25 EUR par mois | Remplacé par Enterprise |
| Hudson Rock | Email, pseudo | Résumé de l'infection | Date de l'infection, gratuit | Gratuit | En place |
| DeHashed | Email, pseudo, nom, téléphone, adresse, IP, VIN | Fiche, évite les mots de passe en clair | Liste non publiée ; recherche par adresse et VIN, inutile ici | Environ 180 USD par mois | Écarté (prix, non mesurable ; T14) |
| OathNet | Email, pseudo, IP, identifiants de jeux | Fiches et infostealers | Liste et prix non publiés | Non publié | Écarté (non mesurable) |
| BreachDirectory | Email, pseudo, téléphone, IP | Mots de passe masqués | Moins de contenu que les services retenus | 20 à 50 EUR par mois | Doublon |
| ProxyNova COMB | Email, pseudo | Paires email et mot de passe | Compilation COMB, déjà incluse dans Snusbase | Gratuit | Doublon |
| Revealer Pro | Email, pseudo | Fuites, infostealers (50 par jour), comptes | Son « énumération de comptes » est une technique exclue (`CADRAGE.md`, section 6.4) | 79.99 USD par mois | Doublon |
| Leak-Lookup public | Comme l'API privée | Noms des fuites seulement | 10 recherches par jour, insuffisant pour 200 visiteurs | Gratuit | Doublon de l'API privée |
| XposedOrNot | Email | Liste des fuites | Couvert par HIBP Core, qui est payant | Gratuit | Gardé (T1, T14) : gratuit et déjà en place ; LeakCheck public s'y ajoute (T29) |
| LeakCheck public | Email, pseudo | Nom et date des fuites | Deuxième liste de fuites gratuite à côté de XposedOrNot, et recherche par pseudo. `GET https://leakcheck.io/api/public?check=…` : empreinte SHA-256 de l'email (24 caractères) ou pseudo ; lien « Powered by LeakCheck » affiché | Gratuit, sans clé, 1 requête par seconde | En place (T29), en attente de l'accord de l'enseignant (#62) |
| IPQS | Email | Liste des fuites | Couvert par XposedOrNot et LeakCheck public | Gratuit | Doublon |
| Catalogue XposedOrNot | aucune | Description de 801 fuites | Moins complet que le catalogue HIBP (1052) | Gratuit | Doublon |

### 1.4 Écartés pour une autre raison

| Service ou méthode | Raison |
| --- | --- |
| Intelligence X | L'offre qui donne les fiches (Identity Portal) coûte 10 000 EUR par an ; l'offre gratuite renvoie des fichiers bruts. |
| HEROIC, Breachsense, DarkOwl, SpyCloud, Constella, Flare, Recorded Future, Webz.io | Surveillance du dark web sur devis, réservée aux organisations. |
| LeakedSource | Vitrine de HEROIC (42 000 fuites annoncées, surtout des dépôts Telegram) ; pas d'API, mots de passe masqués. |
| Have I Been Pwned Pro (infostealers) | 379 USD par mois. |
| IntelBase | Prix et API non publiés. |
| Sites de rançongiciels (ransomware.live, RansomLook) pour une personne | Ils s'interrogent par organisation, pas par email ; ransomware.live est gardé pour l'employeur. |
| Bots Telegram (LeakOSINT et semblables) | Exploitants inconnus, souvent liés à la cybercriminalité ou situés dans des pays sous sanctions ; les données du volontaire leur seraient envoyées et le paiement financerait ces acteurs. |
| Forums et marchés du dark web, téléchargement de fuites | Accès à des sites criminels, recel de données volées, stockage de données de millions de personnes : contraire à D12 et à l'invariant « zéro stockage ». |
| WeLeakInfo, GhostProject, LeakPeek, Scylla, PwnDB | Fermés ou saisis par la justice. |
| Google Dark Web Report, Mozilla Monitor Plus | Arrêtés (janvier 2026 et décembre 2025). |

## 2. Comptes liés à l'email

| Source | Appel | Renvoie | Remplit | Rebonds | Accès | Statut |
| --- | --- | --- | --- | --- | --- | --- |
| Gravatar | `GET https://api.gravatar.com/v3/profiles/{sha256 de l'email}` : Gravatar reçoit l'empreinte, jamais l'email | Nom affiché, photo, lieu, poste et employeur, nom d'utilisateur, comptes vérifiés publics. La bio (texte libre) et les comptes masqués par la personne ne sont pas gardés | A1 A5 C1 E1 F1 F2 | `PSEUDO` `PROFIL` | Gratuit, sans clé | En place |
| Libravatar | `GET https://seccdn.libravatar.org/avatar/{hash}?d=404` | Photo | A5 | aucun | Gratuit | Nouveau |
| GitHub | `GET https://api.github.com/search/commits?q=author-email:{email}` puis `GET https://api.github.com/users/{login}` (3 comptes au plus) | Compte qui a commité avec cet email : nom, photo, email public, ville, employeur, dépôts, pseudo X, site. La bio et les messages de commit ne sont pas gardés ; les comptes fictifs de GitHub (`invalid-email-address`, `ghost`) comptent comme « aucun compte » | A1 A5 B1 C1 E1 E3 F1 F2 F3 | `PSEUDO` `EMAIL` `DOMAINE` | Gratuit ; jeton optionnel (`GITHUB_TOKEN`) : sans jeton, 60 appels par heure et 10 recherches par minute par adresse IP | En place |
| Clés PGP | `GET https://keys.openpgp.org/vks/v1/by-email/{email}` | Nom et autres emails de la clé | A1 B1 | `EMAIL` | Gratuit | Prototype |
| Keybase | `GET https://keybase.io/_/api/1.0/user/lookup.json?…` | Comptes prouvés (GitHub, domaine, réseaux) | F1 F2 F3 | `PSEUDO` `PROFIL` `DOMAINE` | Gratuit | Écarté (T26) : presque abandonné depuis 2020, peu de jeunes y ont un compte ; l'existence du compte reste vérifiée par WhatsMyName |
| Domaine de l'email | Calcul local, puis RDAP (section 8) si ce n'est pas un webmail | Organisation (école, employeur) | E1 D1 | `ORGA` `DOMAINE` | Gratuit | Nouveau |

## 3. Comptes liés au pseudo

### 3.1 Vérification sur une liste de sites

| Source | Appel | Renvoie | Remplit | Rebonds | Accès | Statut |
| --- | --- | --- | --- | --- | --- | --- |
| WhatsMyName (`wmn-data.json`) | Copie figée dans le dépôt (projet archivé le 2026-11-09 ; CC BY-SA 4.0, Micah Hoffman et contributeurs), puis une requête par site sur l'adresse du profil. 569 sites sur 691 : sans sites pour adultes, sans protection anti-robot, sans `POST` (T7) | Compte trouvé, absent ou inconnu (code HTTP et texte de la page, les deux exigés). Arrêt à 20 secondes avec les comptes déjà trouvés (T25). Pour un compte trouvé : son adresse, et le nom affiché (la partie avant la première parenthèse ou le premier séparateur du titre) et la photo `https` si la page les publie (balises `og:title` et `og:image`, ou `author_name` et `thumbnail_url` d'une réponse oEmbed comme celle de TikTok, T10) ; rien d'autre de la page n'est gardé | A1 A5 F2 | aucun (T7) | Gratuit | En place |
| Page de profil (`profile-page`) | Pour un compte confirmé par le visiteur : un `GET` sur l'adresse du profil, 512 Ko au plus, trois redirections au plus suivies à la main. Seulement les domaines de la liste WhatsMyName (un compte de la liste Maigret est lu par la source `maigret`, T15), résolus vers des adresses publiques (sinon le serveur pourrait ouvrir n'importe quelle adresse, T10) | Nom affiché (`og:title`), photo (`og:image`) et bio (`og:description`), dont seuls les adresses `http(s)` et les emails sont gardés, au plus « probable » (une bio cite d'autres personnes) | A1 A5 | `PROFIL` `EMAIL` (T10) | Gratuit | En place |
| Maigret (`maigret/sites.json`) | Service Python du compose, joignable seulement par le site (T15). `POST /search` avec le pseudo : 1876 sites figés (Maigret 0.6.7, sans sites pour adultes, de rencontre ou de jeux d'argent, sans site protégé sauf réseau social vérifié, sans faux positif mesuré, sans adresse d'API ni page de recherche, #114). `POST /profile` avec un compte coché : Maigret vérifie ce seul site, l'adresse reçue n'est jamais ouverte | Comptes trouvés : adresse, nom, photo, lieu ; pour un compte coché, aussi les emails et adresses de la bio (« probable » au plus) | A1 A5 C1 F2 | `PROFIL` `EMAIL` (bio d'un compte coché, T10) | Gratuit (MIT) | En place |

### 3.2 API publiques des plateformes

Quand une plateforme a une API publique, on l'appelle au lieu de lire la page :
la réponse est plus sûre et donne plus de champs.

| Plateforme | Appel | Renvoie | Remplit | Accès | Statut |
| --- | --- | --- | --- | --- | --- |
| GitHub | `GET https://api.github.com/users/{pseudo}` | Nom, ville, employeur, site (pas la bio) | A1 A5 B1 C1 E1 F1 F2 F3 | Gratuit | En place |
| GitLab | `GET https://gitlab.com/api/v4/users?username={pseudo}` | Nom, photo | A1 A5 F2 | Gratuit | Prototype |
| Codeberg | `GET https://codeberg.org/api/v1/users/{pseudo}` | Nom, lieu, site | A1 C1 F2 | Gratuit | Prototype |
| Mastodon | `GET https://mastodon.social/api/v1/accounts/lookup?acct={pseudo}` | Nom, bio, liens, date | A1 F2 | Gratuit | Prototype |
| Bluesky | `GET https://public.api.bsky.app/xrpc/app.bsky.actor.getProfile?actor={pseudo}` | Nom, bio, photo, date | A1 A5 F2 | Gratuit | Prototype |
| Chess.com | `GET https://api.chess.com/pub/player/{pseudo}` | Nom, pays, ville, date d'inscription | A1 C1 F2 G2 | Gratuit | Pas de source dédiée : vérifié par Maigret, qui lit le nom, la photo et la ville dans la réponse de l'API (T27) |
| Lichess | `GET https://lichess.org/api/user/{pseudo}` | Bio, pays, date | F2 G2 | Gratuit | Prototype |
| Minecraft | `GET https://api.mojang.com/users/profiles/minecraft/{pseudo}` | Existence du compte | F2 G2 | Gratuit | Prototype |
| Scratch | `GET https://api.scratch.mit.edu/users/{pseudo}` | Pays, bio, date | F2 G2 | Gratuit | Prototype |
| Speedrun.com | `GET https://www.speedrun.com/api/v1/users?lookup={pseudo}` | Pays, liens vers Twitch et YouTube | F2 G2 | Gratuit | Prototype |
| Hacker News | `GET https://hacker-news.firebaseio.com/v0/user/{pseudo}.json` | Bio, date | F2 | Gratuit | Prototype |
| dev.to | `GET https://dev.to/api/users/by_username?url={pseudo}` | Nom, lieu, bio, liens | A1 C1 F2 | Gratuit | Prototype |
| Docker Hub | `GET https://hub.docker.com/v2/users/{pseudo}` | Nom, lieu, société | A1 C1 E1 F2 | Gratuit | Prototype |
| Discogs | `GET https://api.discogs.com/users/{pseudo}` | Nom, lieu, site | A1 C1 F2 G2 | Gratuit | Prototype |
| Wikipédia | `GET https://fr.wikipedia.org/w/api.php?action=query&list=users&ususers={pseudo}` | Existence, date d'inscription | F2 | Gratuit | Prototype |
| Steam | `GET https://api.steampowered.com/ISteamUser/ResolveVanityURL/v1/?vanityurl={pseudo}` puis `GetPlayerSummaries/v2` | Nom, pays, photo, date, jeux si publics | A1 A5 C1 F2 G2 | Clé gratuite | Nouveau |
| Twitch | `GET https://api.twitch.tv/helix/users?login={pseudo}` | Bio, photo, date de création | A5 F2 G2 | Application gratuite | Nouveau |
| YouTube | `GET https://www.googleapis.com/youtube/v3/channels?forHandle=@{pseudo}&part=snippet` | Nom, description, pays, date | A1 F2 G2 | Clé gratuite, 10 000 unités par jour | Nouveau |

Chaque profil trouvé est lu une deuxième fois pour en tirer les liens vers
d'autres comptes et les autres pseudos (rebonds `PROFIL` et `PSEUDO`).

## 4. Moteurs de recherche

Les grands réseaux (LinkedIn, Instagram, TikTok, Facebook, X) n'ont plus d'API
publique et interdisent le scraping. On les atteint uniquement par un moteur de
recherche : titre et extrait de la page publique.

| Source | Appel | Accès | Statut |
| --- | --- | --- | --- |
| Tavily | `POST https://api.tavily.com/search`, profondeur `basic` (1 crédit), `exact_match`, sans réponse générée ni texte des pages. Email et téléphone (pour un téléphone, une page dont l'extrait contient plus de 5 numéros est un annuaire et est écartée, T25), puis les dorks ci-dessous ; 12 recherches au premier tour, 2 au deuxième (T5, T11, T31), pays `switzerland` | 1000 crédits gratuits par mois sans carte bancaire (`TAVILY_API_KEY`), gratuit pour les étudiants (à demander), puis 0.008 USD par crédit | En place |
| Serper | `POST https://google.serper.dev/search`, en-tête `X-API-KEY`, `gl=ch`, `hl=fr`, 10 résultats (1 crédit). L'email, le téléphone et les dorks du nom et du pseudo ; les listes de sites deviennent des opérateurs `site:` ; un pseudo qui ressemble à un nom de domaine part sans guillemets, refusé sinon par l'offre gratuite (T36) ; 16 recherches par enquête au plus (T33, T34) | 2500 recherches gratuites une seule fois, sans carte bancaire (`SERPER_API_KEY`) ; sans clé, Tavily fait tous les dorks | En place (T33), en attente de l'accord de l'enseignant (#62) |
| Brave Search API | `GET https://api.search.brave.com/res/v1/web/search?q=…`, en-tête `X-Subscription-Token` | 5 USD par 1000 requêtes, 5 USD offerts par mois, carte bancaire exigée | Écarté (T5, T14) : payant |
| Google Custom Search | API JSON | Fermée aux nouveaux clients, arrêt le 2027-01-01 (le mois de la démo) | Écarté |

### Requêtes envoyées

C'est la liste exacte de ce qu'on tape dans le moteur. `{nom}` vaut « Prénom
Nom » entre guillemets.

| Entrée | Requête | Filtre de domaines | Remplit |
| --- | --- | --- | --- |
| Email | `"{email}"` | aucun | I1 I3 |
| Téléphone | Tous les formats du numéro (`+41791234567`, `079 123 45 67`…) reliés par `OR` | aucun | I1 B3 |
| Nom et ville confirmée | `"{nom}" "{C1}"` | aucun | I1 |
| Nom et employeur confirmé | `"{nom}" "{E1}"` | aucun | E1 |
| Nom et école ou organisation confirmée | `"{nom}" "{D1}"` ou `"{nom}" "{ORGA}"` | aucun | D1 |
| Pseudo | `"{pseudo}" site:instagram.com OR site:tiktok.com OR site:facebook.com OR site:strava.com OR site:twitch.tv OR site:youtube.com OR site:reddit.com` (sans cantons : une page de profil les cite rarement, T27) | adresse sur ces sept sites | F2 |
| Pseudo rare | `"{pseudo}"` seul, sans cantons (T34) | pseudo dans l'adresse ou le texte | I1 |
| Nom | `"{nom}" filetype:pdf`, cantons romands ajoutés, avant les autres dorks du nom (T30, T32, T35) | aucun | I3 |
| Nom, nom de famille d'abord | `"{nom} {prénom}"`, cantons romands ajoutés (T34) | aucun | G1, G3 ou I3 selon le site ou le fichier, sinon I1 |
| Nom | `"{nom}" site:linkedin.com/in`, cantons romands ajoutés | adresse sur `linkedin.com` | F2 |
| Nom | `"{nom}"`, sans cantons (T27, T34) | Résultats sportifs : datasport.com, football.ch, swiss-athletics.ch, swiss-ski.ch, swimrankings.net (`include_domains`) | G1 |
| Nom | `"{nom}"`, sans cantons (T34) | Presse suisse : arcinfo.ch, rts.ch, 20min.ch, lenouvelliste.ch, laliberte.ch, tdg.ch, 24heures.ch, lecourrier.ch, rfj.ch, lqj.ch, journaldujura.ch, rtn.ch (`include_domains`) | G3 |
| Nom | `"{nom}" site:instagram.com OR site:tiktok.com OR site:facebook.com`, sans cantons (T34) | adresse sur ces trois sites | F2 |

Une page qui liste les personnes d'un réseau portant ce nom n'est jamais gardée
(T37) : `facebook.com/public/` et `/directory/`, `linkedin.com/pub/dir/`,
`instagram.com/explore/`, `tiktok.com/discover` et `/search`.

Les cantons romands sont `(Neuchâtel OR Vaud OR Genève OR Fribourg OR Valais OR
Jura)`. Un dork qui les contient et ne garde aucune page est relancé une fois
sans eux, s'il reste des recherches. Les dorks avec une valeur confirmée ne
sont jamais relancés. Les dorks du nom ne partent que si le visiteur a saisi
son nom ; le dork du pseudo, seulement s'il a saisi un pseudo.

En place (T5, T6, T11) : l'email, le téléphone et les dorks ci-dessus. Les
opérateurs `site:` et `filetype:` donnent des résultats avec l'API réelle
(essai du 2026-11-27). `include_domains` (presse) n'a encore rien donné pour le
panel : pas encore prouvé. Le filtre sport (T27) trouve des pages de
résultats individuelles (essai du 2026-12-16). Pas encore codés : les
variantes d'initiale du nom et le nom seul sans autre information.

## 5. Annuaires et registres suisses

| Source | Appel | Entrée | Renvoie | Remplit | Rebonds | Accès | Statut |
| --- | --- | --- | --- | --- | --- | --- | --- |
| search.ch | `GET https://search.ch/tel/api/?was=…&key=…&lang=fr&maxnum=3`, plus `privat=1&firma=0` pour un nom. Réponse XML (Atom). Téléphone : une personne, nom du titulaire (A1 ou J1 selon le nom saisi), adresse et ville. Nom : au plus 3 personnes en cartes « à confirmer », sinon le nombre seulement. Une organisation n'est jamais rattachée au visiteur. 4 requêtes par enquête en tout, de l'un ou l'autre type, dans l'ordre de la file (T13) | Téléphone, nom | Nom, adresse, ville | A1 B3 C1 (J1) | aucun | Clé gratuite (`SEARCH_CH_API_KEY`), quota mensuel à confirmer par écrit. Source à citer : « Swisscom Directories AG » | En place |
| Zefix | `https://www.zefix.admin.ch/ZefixPublicREST/api/v1/…` | Nom de personne ou d'entreprise | Entreprises et fonctions inscrites | E2 | `ORGA` | Identifiants à demander | Nouveau |
| FOSC (Feuille officielle du commerce) | `GET https://amtsblattportal.ch/api/v1/publications?…` | Nom | Publications (inscriptions, mutations) | E2 | `ORGA` | Gratuit | Prototype |

## 6. Formation, travaux et publications

| Source | Appel | Renvoie | Remplit | Accès | Statut |
| --- | --- | --- | --- | --- | --- |
| ORCID | `GET https://pub.orcid.org/v3.0/expanded-search/?q=…` | Chercheur, institution, travaux | D1 E1 E3 | Gratuit | Prototype |
| OpenAlex | `GET https://api.openalex.org/authors?search=…` | Auteur, institution, publications | E1 E3 | Clé gratuite (obligatoire depuis février 2026) | Nouveau |
| Wikidata | `GET https://www.wikidata.org/w/api.php?action=wbsearchentities&…` | Personne notable : date de naissance, études, emploi | A2 D1 E1 | Gratuit | Prototype |

## 7. Domaines, archives et IP

| Source | Appel | Entrée | Renvoie | Remplit | Rebonds | Accès | Statut |
| --- | --- | --- | --- | --- | --- | --- | --- |
| RDAP | `GET https://rdap.org/domain/{domaine}` | Domaine | Titulaire (souvent masqué), dates | F3 E1 | `NOM` `EMAIL` | Gratuit | Prototype |
| crt.sh | `GET https://crt.sh/?q={domaine}&output=json` | Domaine | Sous-domaines, certificats | F3 | `DOMAINE` | Gratuit | Nouveau |
| Wayback Machine | `GET https://web.archive.org/cdx/search/cdx?url=…&output=json` | Profil, domaine | Pages archivées, y compris supprimées | I2 | `PROFIL` | Gratuit | Prototype |
| Common Crawl | `GET https://index.commoncrawl.org/{index}-index?url=…&output=json` | Profil, domaine | Pages absentes de la Wayback Machine | I2 | `PROFIL` | Gratuit | Nouveau |
| ip-api.com | `GET http://ip-api.com/json/{ip}` (HTTPS réservé à l'offre payante) | IP trouvée dans une fuite | Pays, ville approximative, fournisseur | H4 C1 | aucun | Gratuit pour un usage non commercial, 45 requêtes par minute ; conditions à relire | Écarté (T14) : les adresses IP venaient des fiches de fuites |

## 8. Téléphone (analyse locale)

| Source | Appel | Renvoie | Remplit | Accès | Statut |
| --- | --- | --- | --- | --- | --- |
| libphonenumber-js | Bibliothèque locale, aucun appel réseau | Pays, type de ligne, opérateur d'origine (pas l'actuel), formats du numéro pour les recherches | B2 | Gratuit | Prototype |

## 9. Entourage

| Source | Appel | Renvoie | Remplit | Statut |
| --- | --- | --- | --- | --- |
| Profils trouvés (GitHub, Bluesky, Mastodon, Chess.com…) | Listes publiques d'abonnés, d'abonnements et d'amis, par l'API de chaque plateforme | Proches identifiables | J1 | Nouveau |
| Fiches de fuites | Champs qui désignent un tiers (contact d'urgence, parent) | Proches | J1 | Écarté (T14) |
| Moteur de recherche | Pages qui citent la personne avec d'autres noms (équipe, liste de membres) | Proches | J1 | Nouveau |

Pour un proche, l'adaptateur garde seulement le nom, le prénom, l'âge et
l'adresse si la source les donne (T1). Les identifiants des proches ne sont
jamais renvoyés dans la boucle d'enquête.

## 10. Choix faits

Choix d'Enzo du 2026-11-16 (D20 à D24 de `sandbox`), repris en T1 avec
XposedOrNot en plus. Depuis T14, les choix payants sont écartés.

| Choix | Décision | Raison |
| --- | --- | --- |
| Fiches de fuites | Écarté (T14). Choix d'avant : LeakCheck Pro, Leak-Lookup (API privée), Snusbase, HackCheck Diamond (D23, D24) | Services payants qui renvoient le contenu des fuites ; l'enseignant demande des sources ouvertes et gratuites. |
| Présence dans les fuites récentes | Écarté (T14). Choix d'avant : Have I Been Pwned Core 1 (D23) | Clé payante. |
| Infostealers et combolists | Hudson Rock (gratuit) ; LeakRadar Enterprise (D24) écarté (T14) | Hudson Rock est gratuit ; LeakRadar est payant et renvoie des mots de passe. |
| Présentation des fuites | Catalogue HIBP | Description et logo de chaque fuite trouvée. |
| Liste des fuites par email, gratuite | XposedOrNot (T1), LeakCheck public (T29) | Gratuits ; LeakCheck cherche aussi par pseudo. |
| Moteur de recherche | Tavily (T5), Serper pour les dorks du nom et du pseudo (T33) ; Brave écarté (T14) | Offres gratuites sans carte bancaire ; Brave exige une carte bancaire. |
| Géolocalisation d'IP | Écarté (T14). Choix d'avant : ip-api.com | Les adresses IP venaient des fiches de fuites, écartées. |
| Intelligence X, Google Custom Search | Écartés | Hors budget ; API fermée le 2027-01-01. Autres sources écartées : section 1.4. |

Aucun service payant n'est souscrit : le budget est de zéro depuis T14
(`BUDGET.md`).

## 11. Labos

Ces services sont appelés par un labo seulement, jamais par l'enquête. Ils ne
reçoivent aucune donnée de la fiche et ne sont pas dans `src/shared/services.ts`
(T22) : le labo annonce lui-même ce qui part.

| Service | Appel | Entrée | Renvoie | Labo | Accès | Statut |
| --- | --- | --- | --- | --- | --- | --- |
| Pwned Passwords | `GET https://api.pwnedpasswords.com/range/{5 caractères}`, en-tête `Add-Padding: true`, depuis le navigateur | Les 5 premiers caractères de l'empreinte SHA-1 d'un mot de passe inventé | Les suffixes d'empreinte qui commencent ainsi et leur nombre d'apparitions dans des fuites ; la comparaison se fait dans le navigateur | `mot-de-passe` | Gratuit, sans clé | En place |

## 12. Siège des services

Sur le globe de l'accueil, un arc part de Neuchâtel vers le siège de chaque
service qui reçoit une information du visiteur (T23). Le lieu est noté dans
`src/shared/services.ts` (`place`). Un service sans lieu sûr n'a pas d'arc : il
reste dans la liste sous le globe et dans le consentement.

Maigret teste 1876 sites. Il a un arc vers le siège de six grands réseaux de
sa liste (`sites`) : ceux gardés dans `maigret/sites.json` après une
vérification réelle (T15). Ces arcs suivent l'état de Maigret.

| Service | Lieu de l'arc | Source |
| --- | --- | --- |
| Gravatar | San Francisco, siège d'Automattic, qui l'exploite | [Automattic, Wikipedia](https://en.wikipedia.org/wiki/Automattic) |
| GitHub | San Francisco | [GitHub, Wikipedia](https://en.wikipedia.org/wiki/GitHub) |
| Hudson Rock | Tel Aviv | [Hudson Rock, Wikipedia](https://en.wikipedia.org/wiki/Hudson_Rock) |
| Tavily | New York | [Insight Partners, levée de fonds de Tavily](https://www.insightpartners.com/ideas/tavily-raises-25-million-to-power-the-internet-of-agents/) |
| search.ch | Zurich, Swisscom Directories AG | [À propos de search.ch](https://search.ch/about.fr.html) |
| XposedOrNot | Pas d'arc : aucune source sûre trouvée. Une copie de sa page LinkedIn indique Chennai (Inde), sans confirmation. | Aucune |
| LeakCheck | Pas d'arc : aucune source sûre trouvée (T29). | Aucune |
| Facebook (Maigret) | Menlo Park, siège de Meta | [Meta Platforms, Wikipedia](https://en.wikipedia.org/wiki/Meta_Platforms) |
| YouTube (Maigret) | San Bruno | [YouTube, Wikipedia](https://en.wikipedia.org/wiki/YouTube) |
| Twitter (Maigret) | Bastrop (Texas), siège de X Corp. depuis 2024 | [X Corp., Wikipedia](https://en.wikipedia.org/wiki/X_Corp.) |
| Pinterest (Maigret) | San Francisco | [Pinterest, Wikipedia](https://en.wikipedia.org/wiki/Pinterest) |
| Snapchat (Maigret) | Santa Monica, siège de Snap Inc. | [Snap Inc., Wikipedia](https://en.wikipedia.org/wiki/Snap_Inc.) |
| Telegram (Maigret) | Dubaï | [Page de presse de Telegram](https://telegram.org/press) |
| TikTok (Maigret) | Pas d'arc : pas de siège unique (Los Angeles et Singapour) | Aucune |
| WhatsMyName, autres sites de Maigret, pages des comptes trouvés | Pas d'arc : des centaines de sites, dans de nombreux pays | Aucune |
