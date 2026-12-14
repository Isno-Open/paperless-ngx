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

## Image

The `openpaperless-image` workflow publishes `ghcr.io/isno-open/paperless-ngx` for amd64 and
arm64 once the backend tests have passed on a new commit pushed to `openpaperless` (our one
change to upstream's `ci-backend.yml`: on this branch, every commit runs every test), with three tags: `latest`, the Paperless-ngx release
it is built on (from `.openpaperless-base`, e.g. `3.5.1`), and that release plus the commit
(`3.5.1-abc1234`) to pin an exact build. It replaces Paperless-ngx's own image in a
`docker-compose.yml`: same volumes, same settings. Upstream's `ci-docker.yml` stays
disabled and untouched, so the sync never conflicts on it.

## End-to-end test

The `openpaperless-e2e` workflow runs the Connectors page against the real OpenPaperless
service, on every pull request into `openpaperless` and every push to it. It builds the image
of the commit, starts it with OpenPaperless' own `deploy/docker-compose.yml` and
`.env.example` (fetched from that repository, never copied here) following its installation
guide, then a browser logs in, saves credentials and enables a connector, and the service
itself is asked whether the change arrived. The backend and frontend tests mock OpenPaperless:
only this test sees an upstream release that breaks the page against the real service.

During the test the service sits on an internal network
(`.github/openpaperless-e2e/compose.override.yml`) and a step checks it cannot reach the
Internet: dummy credentials never reach a real provider. The test lives in
`src-ui/e2e-openpaperless/` (files in `.e2e.ts`, which Jest ignores). To run it locally
against a running stack:

```sh
cd src-ui
E2E_PAPERLESS_URL=http://localhost:8000 E2E_ADMIN_USER=admin E2E_ADMIN_PASSWORD=... \
E2E_RESULT_FILE=/tmp/e2e-connector.txt pnpm exec playwright test --config e2e-openpaperless/playwright.config.ts
```

## Following upstream releases

The `openpaperless-sync` workflow runs every day (or on demand) and compares the
latest Paperless-ngx release with `.openpaperless-base`. When upstream is newer:

1. it creates `sync/<release>` from `openpaperless` and merges the upstream tag into it;
2. if the merge is clean, it pushes the branch, starts the backend and frontend tests on
   it, opens a pull request into `openpaperless` and turns on auto-merge: GitHub merges it
   once the required checks (Backend CI Gate, Frontend CI Gate, Linting via prek,
   OpenPaperless end-to-end) pass, and
   the image is published. A red check leaves the pull request open for a human;
3. if the merge conflicts, it opens one issue listing the conflicting files.

When an upstream release changes files under `.github/workflows/`, GitHub refuses the
push made with the workflow's own token. Preferred: a GitHub App installed on this
repository with **Contents**, **Workflows**, **Pull requests** and **Issues** in read and
write, its client ID and private key stored as the Actions secrets `SYNC_APP_CLIENT_ID` and
`SYNC_APP_PRIVATE_KEY`; its tokens last one hour and renew themselves. The App also opens the
pull request (or the conflict issue): an organization may forbid `github.token` to do so. Fallback: a fine-grained personal access token with the same two
permissions as `SYNC_TOKEN`. Without either, the workflow warns and that push fails.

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
