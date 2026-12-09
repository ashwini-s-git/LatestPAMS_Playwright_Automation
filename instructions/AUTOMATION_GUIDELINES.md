# Automation Guidelines

Common standards for all automation work in this project.
Referenced from [../CLAUDE.md](../CLAUDE.md).

---

## 1. Framework Reuse

- Always audit existing code before writing new code. Check `support/`, `pages/`, and `fixtures/` for reusable components.
- Extend `BasePage`; never duplicate its `goto()` / `expectLoaded()` pattern.
- Use the fixtures in `fixtures/index.ts` (`credentials`, `log`, `data`) — never reinvent them.
- Use `actions.*` and `assertions.*`; never call raw Playwright methods inside page objects unless `actions`/`assertions` genuinely lack what you need.
- If a new reusable utility is needed, add it to `support/` and update this document.

---

## 2. Naming Conventions

### Files

| Artifact | Convention | Example |
|---|---|---|
| Spec file | `<feature>.spec.ts` | `user-login.spec.ts` |
| Page object | `<page-name>.page.ts` | `dashboard.page.ts` |
| Test data | `<module>.json` | `login.json` |
| Helper | `<purpose>.ts` | `date-utils.ts` |

### Code

| Element | Convention | Example |
|---|---|---|
| Test title | `TC_ID: Description @tag` | `'TC_001: Login succeeds @smoke'` |
| `describe` block | Module or feature name | `'Authentication'` |
| Page class | `PascalCase` + `Page` suffix | `LoginPage` |
| Locator property | `camelCase`, noun phrase | `usernameInput`, `submitButton` |
| Page method | `camelCase`, verb phrase | `login()`, `submitForm()` |
| Data interface | `PascalCase` + `Data` suffix | `LoginData` |

---

## 3. Test Design

- **One test, one assertion goal.** Each test verifies exactly one expected outcome.
- Group related tests with `test.describe('Feature name', () => { ... })`.
- Tag every test with `@smoke` or `@regression`. Smoke tests cover the critical path only. All tests that are not smoke are regression tests.
- Preconditions must be met in `test.beforeEach()` using navigation only. Do not create application state in `beforeEach` unless via the UI.
- Tests must be order-independent and parallelisable. Never share mutable state between tests.
- Do not write tests that are always expected to fail (`test.fail()` without a plan to fix them).

---

## 4. Page Object Rules

- One file per page. File name matches the page name.
- Locators: `private readonly` class properties, defined at the top of the class after `readonly path`.
- Methods: `public`, named after what the user does, not what the DOM does.
- No `expect()` in page objects. The `assertions.*` helpers are permitted because they wrap `expect` with logging; direct `expect` is not.
- No test data inside page objects. Pass data as method arguments.
- No fixture imports inside page objects.

```typescript
// Correct: page object receives data as an argument
async createAsset(name: string, type: string): Promise<void> { ... }

// Wrong: page object pulls its own data
async createAsset(): Promise<void> {
  const data = loadData('assets.json'); // ← never do this
  ...
}
```

---

## 5. Reusable Functions

Before adding a new utility:

1. Check if `actions.*` or `assertions.*` already covers it.
2. If the action is page-specific, add a method to the relevant page object.
3. If the action spans multiple pages or is framework-level, add it to `support/`.
4. Never copy-paste the same helper into multiple spec files — extract it.

Pattern for a new support utility:

```typescript
// support/my-helper.ts
import { runStep } from './error-handler';
import type { Page } from '@playwright/test';

export async function myHelper(page: Page, ...): Promise<void> {
  return runStep(page, 'Descriptive step name', async () => {
    // implementation
  });
}
```

---

## 6. Test Independence

- Each test must be runnable in isolation with `npx playwright test --grep "TC_ID"`.
- Tests must not modify shared fixtures or tear down state that another test relies on.
- If two tests share a precondition (e.g., logged-in state), use `test.beforeEach()` in a `test.describe()` block — do not share a Playwright browser context across tests.
- Avoid `test.only()` in committed code. It prevents the full suite from running.

---

## 7. Test Data Rules

- All test data lives in `test-data/`. No inline test data in spec files except trivial constants.
- Sensitive values (passwords, tokens) must never appear in JSON. Reference them via `process.env['VAR_NAME']`.
- Use TypeScript interfaces to document the shape of each JSON file.
- For environment-specific data, create `test-data/<ENV>/` and place the override file there. The `loadData()` function automatically prefers the env-specific version.
- When a test data file is updated, verify that all tests using it still pass.

---

## 8. Security Rules

- Never hardcode credentials anywhere: not in tests, not in page objects, not in JSON.
- Use `getCredentials()` from `support/env-guard.ts` for all test-user credentials.
- Use `mask()` before logging any string that may contain a secret.
- Do not add `console.log(credentials)` or similar debug statements in committed code.
- Confirm that any new `BASE_URL` is a non-production endpoint before adding it to `ALLOWED_HOSTS`.
- Do not create tests that probe security vulnerabilities unless they are part of a formally approved security test plan.

---

## 9. Reporting

- Every test execution produces four report artefacts: HTML, JUnit XML, JSON, and console list output.
- Failure evidence (screenshot, trace, video) is retained automatically by `playwright.config.ts`.
- The `runStep()` wrapper attaches an additional inline screenshot at the step level.
- When working from Excel test cases, the traceability report (TC_ID → script path → status) must be generated as part of the automation deliverable.
- Do not delete `test-results/` or `playwright-report/` manually during a CI run.
- After every major test run, review the HTML report and log flaky tests in a comment or issue.

---

## 10. Maintainability

- Keep spec files focused: a single spec file should cover one feature or page, not an entire module.
- Remove commented-out code before committing. Use version control to retrieve old code.
- If a test is skipped with `test.skip()`, add a TODO comment and a reason (e.g., `// TODO: re-enable once PAMS-123 is fixed`).
- Avoid deeply nested `test.describe()` blocks. Two levels maximum.
- Keep page object methods short. If a method exceeds 20 lines, decompose it.
- When updating a page object to reflect a UI change, update all tests that use it in the same commit.
- Periodically review and delete test data files that are no longer used.
