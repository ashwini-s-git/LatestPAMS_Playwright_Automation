# Playwright Automation Framework

Generic Playwright + TypeScript framework (Page Object Model, fixtures, JSON data, env-based config).

## Setup
```powershell
npm install
npx playwright install chromium
copy .env.example .env      # then set QA_USER and QA_USER_PASSWORD (never commit .env)
```

## Configuration
- Applications are registered in `config/projects.ts` (`occ`, `banking`, `insurance`). `APP=<name>` selects one (default `occ`); `ENV=qa|uat` selects the environment (default `qa`).
- `config/environments/<APP>/<ENV>.env` supplies `BASE_URL` and `ALLOWED_HOSTS`. `PROJECT_NAME` is set automatically from the project.
- Precedence: process env / Azure variables (incl. a shell `BASE_URL` override) > environment file > `.env`.
- Credentials: `<APP>_<ENV>_USER` / `<APP>_<ENV>_PASSWORD` in `.env` (e.g. `BANKING_QA_USER`); `QA_USER` / `QA_USER_PASSWORD` still work for `occ` only.
- Per app: `tests/<app>/`, `test-data/<app>/`, `pages/<app>/`, `fixtures/<app>.fixture.ts`. To add an app, add a `config/projects.ts` entry plus these folders and env files.
- `BASE_URL` must be local or listed in `ALLOWED_HOSTS` (non-production only), enforced by `support/env-guard.ts`.
- Headless by default; `HEADLESS=false` runs headed (also `npm run test:headed`). `LOG_LEVEL=debug|info|warn|error`.

## Run
| Goal | Command |
|---|---|
| All tests | `npm test` |
| Smoke / regression | `npm run test:smoke` / `npm run test:regression` |
| Chromium only | `npm run test:chromium` |
| Headed | `npm run test:headed` |
| Other app / environment | `$env:APP="banking"; $env:ENV="uat"; npm test` |
| Discover only | `npm run test:list` |
| Type check | `npm run typecheck` |
| Open HTML report (for current APP/ENV) | `npm run report` |
| Build index of all app/env reports | `npm run report:index` (writes `playwright-report/index.html`) |

## Structure
`tests/` specs · `pages/` page objects · `fixtures/` shared fixtures · `support/` reusable utils (logger, error handler, actions, assertions, data loader, env guard) · `test-data/` JSON · `config/environments/` env files.

Reuse in a new project: keep `support/`, `fixtures/` pattern and `config/`; replace `pages/`, `tests/`, `test-data/` and the env files.

## Evidence and reports
Screenshot, trace and video are kept on failure (`test-results/`). Results and reports are separate per app and environment: `playwright-report/<app>/<env>/` (HTML), `test-results/<app>/<env>/` (junit.xml, results.json, artifacts). CI: 1 retry, 2 workers.

## Browsers
Only Chromium is enabled. To add Firefox or WebKit, install it (`npx playwright install firefox`) and add its project in `playwright.config.ts`.

## Azure DevOps
`azure-pipelines.yml` is manual-only and does not target `main`. A dedicated pipeline reference is also available at `Ash Playwright Typescript Framework/azure-pipelines.yml`. The manual run parameters select `suite` (smoke/regression/all), `app` and `environment`.

Create a **Variable Group** named `playwright-secrets` in Azure Pipelines > Library. For the app/environment you run, add secret variables using the framework naming convention:

- `OCC_QA_USER` / `OCC_QA_PASSWORD`
- `OCC_UAT_USER` / `OCC_UAT_PASSWORD`
- `BANKING_QA_USER` / `BANKING_QA_PASSWORD`
- `BANKING_UAT_USER` / `BANKING_UAT_PASSWORD`
- `INSURANCE_QA_USER` / `INSURANCE_QA_PASSWORD`
- `INSURANCE_UAT_USER` / `INSURANCE_UAT_PASSWORD`

Legacy `QA_USER` / `QA_USER_PASSWORD` variables remain supported for OCC only. The pipeline installs Chromium, type-checks the framework, runs tests headlessly with CI retries, publishes JUnit results, and uploads the HTML report plus traces/screenshots/videos.
