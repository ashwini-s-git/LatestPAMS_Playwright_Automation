# CLAUDE.md — PAMS Playwright Automation Framework

> Claude Code reads this file automatically when working in this project.
> Common automation guidelines: [instructions/AUTOMATION_GUIDELINES.md](instructions/AUTOMATION_GUIDELINES.md)

---

## 1. Project Objective

Automate end-to-end regression and smoke tests for the **PAMS** (Property/Award Management System) web application using the existing Playwright + TypeScript framework.

The framework is a **Generic Core** reusable skeleton. Tests, page objects, and test data are layered on top of the core. Never replace or rewrite the core; extend it.

---

## 2. Framework Architecture

| Layer | Location | Purpose |
|---|---|---|
| Test specs | `tests/` | Playwright `.spec.ts` files, one per module |
| Page Objects | `pages/` | One class per page, all extend `BasePage` |
| Fixtures | `fixtures/index.ts` | Extends Playwright `test` with `credentials`, `log`, `data` |
| Support utilities | `support/` | Actions, assertions, error handler, logger, env, data loader |
| Test data | `test-data/` | JSON files, env-specific sub-folders allowed |
| Environment config | `config/environments/PAMS/` | `dev.env`, `qa.env`, `uat.env` — non-secret settings only |
| Secrets | `.env` (git-ignored) | Loaded from environment variables in CI |
| Reports | `playwright-report/<ENV>/` | HTML report per environment |
| Artifacts | `test-results/<ENV>/` | JUnit XML, results.json, screenshots, traces, videos |
| Scripts | `scripts/` | `show-report.js`, `report-index.js` — report utilities |
| CI/CD | `azure-pipelines.yml` | Azure DevOps manual trigger pipeline |

### Core Support Modules

| File | Exports | Use it when |
|---|---|---|
| `support/actions.ts` | `actions` object | Clicking, filling, selecting, uploading |
| `support/assertions.ts` | `assertions` object | Verifying element states, text, URL, title |
| `support/error-handler.ts` | `runStep()` | Wrapping any action in a named step with screenshot on failure |
| `support/logger.ts` | `Logger`, `logger` | Structured logging; use `log` fixture in tests |
| `support/data-loader.ts` | `loadData<T>()` | Loading JSON test data; use `data` fixture in tests |
| `support/env.ts` | `ENV_NAME`, `SUPPORTED_ENVS` | Reading active environment name |
| `support/env-guard.ts` | `getCredentials()`, `requireEnv()`, `assertSafeTarget()`, `mask()` | Credentials, env var validation, URL safety |

---

## 3. Project Folder Structure

```
PAMS_Playwright Automation/
├── config/
│   └── environments/
│       └── PAMS/
│           ├── dev.env          # BASE_URL, ALLOWED_HOSTS for dev
│           ├── qa.env           # BASE_URL, ALLOWED_HOSTS for qa
│           └── uat.env          # BASE_URL, ALLOWED_HOSTS for uat
├── fixtures/
│   └── index.ts                 # test, expect, Credentials type
├── pages/
│   └── base.page.ts             # abstract BasePage
│   └── <module>/
│       └── <page-name>.page.ts  # one class per page
├── reports/
│   └── logs/
│       └── framework.log        # runtime log (git-ignored)
├── scripts/
│   ├── report-index.js          # builds playwright-report/index.html
│   └── show-report.js           # opens ENV report
├── support/
│   ├── actions.ts
│   ├── assertions.ts
│   ├── data-loader.ts
│   ├── env-guard.ts
│   ├── env.ts
│   ├── error-handler.ts
│   └── logger.ts
├── test-data/
│   ├── <module>.json            # shared across envs
│   └── <ENV>/
│       └── <module>.json        # env-specific override
├── tests/
│   └── <module>/
│       └── <feature>.spec.ts    # one spec file per feature
├── .env                         # git-ignored — real secrets
├── .env.example                 # copy to .env; fill in values
├── azure-pipelines.yml
├── package.json
├── playwright.config.ts
└── tsconfig.json
```

---

## 4. TypeScript Coding Standards

- **Strict mode** is on (`"strict": true` in tsconfig). All types must be explicit; never use `any`.
- **Target**: ES2022, CommonJS modules.
- Use `const` by default; `let` only when reassignment is required.
- Use `async/await`; never mix with `.then()` chains in test code.
- Prefer named exports over default exports except for page classes (which are default exports).
- Run `npm run typecheck` before committing. It must pass with zero errors.
- Never suppress TypeScript errors with `@ts-ignore` or `@ts-expect-error` without a comment explaining why.
- Interface names use `PascalCase`; type aliases use `PascalCase`; variables and functions use `camelCase`.
- File names use `kebab-case` for all `.ts` files (e.g., `login.page.ts`, `user-registration.spec.ts`).

