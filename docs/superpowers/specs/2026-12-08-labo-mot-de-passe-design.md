# Labo « Forge ton mot de passe » : conception

Date : 2026-12-08. Issue #102. Règles des labos :
[guide 07](../../guide/07-creer-un-labo.md), décision T19.

## But

Le stand forme les visiteurs à leurs mots de passe (T19). La fiche renvoie déjà
vers ce labo quand une fuite contient des mots de passe
(`src/shared/summary.ts`, `lab: "mot-de-passe"`). En 3 à 5 minutes, le visiteur
voit qu'un mot de passe « compliqué » comme `Marie2008!` tombe vite, et qu'une
phrase de plusieurs mots tient beaucoup plus longtemps.

Idée à retenir, affichée à la fin : **une phrase longue bat un mot compliqué.**

## Parcours

```text
┌ Forge ton mot de passe ──────────────── étape 1/2 ┐
│ ! Invente-le. Ne tape jamais un vrai mot de passe. │
│ [ Marie2008!            ] (oeil)                    │
│ Temps pour le casser : 3 secondes                   │
│ Pourquoi : prénom + année + « ! » à la fin          │
│ [ Est-il dans une fuite ? ] → vu 1 245 fois         │
│                                      [ Suivant → ]  │
└─────────────────────────────────────────────────────┘
┌ Ta phrase de passe ───────────────────── étape 2/2 ┐
│ Écris une phrase d'au moins 4 mots, à toi.         │
│ [ ma tortue mange des pneus ]                      │
│ Temps : 3 000 siècles   (avant : 3 secondes)       │
│ [ Est-elle dans une fuite ? ] → jamais vue         │
└────────────────────────────────────────────────────┘
  À retenir : une phrase longue bat un mot compliqué.
```

1. **Étape 1, le mot de passe inventé.** La consigne « invente-le » est
   affichée avant le champ. Pendant la frappe : temps pour le casser et raisons
   (avertissement et conseils du moteur, en français).
2. **Étape 2, la phrase de passe.** Le visiteur écrit sa propre phrase (choix
   d'Enzo). Le temps est comparé à celui de l'étape 1. Une phrase prévisible
   reçoit le conseil d'ajouter un mot sans rapport.
3. **Fin.** L'idée à retenir.

À chaque étape, un bouton vérifie la saisie dans Pwned Passwords et affiche le
nombre de fois où elle a été vue dans des fuites, ou « jamais vue ».

## Décisions

| Sujet | Choix | Par |
| --- | --- | --- |
| Mesure de la solidité | Un moteur existant, nous faisons l'interface : zxcvbn-ts (`@zxcvbn-ts/core`, `language-common`, `language-fr`, `language-en`), calculé dans le navigateur | Enzo |
| Phrase de passe | Écrite par le visiteur, pas tirée au hasard | Enzo |
| Vérification des fuites | Sur clic, jamais pendant la frappe : le visiteur voit quand quelque chose part, un appel par clic | Proposé, validé |
| Temps affiché | Un seul scénario, celui du testeur de Bitwarden : base volée d'un site moderne, 10 000 essais par seconde (`offlineSlowHashingXPerSecond`) | Enzo, 2026-12-08, après l'essai de `$l0WN!igg@` (T22) |
| Champ | Masqué, avec un bouton œil, `autoComplete="off"` | Proposé, validé |
| Calcul de l'empreinte | `crypto.subtle` dans le navigateur : la borne ouvre le site sur `127.0.0.1` (contexte sécurisé, kiosque de T21) | Proposé, validé |

## Approches comparées

| Approche | Raison |
| --- | --- |
| **Moteur zxcvbn-ts dans le navigateur, interface à nous (retenu)** | Reconnaît prénoms, dates, claviers et remplacements comme `a` vers `@`, et explique pourquoi ; rien ne quitte le poste. Coût : une dépendance d'environ 1 Mo avec les dictionnaires, chargée seulement sur ce labo. |
| Site ou API externe qui mesure la solidité | Il reçoit le mot de passe en clair : contraire à la règle des labos (seuls 5 caractères de l'empreinte partent). Les testeurs sérieux (Bitwarden, Dropbox) calculent dans le navigateur avec zxcvbn. |
| Calcul maison (longueur × types de caractères) | `P@ssw0rd2008!` paraîtrait solide : l'inverse du message. |
| Phrase tirée au hasard dans une liste de mots | Écartée par Enzo au profit d'une phrase écrite par le visiteur. |

## Contraintes

- Règles du guide 07 : autonome, aucune donnée de la fiche, zéro stockage,
  aucun log, 3 à 5 minutes, utilisable au clavier, logique dans un fichier
  séparé et testée.
- Pwned Passwords (`GET https://api.pwnedpasswords.com/range/{5 caractères}`,
  gratuit, sans clé) : seuls les 5 premiers caractères hexadécimaux du SHA-1
  partent ; la comparaison du reste se fait dans le navigateur. En-tête
  `Add-Padding: true` pour que la taille de la réponse ne révèle rien. Si le
  service ne répond pas, le labo le dit et continue.
- Pwned Passwords n'entre **pas** dans `src/shared/services.ts` : cette liste
  est celle des services de la fiche, affichée avant son consentement, et un
  test l'aligne sur les sources de l'enquête. Le labo annonce lui-même ce qui
  part, à côté du bouton. Le service est ajouté à `docs/SOURCES.md`.
- La nouvelle dépendance est décidée dans `docs/DECISIONS.md` (T22).
- Entrée dans `LABOS` : slug `mot-de-passe`, titre « Forge ton mot de passe »,
  4 minutes.

## Laissé au constructeur

- Découpage des fichiers de logique (moteur configuré une fois, formatage des
  durées en français, calcul du préfixe et lecture de la réponse de l'API).
- Chargement du moteur et de ses dictionnaires seulement sur la page du labo.
- Texte exact des consignes et des messages d'erreur.
