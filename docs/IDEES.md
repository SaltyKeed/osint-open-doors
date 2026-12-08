# Idées d'amélioration

Ce fichier garde les idées pour plus tard. Elles ne sont pas décidées : elles
seront reprises une fois qu'une première version fonctionne. Une idée retenue
devient une décision numérotée dans `DECISIONS.md` et est retirée d'ici.

## I1. Moteur d'enquête avec rebond

Date : 2026-11-11

### Principe

Aujourd'hui, chaque source est interrogée avec les données saisies par le
visiteur. Une vraie enquête OSINT va plus loin : une information trouvée sert
de point de départ pour une nouvelle recherche (« rebond » ou « pivoting »).

Exemple : l'email mène à un compte GitHub, le compte GitHub donne un pseudo, le
pseudo mène à d'autres profils, un profil indique une ville, la ville permet de
retrouver l'adresse dans l'annuaire.

Le but pédagogique est de montrer que des informations isolées et anodines
permettent, une fois assemblées, d'en apprendre beaucoup sur une personne.

### Étapes

1. Collecter : interroger toutes les sources disponibles pour chaque donnée
   connue.
2. Rebondir : chaque nouvelle donnée trouvée (pseudo, domaine, ville…) devient
   une nouvelle recherche.
3. Vérifier : calculer pour chaque résultat un niveau de confiance (la donnée
   concerne-t-elle bien le visiteur ?).

### Limites du rebond

- Profondeur limitée (par exemple 2 ou 3 rebonds).
- Budget de requêtes par visiteur, pour rester dans les quotas gratuits.
- Temps maximum. Les résultats s'affichent au fur et à mesure.
- Le rebond part uniquement des données du visiteur.

### Sources envisagées

| Catégorie | Sources | Accès |
| --- | --- | --- |
| Moteurs de recherche | Tavily : donnée exacte, plusieurs formats de téléphone, filtres par site et par type de fichier | Clé gratuite |
| Pseudos et réseaux sociaux | Liste WhatsMyName (comptes trouvés, avec nom affiché et photo) | Gratuit |
| Code | GitHub, GitLab (commits, profils) | Gratuit |
| Identité technique | Gravatar, serveurs de clés PGP, domaine de l'email (RDAP) | Gratuit |
| Archives du web | Wayback Machine (pages supprimées) | Gratuit |
| Annuaires et registres | search.ch, Zefix, Feuille officielle suisse du commerce | Gratuit |
| Presse, sport, associations | Recherche ciblée (presse locale, résultats sportifs) | Via Tavily |
| Publications | ORCID, Wikidata | Gratuit |
| Fuites | XposedOrNot, Hudson Rock ; services payants écartés (T14) | Gratuit |

Ajout possible au formulaire : un champ « pseudo » optionnel, car le pseudo est
souvent la donnée qui mène au plus grand nombre de profils.

### Vérification par niveaux de confiance

Chaque résultat est relié au visiteur par des preuves :

| Preuve | Force |
| --- | --- |
| Email ou téléphone identique (après normalisation) | Forte |
| Même photo de profil (comparaison d'empreinte d'image) | Forte |
| Même pseudo, avec une autre preuve | Moyenne |
| Même ville, même année de naissance | Faible |
| Nom seul | Très faible (probablement un homonyme) |

Niveaux affichés :

- Confirmé : au moins une preuve forte.
- Probable : plusieurs preuves moyennes qui se recoupent.
- Incertain : nom seul.

L'écran explique pour chaque résultat pourquoi il est rattaché au visiteur
(« trouvé grâce au pseudo, confirmé par la photo de profil »).

Ce calcul serait de la logique pure (`src/server/domain/`), testable avec
Vitest.

### Protections à prévoir

- Preuve que les données appartiennent au visiteur : un code envoyé à l'email
  saisi, à taper sur le poste, avant la recherche approfondie. Une case à
  cocher ne suffit plus à ce niveau.
