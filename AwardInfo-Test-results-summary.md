# Award Information — Test Results Summary

**Environment:** DEV (`https://ams-dev.azurewebsites.net/`)
**Run Date:** 2026-12-17
**Run Time:** 09:24 AM UTC
**Duration:** ~2 min 28 s
**Playwright Version:** 1.65.1
**Browser:** Chromium (headless, 6 workers)

---

## Overall Results

| Metric | Count |
|--------|-------|
| Total tests | 30 |
| ✅ Passed | 11 |
| ❌ Failed | 14 |
| ⏭ Skipped | 5 |
| 🔁 Flaky | 0 |

**Pass Rate: 36.7% (11 / 30)**

---

## Passed Tests (11)

| Test ID | Title | Spec File |
|---------|-------|-----------|
| TC001 | Open a blank draft and review tab availability | draft-lifecycle.spec.ts |
| TC005 | Set Prime Funder for a sub-award | funder-information.spec.ts |
| TC006 | Hide Prime Funder when not a sub-award | funder-information.spec.ts |
| TC007 | Keep Award Status system-controlled | award-details.spec.ts |
| TC009 | Set single-year and multi-year project duration | award-details.spec.ts |
| TC012 | Show Indirect Cost Rate for eligible Award Types | award-details.spec.ts |
| TC015 | Review contact grid and paging | funder-contacts.spec.ts |
| TC017 | Export contact list | funder-contacts.spec.ts |
| TC025 | Review post-Draft field permissions | post-draft.spec.ts |
| TC026 | Save allowed post-Draft changes | post-draft.spec.ts |
| TC028 | Review page sections and current actions | award-actions.spec.ts |

---

## Skipped Tests (5)

| Test ID | Title | Reason |
|---------|-------|--------|
| TC004 | Import award details from Oasis | Oasis autocomplete has no matching DEV option |
| TC014 | Review Oasis Work Orders | Blocked by the DEV Oasis data issue in TC004 |
| TC016 | Add a contact with all fields | Explicitly skipped in the test |
| TC019 | Maintain award-specific Technical Areas | Explicitly skipped: selected technical areas are not persisted after saving |
| TC024 | Review returned draft and rejection note | Requires a pre-existing returned Draft award in DEV |

---

## Failed Tests (14)

### Root Cause 1 — Oasis autocomplete has no matching DEV option (6 tests)

The Kendo AutoComplete did not show an option matching `"QA award"` within 20 s.

| Test ID | Title |
|---------|-------|
| TC003 | Save required and optional award information |
| TC008 | Select each supported Award Type |
| TC010 | Save Countries and Regions |
| TC011 | Set optional financial preferences |
| TC013 | Enter a Custom ICR description |
| TC027 | Discard an unsubmitted draft |

Verify the Oasis record and environment-specific test data, or update the tests to use a valid DEV award.

### Root Cause 2 — Award-list row link did not appear (1 test)

| Test ID | Title |
|---------|-------|
| TC002 | Save a draft with required award details |

The locator for a row containing `"QA award"` timed out while waiting for its first link. Verify the award is present in the DEV award list and that the row exposes a link.

### Root Cause 3 — Login redirect timed out under parallel load (7 tests)

The auto-login fixture timed out after 25 s waiting to leave `/login` at `fixtures/index.ts:27`. The full run used 6 workers.

| Test ID | Title |
|---------|-------|
| TC018 | Add and remove Technical Areas |
| TC020 | Save Narrative/Summary |
| TC021 | Retain saved details across sections |
| TC022 | Submit a complete draft for approval |
| TC023 | Lock fields after submission |
| TC_3661 | Open Fixed Deliverables tab and review page content |
| TC_3662 | Grid lists only the deliverables of the open award |

These failures occurred during login setup, before the respective test steps. Investigate login stability under concurrency or reduce parallel workers.

---

## TC018 / TC019 Follow-up

- TC018 passed in an isolated run after its technical-area locator fix. In this full-suite run it failed during login setup, before reaching that assertion.
- TC019 was intentionally skipped because the application does not persist technical-area selections after saving. The test remains unverified until that application behavior is fixed.

---

## Action Items

| Priority | Action | Affects |
|----------|--------|---------|
| High | Verify `"QA award"` exists in DEV Oasis data or use a valid DEV Oasis title | TC003, TC008, TC010, TC011, TC013, TC027 |
| High | Investigate auto-login timeouts with 6 workers; reduce concurrency if needed | TC018, TC020, TC021, TC022, TC023, TC_3661, TC_3662 |
| Medium | Verify the `"QA award"` list row and its link locator | TC002 |
| Medium | Fix technical-area persistence before re-enabling the award-isolation test | TC019 |
