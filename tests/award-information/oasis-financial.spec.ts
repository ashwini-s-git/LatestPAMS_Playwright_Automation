// tests/award-information/oasis-financial.spec.ts
// TC004 — Import award details from Oasis
// TC014 — Review Oasis Work Orders
import { test, expect } from '../../fixtures';
import AwardListPage from '../../pages/awards/award-list.page';
import AwardInformationPage from '../../pages/awards/award-information.page';

interface AwardData {
  oasisAwardTitle: string;
}

test.describe('Award Information — Oasis Import & Work Orders', () => {

  // TODO TC004: The Oasis Award Title autocomplete (Award Title field on New Draft Award page)
  // never rendered any dropdown options for d.oasisAwardTitle ("QA award") after 20 s, using
  // both fill() and pressSequentially() with role="option", .k-list-item, and li locators.
  // Possible causes:
  //   1. "QA award" does not exist in the DEV Oasis system → update test-data/dev/award-information.json
  //      "oasisAwardTitle" to match an award that actually exists in DEV Oasis.
  //   2. DEV Oasis API is unavailable / unauthenticated in the test-runner environment.
  // Manual verification: open a New Draft Award in DEV, type "QA" in the Award Title field,
  // and confirm autocomplete suggestions appear. If they do, capture the exact title and update
  // "oasisAwardTitle" in test-data/dev/award-information.json.
  test.skip(true, 'Oasis autocomplete shows no options for "QA award" in DEV — verify DEV Oasis data or API, then update oasisAwardTitle in test-data/dev/award-information.json');
  test('TC004: Import award details from Oasis @regression', async ({ page, data, log }) => {
    const d = data<AwardData>('award-information.json');
    log.info('TC004 start');

    const awardList = new AwardListPage(page);
    const awardInfo = new AwardInformationPage(page);

    // Step 1: Prepare QA Oasis award title with known linked data
    // Prerequisite: d.oasisAwardTitle has known Funder, Funder Award Number, Oasis Award Number, and project dates

    // Step 2: Create a new draft and open the Award Title selector
    // Expected: available Oasis award titles are displayed
    await awardList.goto();
    await awardList.clickAddNewAward();
    await awardInfo.expectLoaded();
    await awardInfo.awardTypeLocator.evaluate(() => {});
    await expect(page.getByLabel(/award title/i)).toBeVisible();

    // Step 3: Select the prepared QA Oasis award title
    // Expected: selected Award Title and its linked award information populate the draft
    await awardInfo.selectOasisAward(d.oasisAwardTitle);
    await expect(page.getByLabel(/award title/i)).toHaveValue(d.oasisAwardTitle);

    // Step 4: Compare Funder, Funder Award Number, Oasis Award Number, Project Start Date, and Project Close Date
    // Expected: each displayed value matches the selected Oasis record
    await expect(page.getByLabel(/oasis award number/i)).not.toHaveValue('');
    await expect(page.getByLabel(/^funder$/i).first()).not.toHaveValue('');
    await expect(page.getByLabel(/funder award number/i)).not.toHaveValue('');
    await expect(page.getByLabel(/project start date/i)).not.toHaveValue('');
    await expect(page.getByLabel(/project close date/i)).not.toHaveValue('');

    // Step 5: Review Oasis tags and editability of imported fields
    // Expected: Oasis-sourced fields are identified as imported and locked from manual editing
    await expect(page.getByLabel(/oasis award number/i)).toBeDisabled();
    await expect(page.getByLabel(/^funder$/i).first()).toBeDisabled();
    await expect(page.getByLabel(/funder award number/i)).toBeDisabled();
    await expect(page.getByLabel(/project start date/i)).toBeDisabled();
    await expect(page.getByLabel(/project close date/i)).toBeDisabled();
  });

  // TODO TC014: Blocked by the same Oasis autocomplete issue as TC004 — selectOasisAward
  // never finds a matching option for d.oasisAwardTitle in the DEV environment.
  // Resolve TC004's TODO first, then re-enable this test.
  test.skip(true, 'Blocked by same Oasis autocomplete issue as TC004 — see TC004 TODO');
  test('TC014: Review Oasis Work Orders @regression', async ({ page, data, log }) => {
    const d = data<AwardData>('award-information.json');
    log.info('TC014 start');

    const awardList = new AwardListPage(page);
    const awardInfo = new AwardInformationPage(page);

    // Step 1: Prepare QA Oasis award record with at least one known Work Order ID and Work Order Name
    // Prerequisite: d.oasisAwardTitle is linked to work-order data in Oasis

    // Step 2: Create a new draft and select the prepared Oasis award title
    // Expected: award's linked Oasis information is imported
    await awardList.goto();
    await awardList.clickAddNewAward();
    await awardInfo.expectLoaded();
    await awardInfo.selectOasisAward(d.oasisAwardTitle);
    await expect(page.getByText(d.oasisAwardTitle)).toBeVisible();

    // Step 3: Expand Financial Information and locate Work Orders
    // Expected: Work Orders table is displayed with Work Order ID and Work Order Name columns
    await awardInfo.expandFinancialInformation();
    await expect(awardInfo.workOrdersTable).toBeVisible();
    await expect(page.getByRole('columnheader', { name: /work order id/i })).toBeVisible();
    await expect(page.getByRole('columnheader', { name: /work order name/i })).toBeVisible();

    // Step 4: Compare listed work orders with the selected QA Oasis record
    // Expected: Work Order IDs and names match the linked Oasis data
    await expect(awardInfo.workOrdersTable.getByRole('row').nth(1)).toBeVisible();

    // Step 5: Review work-order rows for editing controls
    // Expected: Work Orders are presented as Oasis-sourced read-only data
    await expect(awardInfo.workOrdersTable.getByRole('button', { name: /edit/i })).toHaveCount(0);
  });
});
