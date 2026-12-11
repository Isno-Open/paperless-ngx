# OpenPaperless fork of Paperless-ngx

This repository is Paperless-ngx plus a **Connectors** page that drives
[OpenPaperless](https://github.com/Isno-Open/OpenPaperless): collectors that fetch
invoices from the customer portals of utilities and service providers.

## Branches

| Branch          | Role                                                                   |
| --------------- | ---------------------------------------------------------------------- |
| `openpaperless` | default branch: the latest Paperless-ngx release plus our changes      |
| `dev`, `main`   | upstream copies, never modified here                                   |
| `sync/vX.Y.Z`   | proposed update to a new upstream release, opened by the sync workflow |

`.openpaperless-base` holds the Paperless-ngx release `openpaperless` is built on.

## Following upstream releases

The `openpaperless-sync` workflow runs every Monday (or on demand) and compares the
latest Paperless-ngx release with `.openpaperless-base`. When upstream is newer:

1. it creates `sync/<release>` from `openpaperless` and merges the upstream tag into it;
2. if the merge is clean, it pushes the branch, starts the backend and frontend tests on
   it, and opens a pull request into `openpaperless`;
3. if the merge conflicts, it opens one issue listing the conflicting files.

When an upstream release changes files under `.github/workflows/`, GitHub refuses the
push made with the workflow's own token. Store a fine-grained personal access token with
**Contents: read and write** and **Workflows: read and write** on this repository as the
Actions secret `SYNC_TOKEN`; without it, the workflow warns and that push fails.

Each run is idempotent: an existing `sync/<release>` branch is reused, an existing pull
request or conflict issue is not duplicated.

To keep conflicts rare, our changes stay **small and grouped**: one Angular page, one
menu entry, one Django module. The rest of the upstream code is left untouched.

## Upstream workflows disabled here

They serve the Paperless-ngx project itself: `crowdin`, `repo-maintenance`,
`cleanup-tags`, `issue-bot`, `pr-bot`, `project-actions`, `translate-strings`,
`ci-release`, `codeql-analysis`. The test and lint workflows stay enabled.

## Upstream proposal

The idea will be proposed to the Paperless-ngx team as a feature request: an entry point
for document-fetching plugins, modeled on `paperless_ngx.parsers`, plus the matching
page. If it is accepted upstream, this fork has no reason to exist anymore.