- La règle anti-homonymes reste valable : seuls les résultats « Confirmé »
  sont détaillés. Les autres affichent uniquement des métadonnées sans donnée
  de tiers. Tout assouplissement de cette règle demande une décision avec
  l'enseignant.
- Chaque nouvelle source reçoit la saisie du visiteur : le texte de
  consentement doit la mentionner.

### Pistes écartées

| Piste | Raison |
| --- | --- |
| Énumération de comptes (holehe, GHunt) | Détourne les fonctions « mot de passe oublié » ou des API internes, contraire aux conditions d'utilisation des sites. |
| Présence sur WhatsApp, Telegram, Truecaller | Nécessite de synchroniser des contacts, interdit par ces services. |
| Scraping direct de Google ou des réseaux sociaux | Interdit par leurs conditions d'utilisation ; passer par une API de recherche. |

## I2. Améliorations de la CI

Date : 2026-11-11, mis à jour le 2026-11-12

### Principe

Dependabot, `dependency-review-action` et CodeQL sont retenus
([DECISIONS.md, D17](DECISIONS.md#d17-outils-devsecops)). Les outils suivants
deviennent utiles plus tard, quand le projet aura une image Docker et une
interface.

### Outils envisagés

| Outil | Rôle | Utile à partir de |
| --- | --- | --- |
| Trivy | Cherche les vulnérabilités connues dans l'image Docker (paquets du système et dépendances npm) et les erreurs de configuration du `Dockerfile` et de `compose.yaml`. | Premier build de l'image dans la CI (D11). |
| hadolint | Vérifie les bonnes pratiques du `Dockerfile` : utilisateur non-root, versions épinglées, couches. | Premier `Dockerfile`. |
| OWASP ZAP | Teste l'application qui tourne (DAST) : en-têtes de sécurité, réponses qui exposent des informations. | Première version de l'interface et de la route de recherche. |
| zizmor | Cherche les erreurs de sécurité dans les workflows GitHub Actions (permissions, injections). | Quand les workflows se multiplient. |

### Points à trancher

- Si une alerte bloque la fusion de la pull request ou est seulement affichée.
  Trivy peut par exemple bloquer uniquement les vulnérabilités critiques et
  élevées.
- Le déclenchement de ZAP : à chaque pull request ou une fois par semaine.

## I3. Clés passées au conteneur sans variable d'environnement

Date : 2026-12-04

### Constat

Les clés d'API ne sont pas dans les images : `compose.yaml` les passe au
conteneur du site au démarrage, comme variables d'environnement lues dans
`.env.local` (`ARCHITECTURE.md`, section 6). Une variable d'environnement est
lisible par toute personne qui a accès à Docker sur le poste
(`docker inspect`, `docker compose config`).

### Pistes

| Option | Avantages | Inconvénients |
| --- | --- | --- |
| Secrets de Docker compose : chaque clé est un fichier monté dans `/run/secrets/`, lu par `src/server/env.ts` | La clé n'apparaît plus dans `docker inspect` ; mécanisme standard de compose | `env.ts` lit des fichiers en plus de `process.env` ; les fichiers des clés restent sur le poste |
| Garder les variables d'environnement (situation actuelle) | Rien à changer | `docker inspect` montre les clés à qui a accès à Docker |

Mise à jour du 2026-12-08 : `.env.local` doit aussi être copié à la main sur
chaque PC. Les options pour livrer les clés sans copie (fichier chiffré avec
SOPS et age, coffre, pipeline) sont comparées dans
[DEVSECOPS.md, section 7](DEVSECOPS.md#piste--déploiement-des-clés-aux-pc-du-stand).

### Points à trancher

- Qui a accès à Docker sur le PC du stand (compte de l'élève, compte
  administrateur).
- Si les clés gratuites actuelles (Tavily, search.ch) justifient le
  changement. Aucune clé payante n'est prévue (T14).