---

## 5. Playwright Best Practices

- **Locator strategy order**: `data-test` attribute → role-based (`getByRole`) → label (`getByLabel`) → text (`getByText`) → CSS/XPath as a last resort.
- Never use `page.waitForTimeout()`. Use web-first assertions and auto-waiting instead.
- Never use hard-coded `sleep` or `setTimeout` in test code.
- Use `test.step()` via `runStep()` from `support/error-handler.ts` to wrap every meaningful action.
- Tag tests with `@smoke` or `@regression` in the test title: `test('Login succeeds @smoke', ...)`.
- Use `test.describe()` to group tests by feature within a spec file.
- Keep each test independent. Tests must not rely on execution order.
- Use `test.beforeEach()` only for navigation setup, not for state mutations shared across tests.
- Respect `playwright.config.ts` timeout settings; never increase per-test timeouts arbitrarily.
- The `testIdAttribute` is `data-test`. Use `page.getByTestId('submit-button')` for elements with `data-test`.

---

## 6. Page Object Model Guidelines

- Every page must extend `BasePage` from `pages/base.page.ts`.
- Each page class must implement:
  - `readonly path: string` — the URL path relative to `baseURL`
  - `async expectLoaded(): Promise<void>` — a readiness assertion only (not a business assertion)
- Locators are defined as `private readonly` class properties returning `Locator`.
- Public methods correspond to user actions (e.g., `login(username, password)`, `submitForm()`).
- Page methods use `actions.*` and `assertions.*` from `support/`; they never call `expect()` directly.
- Business assertions (verifying outcomes) belong in spec files, not page objects.
- Page objects do not import fixtures or test data.

```typescript
// pages/auth/login.page.ts
import { type Page } from '@playwright/test';
import { BasePage } from '../base.page';
import { actions } from '../../support/actions';
import { assertions } from '../../support/assertions';

export default class LoginPage extends BasePage {
  readonly path = '/login';

  private readonly usernameInput = this.page.getByTestId('username');
  private readonly passwordInput = this.page.getByTestId('password');
  private readonly submitButton  = this.page.getByTestId('submit');
  private readonly errorMessage  = this.page.getByTestId('login-error');

  async expectLoaded(): Promise<void> {
    await assertions.visible(this.page, this.usernameInput, 'username field');
  }

  async login(username: string, password: string): Promise<void> {
    await actions.fill(this.page, this.usernameInput, username, 'username');
    await actions.fill(this.page, this.passwordInput, password, 'password');
    await actions.click(this.page, this.submitButton, 'Submit');
  }
}
```

---

## 7. Locator Strategy

| Priority | Method | When to use |
|---|---|---|
| 1 | `page.getByTestId('id')` | Element has a `data-test` attribute |
| 2 | `page.getByRole('button', { name: 'Save' })` | Semantic role + accessible name |
| 3 | `page.getByLabel('Email')` | Form inputs with associated labels |
| 4 | `page.getByText('Submit')` | Unique visible text |
| 5 | `page.locator('[data-id="x"]')` | Custom stable data attribute |
| 6 | `page.locator('css')` | Only when no better option exists |
| Avoid | `page.locator('xpath=//...')` | Last resort; document the reason |

- Prefer locators scoped to a known parent: `page.getByRole('dialog').getByRole('button', { name: 'OK' })`.
- Never use positional selectors such as `nth-child` or index-based `.nth()` unless the order is semantically guaranteed.
- Store locators as `private readonly` properties in page objects; never inline them in actions.

---

## 8. Fixture Usage

Import `test` and `expect` from `fixtures/index.ts`, never directly from `@playwright/test`:

```typescript
import { test, expect } from '../../fixtures';

test('User can log in @smoke', async ({ page, credentials, log, data }) => {
  log.info('Starting login test');
  const loginData = data<{ expectedTitle: string }>('login.json');
  // ...
});
```

| Fixture | Type | Provides |
|---|---|---|
| `credentials` | `{ username: string; password: string }` | Test user from `TEST_<ENV>_USER/PASSWORD` |
| `log` | `Logger` | Scoped logger for the current test |
| `data` | `<T>(file: string) => T` | Typed JSON loader from `test-data/` |
| `page` | `Page` | Standard Playwright page (from base) |

---

## 9. Test Data Management

