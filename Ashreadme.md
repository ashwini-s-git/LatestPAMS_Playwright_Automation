# Framework Architecture

A multi-project Playwright + TypeScript framework. The core is shared; each application (`occ`, `banking`, `insurance`) brings its own config, pages, tests, data, credentials and reports. Each layer depends only on the layers below it.

```
┌────────────────────────────────────────────────────────────┐
│ 6. Execution / CI    azure-pipelines.yml · npm scripts     │
├────────────────────────────────────────────────────────────┤
│ 5. Test layer        tests/<app>/**.spec.ts                │
├────────────────────────────────────────────────────────────┤
│ 4. Fixtures          fixtures/index.ts (common)            │
│                      fixtures/<app>.fixture.ts (per app)   │
├────────────────────────────────────────────────────────────┤
│ 3. Page objects      pages/base.page.ts (common)           │
│                      pages/<app>/*.page.ts (per app)       │
├────────────────────────────────────────────────────────────┤
│ 2. Support utilities support/ (actions, assertions,        │
│                      logger, error-handler, data-loader,   │
│                      env-guard) · scripts/ (report tools)  │
├────────────────────────────────────────────────────────────┤
│ 1. Configuration     config/projects.ts · support/env.ts   │
│                      config/environments/<app>/<env>.env   │
│                      playwright.config.ts · .env           │
└────────────────────────────────────────────────────────────┘
```

## 1. Configuration (foundation)
- `config/projects.ts`: registry of apps and their folders (name, test dir, test data dir, env dir, credential prefix).
- `support/env.ts`: reads `APP` (default `occ`) and `ENV` (`qa` or `uat`, default `qa`), loads `config/environments/<app>/<env>.env` with dotenv, and sets `PROJECT_NAME`.
- `playwright.config.ts`: uses the result to pick the app's `testDir`, `baseURL` and per-app report folders. No hardcoded URL.
- `.env`: secrets (credentials). Never committed.
- Precedence: process env / CI variables (including a shell `BASE_URL` override) > environment file > `.env`.

## 2. Support utilities (common, app-agnostic)
- `actions`, `assertions`: logged, step-wrapped helpers that accept any `Locator`.
- `error-handler`, `logger`: shared by every app.
- `data-loader`: typed JSON loader; looks in `test-data/<app>/<env>/` then `test-data/<app>/`.
- `env-guard`: blocks hosts that are not local or in `ALLOWED_HOSTS` (the "never touch production" rule) and resolves per-app credentials (`<APP>_<ENV>_USER` / `<APP>_<ENV>_PASSWORD`; legacy `QA_USER` fallback for `occ` only).
- `scripts/`: `show-report.js` (opens the report for the current APP/ENV) and `report-index.js` (builds an index of all reports).

## 3. Page objects (Page Object Model)
- `pages/base.page.ts`: common abstract class (`goto()`, `expectLoaded()`, `expectUrlContains()`).
- `pages/<app>/`: locators and user actions per screen (for `occ`: `LoginPage`, `HomePage`), built on `support/actions`.
- Specs never touch selectors directly.

## 4. Fixtures (dependency injection)
- `fixtures/index.ts`: common fixtures: `credentials`, `log`, typed `data<T>()`.
- `fixtures/<app>.fixture.ts`: extends the common fixtures with that app's page objects and flows (for `occ`: `loginPage`, `homePage`, `loggedInHome`).
- Each test gets fresh, independent instances.

## 5. Test layer
- `tests/<app>/`: specs tagged `@smoke` / `@regression`.
- Specs only orchestrate: steps, page-object calls, assertions. Data comes from `test-data/<app>/`.

## 6. Execution and reporting
- npm scripts and `azure-pipelines.yml` (parameters: `suite`, `app`, `environment`) trigger runs.
- Output is separate per app and environment:
  - `playwright-report/<app>/<env>/`: HTML report
  - `test-results/<app>/<env>/`: JUnit, JSON, traces, screenshots, videos
- `npm run report:index` writes `playwright-report/index.html`, linking all reports.

## Shared vs per-app

| Shared core (unchanged when adding an app) | Per app |
|---|---|
| Config mechanism (`support/env.ts`, `playwright.config.ts`) | `config/projects.ts` entry |
| `support/` utilities | `config/environments/<app>/qa.env`, `uat.env` |
| `pages/base.page.ts` | `pages/<app>/` |
| `fixtures/index.ts` | `fixtures/<app>.fixture.ts` |
| `scripts/` | `tests/<app>/`, `test-data/<app>/` |

## Adding a new application
1. Add an entry in `config/projects.ts`.
2. Create `config/environments/<app>/qa.env` and `uat.env` (`BASE_URL`, `ALLOWED_HOSTS`).
3. Add `<APP>_QA_USER` / `<APP>_QA_PASSWORD` (and UAT equivalents) to `.env`.
4. Create `pages/<app>/`, `fixtures/<app>.fixture.ts`, `tests/<app>/`, `test-data/<app>/`.
5. Run: `$env:APP="<app>"; $env:ENV="qa"; npm test`
