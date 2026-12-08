# CI/CD et sécurité (DevSecOps)

Ce document décrit les contrôles automatiques du dépôt, les outils utilisés et
les règles à respecter quand on modifie un workflow. Il décrit l'état actuel.
Les choix sont expliqués dans
[DECISIONS.md, D13](DECISIONS.md#d13-ci-de-vérification),
[D14](DECISIONS.md#d14-protection-de-main-et-relecture) et
[D17](DECISIONS.md#d17-outils-devsecops).

## 1. Vue d'ensemble

```text
branche de travail
      |
      | git push, pull request vers main
      v
GitHub Actions          ci.yml    -> gitleaks-scan          (obligatoire)
                        app.yml   -> app-checks             (obligatoire)
                        docker.yml -> docker-checks         (images du compose)
                        docs.yml  -> markdownlint, link check (si docs/ change)
                        codeql.yml -> codeql, puis CodeQL    (obligatoire)
                        dependency-review.yml -> dependency-review (pull request)
      |
      v
ruleset main-branch     checks obligatoires verts, 1 approbation,
                        branche à jour, conversations résolues
      |
      v
fusion dans main        les mêmes workflows tournent encore sur main

Dependabot (chaque lundi) -> ouvre des pull requests de mise à jour,
                             qui passent par le même chemin
```

Il n'y a pas encore de déploiement (CD) : l'application est lancée sur le PC de
l'école avec `docker compose up --build`. La CI construit les deux images du
compose à chaque pull request, sans les publier. La publication sur GitHub
Container Registry sera décidée après le test depuis le réseau de l'école
(#67) : elle n'est utile que si le PC du stand ne peut pas construire les
images lui-même ([D11](DECISIONS.md#d11-cicd-et-stockage-de-limage)).

## 2. Workflows

| Fichier | Job | Contrôle | Déclenchement | Obligatoire |
| --- | --- | --- | --- | --- |
| `.github/workflows/ci.yml` | `gitleaks-scan` | Secrets dans tout l'historique Git | Chaque pull request, chaque push sur `main` | Oui |
| `.github/workflows/app.yml` | `app-checks` | `npm ci`, lint, typage, tests Vitest, build Next.js | Idem | Oui |
| `.github/workflows/docker.yml` | `docker-checks` | Tests Python du service Maigret (`unittest`), puis `docker compose build` : les images du site et de Maigret se construisent | Chaque pull request, chaque push sur `main` | Non, à rendre obligatoire après un premier échec volontaire |
| `.github/workflows/docs.yml` | `markdownlint` | Structure des fichiers Markdown de `docs/` | Pull request ou push sur `main` qui modifie `docs/` | Non |
| `.github/workflows/docs.yml` | `link check` | Liens et ancres des fichiers de `docs/` (lychee) | Idem | Non |
| `.github/workflows/codeql.yml` | `codeql` | Analyse statique du code TypeScript et JavaScript | Chaque pull request, chaque push sur `main`, chaque lundi | Non : le job reste vert même s'il trouve une faille |
| (créé par Code scanning) | `CodeQL` | Rouge si la pull request ajoute une alerte de sécurité `high` ou plus | Après le job `codeql` | Oui |
| `.github/workflows/dependency-review.yml` | `dependency-review` | Échoue si la pull request ajoute une dépendance avec une faille de gravité haute ou critique | Chaque pull request | Non, à rendre obligatoire après un premier échec volontaire |

Le nom affiché du check est la clé `name` du job. Sans `name`, c'est
l'identifiant du job. Le ruleset attend ce nom exact : renommer un job
obligatoire sans changer le ruleset bloque toutes les pull requests.

## 3. Outils

### Familles de contrôles

Chaque famille cherche un type de risque différent. Aucun outil ne les couvre
toutes.

| Famille | Ce qui est analysé | Question posée | Chez nous |
| --- | --- | --- | --- |
| Secrets | L'historique Git | Une clé ou un mot de passe a-t-il été commité ? | gitleaks, secret scanning de GitHub |
| SCA (Software Composition Analysis) | Les dépendances (paquets npm, actions) | Un paquet utilisé a-t-il une faille connue ? | Dependabot, `dependency-review-action` |
| SAST (Static Application Security Testing) | Notre code source, sans le lancer | Notre code contient-il une injection, une SSRF ? | CodeQL |
| DAST (Dynamic Application Security Testing) | L'application qui tourne | Que voit un attaquant qui envoie des requêtes ? | OWASP ZAP, plus tard |
| Conteneur | L'image Docker et le `Dockerfile` | L'image contient-elle des paquets vulnérables ou une mauvaise configuration ? | Trivy, hadolint, plus tard |

### Outils en place

| Outil | Famille | Rôle | Où il est configuré |
| --- | --- | --- | --- |
| gitleaks | Secrets | Cherche des clés API et mots de passe dans chaque commit de l'historique. | `ci.yml` |
| Secret scanning de GitHub | Secrets | Bloque un push qui contient une clé d'un format connu (push protection). | Settings, Advanced Security |
| ESLint, TypeScript, Vitest, build | Qualité | Détectent le code invalide, les erreurs de type et les régressions. Le build détecte un module `server-only` importé par le navigateur. | `app.yml`, `package.json` |
| Dependabot alerts | SCA | Signale une dépendance npm ou une action qui a une faille connue (CVE). | Settings, Advanced Security |
| Dependabot security updates | SCA | Ouvre une pull request qui corrige la faille signalée. | Settings, Advanced Security |
| Dependabot version updates | SCA | Ouvre chaque semaine des pull requests pour les nouvelles versions. | `.github/dependabot.yml` |
| `dependency-review-action` | SCA | Compare les dépendances de la pull request avec celles de `main` et échoue si une dépendance ajoutée a une faille de gravité `high` ou `critical`. | `dependency-review.yml` |
| CodeQL | SAST | Analyse notre code (injection, SSRF, donnée non validée). Les alertes sont dans Security, Code scanning. | `codeql.yml` |
| markdownlint, lychee | Documentation | Structure et liens de `docs/`. | `docs.yml`, `docs/.markdownlint.jsonc` |

### Réglages de Dependabot

`.github/dependabot.yml` surveille trois écosystèmes : `npm` (`package.json`),
`github-actions` (les workflows de `.github/workflows/`) et `docker` (les
images de base de `Dockerfile` et de `maigret/Dockerfile`, T15). Il ne
surveille pas `pip` : `maigret/requirements.txt` ne contient que Maigret, mis à
jour à la main, car une nouvelle version change ses sites et demande de
refaire `maigret/sites.json`.

| Réglage | Valeur | Raison |
| --- | --- | --- |
| Fréquence | Chaque lundi à 08:00, heure de Zurich | Une seule vague de pull requests par semaine, à traiter en début de semaine. |
| `cooldown` | 7 jours | Une version de paquet piratée est en général retirée en quelques jours. Attendre évite de l'installer. Les mises à jour de sécurité ne sont pas retardées. |
| Groupes npm | Mises à jour minor et patch regroupées | Une pull request par semaine pour les petites mises à jour. Chaque version majeure a sa propre pull request, car elle peut casser le code. |
| Groupe actions | Toutes les actions ensemble | Une seule pull request pour les workflows. |
| Messages de commit | `chore(deps):`, `chore(deps-dev):`, `chore(docker):`, `ci:` | Conventional Commits, comme les autres commits. |
| Version majeure ignorée | `@types/node` | Les types doivent suivre la version de Node.js du projet (D16), pas la dernière. |
| Images Docker : correctifs seulement | Versions majeures et mineures ignorées pour `node` et `python` | Une nouvelle version de Node.js ou de Python se change à la main, après une vraie recherche dans le compose : la CI construit les images mais ne vérifie pas que Maigret tourne sur la nouvelle version. Node.js reste sur la version LTS (D7). Dependabot a proposé Node.js 25 (sans support long) et Python 3.15, pull requests #116 et #117 fermées. |
| Version majeure ignorée | `eslint` | `eslint-config-next` 16 utilise des plugins (react, jsx-a11y, import) qui n'acceptent que ESLint 9. |
| Version majeure ignorée | `typescript` | `typescript-eslint` TypeScript 7 casse le lint, pour la petite ampleur de ce projet deux migrations de TS 6 puis  7 ne sont pas nécessaires, TS 7 augmente la vitesse de compilation, ce qui ne sera pas un problème dans ce projet |

Pour une action, Dependabot remplace le SHA épinglé et met à jour le
commentaire de version (`# v7.0.1`).

## 4. Règles des workflows

Ces règles s'appliquent à tout nouveau workflow ou à toute modification.

- **Actions épinglées par SHA.** `uses: actions/checkout@<SHA> # v7.0.1`. Un
  tag comme `v7` peut être déplacé vers un autre code ; un SHA ne change pas.
  Le réglage du dépôt refuse les actions non épinglées.
- **Permissions minimales.** Chaque workflow déclare `permissions`, en
  lecture seule par défaut. Seul `ci.yml` peut écrire des commentaires de pull
  request, pour gitleaks. Seul `codeql.yml` peut écrire des résultats
  d'analyse (`security-events: write`).
- **`persist-credentials: false`** sur `actions/checkout` quand le job ne
  pousse rien : le jeton GitHub ne reste pas sur la machine, et un script lancé
  par `npm ci` ne peut pas le lire.
- **Pas de filtre `paths` sur un check obligatoire.** Un check qui ne se lance
  pas reste en attente et bloque la fusion. `docs.yml` a un filtre et n'est
  donc pas obligatoire.
- **`npm ci` et non `npm install`.** La CI installe exactement les versions de
  `package-lock.json`.
- **Même version de Node.js partout** : 24 dans `setup-node`, sur les postes
  et dans l'image Docker (D16).
- **Les images sont construites, jamais publiées par la CI.** `docker-checks`
  n'a que `contents: read` et ne se connecte à aucun registre. Le fichier
  `.env.local` n'existe pas dans la CI : le compose le déclare optionnel, et
  `.dockerignore` l'exclut de toute façon des images.
- **Un check doit avoir échoué une fois.** Avant de rendre un check
  obligatoire, on vérifie qu'il passe au rouge sur une erreur volontaire.
- **Aucun secret dans un workflow.** Une clé API future sera un secret GitHub
  (Settings, Secrets and variables), jamais écrite dans un fichier.

## 5. Réglages GitHub

### Ruleset de la branche `main`

Le ruleset `main-branch` (Settings, Rules) s'applique à la branche par défaut.

| Règle | Réglage |
| --- | --- |
| Suppression de la branche | Interdite |
| Force push | Interdit |
| Pull request obligatoire | 1 approbation ; approbation annulée par un nouveau commit ; conversations résolues avant la fusion |
| Méthodes de fusion | Merge et squash |
| Checks obligatoires | `gitleaks-scan`, `app-checks`, `CodeQL`, branche à jour avec `main` |
| Contournement | Rôle Repository admin (responsable du dépôt), toujours autorisé |

`dependency-review` sera ajouté aux checks obligatoires après un premier échec
volontaire (section 4). Il bloque les failles `high` et `critical` : une faille
moins grave reste signalée par Dependabot sans arrêter le travail.

Le check obligatoire est `CodeQL`, créé par Code scanning, et non le job
`codeql` du workflow. Le job reste vert tant que l'analyse se termine, même
s'il trouve une faille. `CodeQL` passe au rouge quand la pull request ajoute
une alerte de sécurité `high` ou plus. En cas de fausse alerte, on la ferme
dans Security, Code scanning avec la raison, puis le check repasse au vert.

### Preuve de fonctionnement

Test du 2026-11-17, pull request
[#56](https://github.com/SaltyKeed/osint-open-doors/pull/56), jamais fusionnée.

| Étape | Résultat |
| --- | --- |
| Faille volontaire | Route `src/app/api/codeql-proof/route.ts` qui écrit le paramètre `name` de l'URL dans du HTML sans l'échapper (XSS réfléchie) |
| Job `codeql` | Vert : l'analyse s'est terminée |
| Alerte | Alerte n° 1 de Code scanning (visible seulement avec un accès en écriture), règle `js/reflected-xss`, gravité `high`, ligne 5 de la route |
| Check `CodeQL` | Rouge : « 1 new alert including 1 high severity security vulnerability » |
| Autres checks | `gitleaks-scan`, `app-checks` et `dependency-review` verts : seul CodeQL a détecté la faille |
| Fusion | Bloquée par le ruleset (état `BLOCKED`) |

Le responsable du dépôt peut contourner le ruleset. Le blocage s'applique
donc aux pull requests d'Enzo et de Dependabot.

### Autres réglages du dépôt

| Menu | Réglage |
| --- | --- |
| General, Pull Requests | Suppression automatique de la branche après la fusion |
| Advanced Security | Secret scanning et push protection ; Dependabot alerts et security updates |
| Actions, General | Jeton des workflows en lecture seule ; les workflows ne peuvent pas approuver de pull request ; actions épinglées par SHA obligatoires ; approbation requise pour les workflows des contributeurs externes |

## 6. Traiter une alerte

Tiago, responsable du dépôt, traite les alertes et relit les pull requests de
Dependabot.

- **Pull request de Dependabot.** Elle passe par les mêmes checks qu'une
  autre pull request. Si `app-checks` est vert, lire le changelog pour une
  version majeure, puis approuver et fusionner. Si un check est rouge, la
  mise à jour casse quelque chose : corriger dans la même branche ou fermer la
  pull request avec un commentaire.
- **Alerte Dependabot sans correctif.** Vérifier si le code vulnérable est
  utilisé par le projet. Sinon, fermer l'alerte avec la raison. Exemple : la
  faille de `minimatch` corrigée par un `overrides` dans `package.json`.
- **Secret trouvé par gitleaks.** Considérer le secret comme connu de tous :
  le révoquer chez le fournisseur, puis le retirer du code. Le supprimer du
  dernier commit ne suffit pas, il reste dans l'historique. Un faux positif
  s'exclut dans un fichier `.gitleaksignore` avec l'empreinte donnée par
  gitleaks, une ligne par trouvaille, jamais un fichier entier. Exemple du
  2026-12-04 : la clé publique de Disqus que le projet Maigret écrit dans son
  `data.json` est arrivée dans `maigret/sites.json` (commit `79c957a`).
  `maigret/build_sites.py` retire maintenant les sites dont l'adresse contient
  une clé, et seule l'empreinte de ce commit est dans `.gitleaksignore`.
- **Alerte CodeQL.** Lire l'alerte dans Security, Code scanning : elle montre
  le chemin de la donnée dans le code. Corriger dans une branche `fix/…`. Un
  faux positif se ferme dans l'alerte avec la raison (« False positive » ou
  « Used in tests »).
- **Échec de `dependency-review`.** La pull request ajoute un paquet avec une
  faille haute ou critique. Choisir une version corrigée ou un autre paquet avant de
  fusionner.

## 7. Prévu

| Outil | Famille | Rôle | Statut |
| --- | --- | --- | --- |
| Trivy, hadolint | Conteneur | Failles de l'image Docker, erreurs du `Dockerfile`. | Avec Docker ([IDEES.md, I2](IDEES.md#i2-améliorations-de-la-ci)) |
| OWASP ZAP | DAST | Teste l'application qui tourne : en-têtes HTTP, réponses. | Avec l'interface (I2) |

### Piste : Déploiement des clés aux PC du stand

Pas encore décidé ni prévu avant les portes ouvertes. Cette piste est gardée
pour le rapport du projet, comme amélioration possible du déploiement
([IDEES.md, I3](IDEES.md#i3-clés-passées-au-conteneur-sans-variable-denvironnement)).

#### Constat

Les clés d'API (Tavily, search.ch, GitHub) sont dans `.env.local`, qui doit
être copié à la main sur chaque PC qui lance l'application. Un PC sans ce
fichier fait une enquête sans les sources à clé, sans le signaler autrement
que par leur absence (essai du 2026-12-08 sur le PC de l'école). Personne ne
sait quels PC ont les clés, une clé changée doit être recopiée partout, et
`compose.yaml` les passe comme variables d'environnement, visibles avec
`docker inspect` par toute personne qui a accès à Docker sur le poste.

#### Pratique en entreprise

Les clés ne sont jamais copiées ni saisies à la main. Trois éléments
travaillent ensemble :

1. Un coffre central (Vault, Azure Key Vault, Bitwarden Secrets Manager…) :
   seule source des clés, accès tracé, une clé changée à un seul endroit.
2. Une identité par machine (identité gérée du cloud, compte de machine Active
   Directory, jeton de machine), en lecture seule et révocable.
3. Une livraison automatique (pipeline de déploiement ou script de
   démarrage), qui écrit les clés en secrets de compose, lisibles seulement
   par le service.

Il reste toujours un premier secret, celui qui ouvre le coffre (« secret
zéro ») : en entreprise, la plateforme (cloud, Active Directory) le fournit.
Sans plateforme, il est déposé une fois sur chaque machine.

#### Options

| Option | Avantages | Inconvénients |
| --- | --- | --- |
| Fichier chiffré dans le dépôt, avec SOPS et une clé age par PC (piste privilégiée) | Le dépôt reste la seule source ; chaque changement de clé est un commit ; aucun service externe à faire ouvrir sur le réseau de l'école ; gratuit | Une clé age à poser une fois sur chaque PC ; retirer un PC demande de chiffrer à nouveau et de changer les clés d'API |
| Bitwarden Secrets Manager, un compte machine par PC | Coffre central, accès tracé, révocation immédiate ; 3 comptes machine gratuits | Un jeton par PC à protéger ; le réseau de l'école doit laisser passer Bitwarden |
| Runner GitHub Actions sur chaque PC, avec les secrets du dépôt | Vrai pipeline de déploiement | Déconseillé par GitHub sur un dépôt public : une pull request venue d'un fork peut exécuter du code sur le PC |
| Dépôt des clés par le service informatique (Intune, GPO) | Standard sur un parc de PC Windows | Dépend de l'école |
| Secrets de compose en fichier (`file:`) | Clés absentes de `docker inspect` | Un fichier de clés reste à copier sur chaque PC |
| Clés dans l'image Docker | Rien à copier | Exclu : toute personne qui a l'image a les clés |

#### Piste privilégiée : SOPS et age

- Le dépôt contient `secrets.enc.env`. SOPS chiffre seulement les valeurs :
  les noms restent lisibles (`TAVILY_API_KEY=ENC[AES256_GCM,…]`) et une pull
  request montre quelle clé a changé.
- Chaque PC a sa propre clé age, tirée au hasard. Le fichier `.sops.yaml` liste
  les clés publiques des PC autorisés ; SOPS chiffre pour chacune.
- `scripts/kiosk.ps1` déchiffre le fichier en mémoire (`sops -d`) et passe les
  clés à compose comme secrets de source `environment` : elles sont montées
  dans `/run/secrets/`, jamais écrites en clair sur le disque, et absentes de
  `docker inspect`.
- `src/server/env.ts` lit `/run/secrets/` quand le dossier existe, sinon
  `process.env` : `npm run dev` avec `.env.local` reste possible.

Points d'attention, parce que le dépôt est public :

- Le fichier chiffré reste visible pour toujours dans l'historique. Il est
  chiffré pour des clés age, jamais avec un mot de passe, qui pourrait être
  deviné hors ligne.
- Une clé age qui fuit ouvre aussi les anciennes versions du fichier : il faut
  alors changer les clés d'API elles-mêmes, pas seulement la clé age.

## 8. Références

### GitHub

- [Référence des options Dependabot](https://docs.github.com/en/code-security/reference/supply-chain-security/dependabot-options-reference) :
  `groups`, `ignore`, `cooldown`, `commit-message`.
- [Configurer les mises à jour de version Dependabot](https://docs.github.com/fr/code-security/how-tos/secure-your-supply-chain/secure-your-dependencies/configure-version-updates).
- [Syntaxe des workflows GitHub Actions](https://docs.github.com/en/actions/reference/workflows-and-actions/workflow-syntax).
- [Utilisation sécurisée de GitHub Actions](https://docs.github.com/en/actions/reference/security/secure-use) :
  épinglage par SHA, permissions, secrets.
- [Rulesets](https://docs.github.com/en/repositories/configuring-branches-and-merges-in-your-repository/managing-rulesets/about-rulesets).
- [Secret scanning](https://docs.github.com/en/code-security/secret-scanning/introduction/about-secret-scanning).
- [CodeQL](https://docs.github.com/en/code-security/code-scanning/introduction-to-code-scanning/about-code-scanning-with-codeql).

### Outils et actions

- [gitleaks](https://github.com/gitleaks/gitleaks)
- [actions/checkout](https://github.com/actions/checkout) : option
  `persist-credentials`.
- [actions/setup-node](https://github.com/actions/setup-node) : option `cache`.
- [actions/dependency-review-action](https://github.com/actions/dependency-review-action)
- [npm ci](https://docs.npmjs.com/cli/commands/npm-ci)
- [markdownlint](https://github.com/DavidAnson/markdownlint) et
  [lychee](https://github.com/lycheeverse/lychee)
- [Trivy](https://trivy.dev/), [hadolint](https://github.com/hadolint/hadolint)
  et [OWASP ZAP](https://www.zaproxy.org/)

### Pratiques

- [Docker : secrets de compose](https://docs.docker.com/compose/how-tos/use-secrets/)
  et [source `environment`](https://docs.docker.com/reference/compose-file/secrets/).
- [OWASP Secrets Management Cheat Sheet](https://cheatsheetseries.owasp.org/cheatsheets/Secrets_Management_Cheat_Sheet.html).
- [SOPS](https://getsops.io/) et [age](https://github.com/FiloSottile/age).
- [Bitwarden Secrets Manager, offres](https://bitwarden.com/help/secrets-manager-plans/).
- [OWASP DevSecOps Guideline](https://owasp.org/www-project-devsecops-guideline/) :
  familles de contrôles dans un pipeline.
- [Conventional Commits](https://www.conventionalcommits.org/fr/v1.0.0/) :
  format des messages de commit.