- Test data lives in `test-data/` as JSON files.
- For environment-specific overrides, place the file in `test-data/<ENV>/` (e.g., `test-data/qa/users.json`).
- The `loadData<T>('users.json')` function checks the env-specific folder first, then falls back to the root.
- **Never** store passwords or secrets in JSON files. Reference the env var name as a string (e.g., `"passwordEnv": "TEST_QA_PASSWORD"`) and resolve it in the test.
- Test data files must have valid JSON — no comments, no trailing commas.
- Use TypeScript interfaces to type test data objects; pass the interface as `data<MyType>('file.json')`.

---

## 10. Assertions and Validations

- Use `assertions.*` from `support/assertions.ts` for all element-level checks in page objects and test helpers.
- Use `expect()` from `fixtures/index.ts` directly in spec files for business-level assertions.
- All assertions are web-first (Playwright auto-retries for up to `expect.timeout` = 5 s).
- Never use `expect().toBeTruthy()` as a substitute for a real assertion.
- Assert the **outcome**, not the intermediate state. Verify the URL, page title, or confirmation message, not that a button was clicked.
- Use `assertions.url()` and `assertions.title()` to verify navigation.

---

## 11. Error Handling

- Wrap every meaningful action in `runStep()` from `support/error-handler.ts`. This creates a named Playwright step, logs errors, and attaches a full-page screenshot on failure.
- The `actions.*` methods already call `runStep()`. Avoid double-wrapping.
- Never use `try/catch` to silently swallow test failures. Only catch errors when you have a concrete recovery action.
- Never call `test.skip()` on a failing test without a TODO comment and a linked issue.
- Log unexpected conditions with `log.warn()` or `log.error()` before re-throwing.

---

## 12. Screenshots and Traces

Configuration in `playwright.config.ts`:

| Setting | Value | Meaning |
|---|---|---|
| `screenshot` | `only-on-failure` | Captured automatically when a test fails |
| `trace` | `retain-on-failure` | Playwright trace saved on failure |
| `video` | `retain-on-failure` | Video saved on failure |

- Artifacts land in `test-results/<ENV>/artifacts/`.
- `runStep()` additionally attaches an inline screenshot to the test report on step failure.
- Do not call `page.screenshot()` manually unless attaching diagnostic evidence to `test.info().attach()`.
- Do not set `screenshot: 'on'` or `trace: 'on'` globally — it creates excessive artefacts in CI.

---

## 13. Reporting Standards

Four reporters are active:

| Reporter | Output | Purpose |
|---|---|---|
| `list` | Console | Live test progress |
| `html` | `playwright-report/<ENV>/` | Interactive HTML report |
| `junit` | `test-results/<ENV>/junit.xml` | Azure DevOps test results |
| `json` | `test-results/<ENV>/results.json` | Report index aggregation |

- Run `npm run report` to open the HTML report for the current ENV.
- Run `npm run report:index` to build a cross-environment summary at `playwright-report/index.html`.
- In Azure DevOps the `PublishTestResults@2` task reads the JUnit XML and marks the pipeline pass/fail.
- Do not add extra reporters without updating `azure-pipelines.yml` and this file.

---

## 14. Security Standards

- **Never hardcode credentials** in test files, page objects, or test data JSON.
- Credentials come exclusively from environment variables via `getCredentials()` in `support/env-guard.ts`.
- In CI, secrets are stored in the Azure Pipelines **Variable Group** named `playwright-secrets`.
- `assertSafeTarget()` blocks any `BASE_URL` that is not localhost or explicitly in `ALLOWED_HOSTS`. This guard must not be bypassed.
- When adding a new non-production environment host, add it to `ALLOWED_HOSTS` in the matching `.env` file — not in code.
- Use `mask()` from `support/env-guard.ts` before logging any value that could be a secret.
- Do not commit `.env`. It is git-ignored. Rotate any credential that is accidentally committed.
- Do not store PII (names, emails, addresses) in test data unless it is clearly synthetic.

---

## 15. Git Collaboration Standards

- Branch naming: `feature/<TC-ID>-short-description`, `fix/<TC-ID>-short-description`.
- Commit messages: imperative mood, reference the TC_ID when applicable (e.g., `add TC_LOGIN_001 login smoke test`).
- One logical change per commit. Do not bundle unrelated test files.
- Never commit directly to `main`. Open a pull request; get at least one review.
- Do not force-push to `main` or shared branches.
- The Azure pipeline (`azure-pipelines.yml`) is manually triggered and does not run on PR. Run `npm run typecheck` locally before pushing.
- Keep `test-results/`, `playwright-report/`, and `reports/logs/` git-ignored (they already are).
- The `.env` file is git-ignored. Never add an exception.
