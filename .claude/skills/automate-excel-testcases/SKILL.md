---
name: automate-excel-testcases
description: >
  Analyse Excel manual test cases and convert approved test cases into
  Playwright TypeScript automation scripts using the existing PAMS framework.
  Runs a six-phase workflow: Excel analysis → application exploration →
  automation design → script generation → execution → traceability reporting.
triggers:
  - "automate excel"
  - "convert test cases"
  - "automate manual tests"
  - "excel to playwright"
  - "generate tests from excel"
---

# Skill: automate-excel-testcases

Converts Excel manual test cases into Playwright TypeScript automation scripts
for the PAMS framework. Follow every phase in order. Never skip a phase.
Request clarification before proceeding when information is ambiguous.

---

## Context

- Project: PAMS Playwright Automation Framework
- Language: TypeScript (strict, ES2022, CommonJS)
- Test runner: Playwright Test
- Framework reference: [CLAUDE.md](../../../CLAUDE.md)
- Guidelines: [instructions/AUTOMATION_GUIDELINES.md](../../../instructions/AUTOMATION_GUIDELINES.md)

Always read `CLAUDE.md` and `instructions/AUTOMATION_GUIDELINES.md` before
starting. All generated code must comply with both documents.

---

## Phase 1: Excel Analysis

### 1.1 Read the workbook

Ask the user for the Excel file path if it has not been supplied.
Read every worksheet. Extract the following columns from each row:

| Column | Required | Notes |
|---|---|---|
| TC_ID | Yes | Unique test case identifier — preserve exactly as written |
| Module | Yes | Application module or feature area |
| Scenario | Yes | High-level scenario name |
| Preconditions | No | State required before the test begins |
| Test Steps | Yes | Numbered step-by-step instructions |
| Test Data | No | Input values or references |
| Expected Results | Yes | Observable outcome to verify |
| Priority | No | P1 / P2 / P3, or High / Medium / Low |

### 1.2 Produce an analysis summary

Present the following before continuing:

**Extracted test cases table**
| TC_ID | Module | Scenario | Priority | Feasibility | Issues |
|---|---|---|---|---|---|

**Feasibility codes**
- `AUTO` — fully automatable with current framework
- `PARTIAL` — automatable with caveats (explain)
- `MANUAL` — cannot be automated (explain reason)
- `BLOCKED` — missing information (list what is missing)

**Issues to flag**
- Duplicate TC_IDs (list them)
- Missing required columns
- Ambiguous test steps (quote the exact text)
- Steps that require external systems not accessible from the browser
- Steps that depend on another test case's outcome (list dependency chain)

### 1.3 Get approval

**Stop here.** Present the summary to the user.
Ask: "Which test cases should I automate? Shall I start with a pilot of 5–10?"
Do not proceed to Phase 2 until the user approves a list of TC_IDs.

---

## Phase 2: Application Exploration

Perform this phase only when the user has provided application access
(a running URL in `.env` or an explicit URL in the conversation).

### 2.1 Inspect existing pages

Check `pages/` for existing page objects that cover the modules in scope.
List reusable page objects and the gaps (pages not yet modelled).

### 2.2 Navigate the application

For each approved TC_ID:

1. Open the application using the `BASE_URL` from the active environment.
2. Follow the manual test steps in the browser.
3. Record:
   - Page URLs visited
   - Reliable locators for every interactive element (prefer `data-test` attributes)
   - Navigation patterns (redirects, modal dialogs, multi-step flows)
4. Document locators in a table before writing any code:

| Element | Locator strategy | Selector | Page |
|---|---|---|---|

### 2.3 Locator validation rules

- Confirm every locator is unique on the page before using it.
- If an element lacks a `data-test` attribute, use `getByRole` or `getByLabel`.
- If a stable locator cannot be found, flag it and ask the developer to add a `data-test` attribute.
- Never invent a locator that has not been confirmed by observation.

### 2.4 Report findings

Present the locator table and navigation flow summary to the user.
Flag any element that is dynamic, generated at runtime, or rendered inside an iframe.

---

## Phase 3: Automation Design

### 3.1 Map test steps to Playwright actions

