# Fork OpenPaperless de Paperless-ngx

Ce dépôt est Paperless-ngx, plus une page **Connecteurs** qui pilote
[OpenPaperless](https://github.com/Isno-Open/OpenPaperless) : les collecteurs qui vont
chercher les factures dans les espaces clients des fournisseurs.

## Branches

| Branche | Rôle |
|---|---|
| `openpaperless` | branche par défaut : la dernière version de Paperless-ngx plus nos changements |
| `dev`, `main` | copies de l'amont, jamais modifiées ici |
| `sync/vX.Y.Z` | proposition de mise à jour vers une nouvelle version de l'amont |

`.openpaperless-base` contient la version de Paperless-ngx sur laquelle repose
`openpaperless`.

## Suivre les versions de Paperless-ngx

Le workflow `openpaperless-sync` regarde chaque lundi (ou à la demande) la dernière
version publiée de Paperless-ngx. Si elle est plus récente que `.openpaperless-base` :

1. il crée `sync/<version>` à partir de `openpaperless` et y fusionne l'étiquette amont ;
2. sans conflit, il pousse la branche, lance les essais du backend et du frontend, et ouvre
   une PR vers `openpaperless` ;
3. en cas de conflit, il ouvre une issue qui liste les fichiers en conflit.

Pour que les conflits restent rares, nos changements restent **petits et regroupés** :
une page Angular, une entrée de menu, un module Django. Le reste du code amont n'est
pas touché.

## Workflows de l'amont désactivés

Ils servent au projet Paperless-ngx lui-même et n'ont pas de sens ici : `crowdin`,
`repo-maintenance`, `cleanup-tags`, `issue-bot`, `pr-bot`, `project-actions`,
`translate-strings`, `ci-release`, `codeql-analysis`. Les essais (`ci-backend`,
`ci-frontend`, `ci-lint`, `ci-docs`, `ci-static-analysis`) restent actifs.

## Proposer en amont

L'idée sera proposée à l'équipe Paperless-ngx, dans une discussion « Feature Request » :
un point d'entrée pour des modules de récupération de documents, sur le modèle de
`paperless_ngx.parsers`, et la page qui va avec. Si elle est acceptée, ce fork n'aura
plus de raison d'être.
