# Playwright Automation Framework

Generic Playwright + TypeScript framework (Page Object Model, fixtures, JSON data, env-based config).

## Setup
```powershell
npm install
npx playwright install chromium
copy .env.example .env      # then set BASE_URL and test credentials (never commit .env)
```

## Configuration
- `ENV=dev|qa|uat` selects the environment (default `qa`).
- `BASE_URL` and `ALLOWED_HOSTS` are configured in `.env`.
- Precedence: process env / Azure variables (including a shell `BASE_URL` override) > `.env`.
- Credentials use `TEST_<ENV>_USER` and `TEST_<ENV>_PASSWORD`.
- Tests, test data, and page objects live in `tests/`, `test-data/`, and `pages/`.
- `BASE_URL` must be local or listed in `ALLOWED_HOSTS` (non-production only), enforced by `support/env-guard.ts`.
- Headless by default; `HEADLESS=false` runs headed (also `npm run test:headed`). `LOG_LEVEL=debug|info|warn|error`.

## Run
| Goal | Command |
|---|---|
| All tests | `npm test` |
| Smoke / regression | `npm run test:smoke` / `npm run test:regression` |
| Chromium only | `npm run test:chromium` |
| Headed | `npm run test:headed` |
| Development environment | `$env:ENV="dev"; npm test` |
| UAT environment | `$env:ENV="uat"; npm test` |
| Discover only | `npm run test:list` |
| Type check | `npm run typecheck` |
| Open HTML report (for current ENV) | `npm run report` |
| Open Extent report | Opens automatically after a local test run; `npm run report:extent` opens it manually |
| Build index of all environment reports | `npm run report:index` (writes `playwright-report/index.html`) |

## Structure
`tests/` specs · `pages/` page objects · `fixtures/` shared fixtures · `support/` reusable utils (logger, error handler, actions, assertions, data loader, env guard) · `test-data/` JSON.

Reuse in a new project: keep `support/`, `fixtures/` and `playwright.config.ts`; replace `pages/`, `tests/`, `test-data/`, and `.env`.

## Evidence and reports
Screenshot, trace and video are kept on failure (`test-results/`). Results and reports are separate per environment: `playwright-report/<env>/` (HTML), `test-results/<env>/` (junit.xml, results.json, artifacts). CI: 1 retry, 2 workers.

## Browsers
Only Chromium is enabled. To add Firefox or WebKit, install it (`npx playwright install firefox`) and add its project in `playwright.config.ts`.

## Azure DevOps
`azure-pipelines.yml` is manual-only and does not target `main`. The manual run parameters select `suite` (smoke/regression/all) and `environment`.

Create a **Variable Group** named `playwright-secrets` in Azure Pipelines > Library. For the app/environment you run, add secret variables using the framework naming convention:

- `TEST_DEV_USER` / `TEST_DEV_PASSWORD`
- `TEST_QA_USER` / `TEST_QA_PASSWORD`
- `TEST_UAT_USER` / `TEST_UAT_PASSWORD`

## GitHub Actions
`.github/workflows/playwright.yml` runs the TypeScript type check on pushes and pull requests. To run browser tests, use **Actions > Playwright CI > Run workflow** and select a suite; the workflow currently targets `dev`, whose checked-in URL configuration is valid. Configure `TEST_DEV_USER` and `TEST_DEV_PASSWORD` as repository or environment secrets. QA and UAT are not offered until their placeholder URLs and host allowlists in `config/environments/PAMS/` are replaced with approved non-production values. The workflow uploads the Playwright report and test artifacts.

This workflow validates the automation project and does not deploy the PAMS application.