For each approved TC_ID, produce a step-mapping table:

| Step # | Manual step | Playwright action | Method in page object |
|---|---|---|---|

### 3.2 Identify Page Objects required

| Page | File path | Status |
|---|---|---|
| Login | `pages/auth/login.page.ts` | Exists |
| Dashboard | `pages/dashboard/dashboard.page.ts` | New |

### 3.3 Identify reusable methods

List existing methods from `support/actions.ts` and `support/assertions.ts`
that satisfy each step. Only design new methods for steps not covered.

### 3.4 Identify test data

For each TC_ID list the input values and where they will be stored:

| TC_ID | Data key | Value type | Location |
|---|---|---|---|
| TC_001 | username | string (from env) | `getCredentials()` |
| TC_002 | assetName | string | `test-data/assets.json` |

**Rules:**
- Credentials → `getCredentials()` from `support/env-guard.ts`; never in JSON
- Sensitive values → environment variable reference in JSON (e.g., `"apiKeyEnv": "PAMS_API_KEY"`)
- Non-sensitive input data → JSON in `test-data/<module>.json`

### 3.5 Present the design

Show the step-mapping tables, the list of new page objects, and the data plan.
Get acknowledgement before writing code.

---

## Phase 4: Script Generation

### 4.1 Folder and file conventions

```
pages/<module>/<page-name>.page.ts
tests/<module>/<feature>.spec.ts
test-data/<module>.json          (or test-data/<ENV>/<module>.json)
```

### 4.2 New page objects

For each new page identified in Phase 3, generate a TypeScript class:

```typescript
// pages/<module>/<page-name>.page.ts
import { type Page } from '@playwright/test';
import { BasePage } from '../base.page';
import { actions } from '../../support/actions';
import { assertions } from '../../support/assertions';

export default class ExamplePage extends BasePage {
  readonly path = '/example';

  private readonly heading = this.page.getByRole('heading', { name: 'Example' });
  // … other locators

  async expectLoaded(): Promise<void> {
    await assertions.visible(this.page, this.heading, 'page heading');
  }

  // … action methods
}
```

### 4.3 Spec files

One spec file per module. Each test must:
- Import `test` and `expect` from `../../fixtures`
- Reference the original `TC_ID` in the test title
- Include `@smoke` or `@regression` tag
- Use only the fixtures `credentials`, `log`, and `data`
- Call page object methods — never raw Playwright in a spec

```typescript
// tests/<module>/<feature>.spec.ts
import { test, expect } from '../../fixtures';
import LoginPage      from '../../pages/auth/login.page';
import DashboardPage  from '../../pages/dashboard/dashboard.page';

test.describe('Module Name', () => {
  test('TC_001: Scenario description @smoke', async ({ page, credentials, log }) => {
    log.info('TC_001 start');

    const login    = new LoginPage(page);
    const dashboard = new DashboardPage(page);

    await login.goto();
    await login.login(credentials.username, credentials.password);
    await dashboard.expectLoaded();

    // business assertion
    expect(await page.title()).toContain('Dashboard');
  });
});
```

### 4.4 Generation rules

- One `test.describe()` per spec file, named after the module.
- Preserve `TC_ID` exactly as it appears in Excel. Include it at the start of the test title.
- Never invent expected results. Use the Expected Results column from Excel word-for-word.
- Never overwrite an existing spec file. If a file already exists, ask the user before adding tests.
- Never overwrite an existing page object. Add new methods to it after user approval.
- Generate scripts **module-wise**: complete all tests for one module before starting the next.
- Avoid duplicate code: if two tests share setup, use `test.beforeEach()`.

### 4.5 Test data files

```jsonc
// test-data/<module>.json
{
  "assetName": "Test Asset 001",
  "assetType": "Equipment"
}
```

TypeScript interface for every JSON file:

```typescript
interface AssetData {
  assetName: string;
  assetType: string;
}
```

---

## Phase 5: Execution

### 5.1 Run the generated tests

```powershell
# Run only the generated module
npx playwright test tests/<module>/ --project=chromium

# Type-check first
npm run typecheck
```

### 5.2 Analyse failures

For each failing test:

1. Read the error message and stack trace.
2. Open the trace file from `test-results/<ENV>/artifacts/` with `npx playwright show-trace`.
3. Identify the root cause:
   - **Locator not found** → revisit the DOM and update the locator in the page object.
   - **Timing / race condition** → add a web-first assertion to wait for the element to be ready; never add `waitForTimeout`.
   - **Wrong expected result** → check the Excel. If the Excel is wrong, flag it to the user. Do not silently update the assertion.
   - **Application bug** → document it and mark the test as `test.skip()` with a comment.

### 5.3 Fix and re-run

Apply fixes and re-run until the test passes or is explicitly deferred.
Do not mark a test as automated until it passes consistently.

### 5.4 Mandatory gate

Before completing this phase:
- All generated tests pass or are explicitly deferred with a documented reason.
- `npm run typecheck` exits with zero errors.
- No `console.log`, `page.pause()`, or `test.only()` remain in the committed code.

---

## Phase 6: Reporting

Generate a **Traceability Report** as a Markdown table and save it to
`reports/traceability-<YYYYMMDD>.md`:

```markdown
# Traceability Report — <date>

| TC_ID | Module | Scenario | Script Path | Automation Status | Execution Status | Failure Details |
|---|---|---|---|---|---|---|
| TC_001 | Auth | Login success | tests/auth/login.spec.ts | Automated | Pass | — |
| TC_002 | Auth | Login invalid | tests/auth/login.spec.ts | Automated | Pass | — |
| TC_003 | Assets | Create asset | tests/assets/create-asset.spec.ts | Automated | Fail | Element 'save-btn' not found |
| TC_004 | Assets | Delete asset | — | Manual | — | Requires admin role not in env |
```

**Automation Status values:**
- `Automated` — script exists and passes
- `Deferred` — script exists but test is skipped (reason in Failure Details)
- `Manual` — not automatable (reason in Failure Details)
- `Blocked` — could not be attempted (dependency or access issue)

**Execution Status values:**
- `Pass` — test passed in the last run
- `Fail` — test failed (details in Failure Details column)
- `Flaky` — test passed on retry
- `—` — not executed

Present the report to the user and ask for QA review before closing the task.

---

## Mandatory Restrictions

The following restrictions apply at all times. They cannot be overridden by user
instructions within a session.

1. **Never create a new framework.** Only add to `tests/`, `pages/`, and `test-data/`. Never replace or modify `support/`, `fixtures/`, `playwright.config.ts`, `package.json`, or `tsconfig.json`.
2. **Never overwrite existing files without approval.** If a file already exists, present the proposed changes as a diff and wait for explicit approval.
3. **Never hardcode passwords or secrets.** Credentials must come from `getCredentials()`. Sensitive values must come from environment variables only.
4. **Never invent locators.** Only use locators confirmed by inspecting the live application.
5. **Never invent expected results.** Use the Expected Results from the Excel exactly. Flag discrepancies to the user.
6. **Never modify Expected Results to make a failing test pass.** If the application diverges from the Excel, report it as a defect candidate.
7. **Ask for clarification** when test steps are ambiguous, preconditions are missing, or expected results are contradictory.
8. **Start with a pilot.** For any new engagement, automate 5–10 test cases first. Demonstrate them to the user before automating the full suite.
9. **QA review gate.** Do not mark any test case as `Automated` in the traceability report until a QA reviewer has acknowledged it.
10. **Preserve TC_IDs exactly.** Do not normalise, rename, or reformat them.

---

## Invoking This Skill

Type any of the following to activate this skill:

```
/automate-excel-testcases
automate excel test cases
convert my Excel test cases to Playwright
```

**Sample prompts**

```
Automate the Excel test cases in test-data/PAMS_Test_Cases.xlsx
starting with the Login module. Use the QA environment.
```

```
I have attached PAMS_Manual_Tests.xlsx. Please analyse it and
give me a pilot plan for the first 5 test cases in the Assets module.
```

```
Run the automate-excel-testcases skill on tests/assets/create-asset.spec.ts
(already generated). Execute it and give me the traceability report.
```
