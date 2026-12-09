// tests/award-information/oasis-financial.spec.ts
// TC_3640 — Import Oasis award details
// TC_3649 — Review Oasis Work Orders
// TC_3650 — Review current financial fields
import { test, expect } from '../../fixtures';
import AwardListPage from '../../pages/awards/award-list.page';
import AwardInformationPage from '../../pages/awards/award-information.page';

interface AwardData {
  oasisAwardTitle: string;
  existingAwards: { activeTestAward: string };
}

test.describe('Award Information — Oasis Import & Financial Fields', () => {
  let awardList: AwardListPage;
  let awardInfo: AwardInformationPage;

  test('TC_3640: Import Oasis award details @regression', async ({ page, data, log }) => {
    const d = data<AwardData>('award-information.json');
    log.info('TC_3640 start');

    awardList = new AwardListPage(page);
    awardInfo = new AwardInformationPage(page);

    // Step 1: Open Awards page and Add New Award
    await awardList.goto();
    await awardList.clickAddNewAward();
    await awardInfo.expectLoaded();
    // Expected: new draft opens with Award Information tab selected

    // Step 2: Select the Oasis award
    await awardInfo.selectOasisAward(d.oasisAwardTitle);
    // Expected: selected award title is displayed
    await expect(page.getByText(d.oasisAwardTitle)).toBeVisible();

    // Step 3: Review Oasis Award Number, Funder, and Funder Award Number
    // Expected: AWD-11340, USAID, and 72048026CA00011 are populated
    await expect(page.getByLabel(/oasis award number/i)).toHaveValue('AWD-11340');
    await expect(page.getByLabel(/^funder$/i)).toContainText('USAID');
    await expect(page.getByLabel(/funder award number/i)).toHaveValue('72048026CA00011');

    // Step 4: Review Project Start Date and Project Close Date
    // Expected: dates 2027-01-01 and 2029-12-31 are populated
    await expect(page.getByLabel(/project start date/i)).toHaveValue(/2027/);
    await expect(page.getByLabel(/project close date/i)).toHaveValue(/2029/);

    // Step 5: Review edit state of imported Oasis fields
    // Expected: Oasis Award Number, Funder, Funder Award Number, and both dates are read-only
    await expect(page.getByLabel(/oasis award number/i)).toBeDisabled();
    await expect(page.getByLabel(/^funder$/i).first()).toBeDisabled();
    await expect(page.getByLabel(/funder award number/i)).toBeDisabled();
    await expect(page.getByLabel(/project start date/i)).toBeDisabled();
    await expect(page.getByLabel(/project close date/i)).toBeDisabled();

    // Step 6: Expand Financial Information and review Work Orders
    await awardInfo.expandFinancialInformation();
    // Expected: Work Orders linked to the selected Oasis award are displayed
    await expect(awardInfo.workOrdersTable).toBeVisible();

    // Step 7: Review imported award details together
    // Expected: title, award number, funder, funder number, dates, and Work Orders correspond to same selection
    await expect(page.getByText(d.oasisAwardTitle)).toBeVisible();
    await expect(awardInfo.workOrdersTable).toBeVisible();
  });

  test('TC_3649: Review Oasis Work Orders @regression', async ({ page, data, log }) => {
    const d = data<AwardData>('award-information.json');
    log.info('TC_3649 start');

    awardList = new AwardListPage(page);
    awardInfo = new AwardInformationPage(page);

    // Step 1: Open Awards page and Add New Award
    await awardList.goto();
    await awardList.clickAddNewAward();
    await awardInfo.expectLoaded();

    // Step 2: Select the Oasis award
    await awardInfo.selectOasisAward(d.oasisAwardTitle);
    // Expected: selected Oasis award is populated on the draft
    await expect(page.getByText(d.oasisAwardTitle)).toBeVisible();

    // Step 3: Expand Financial Information
    await awardInfo.expandFinancialInformation();
    // Expected: Work Orders subsection is displayed
    await expect(awardInfo.workOrdersTable).toBeVisible();

    // Step 4: Review Work Orders table headers
    // Expected: table displays Work Order ID and Work Order Name
    await expect(page.getByRole('columnheader', { name: /work order id/i })).toBeVisible();
    await expect(page.getByRole('columnheader', { name: /work order name/i })).toBeVisible();

    // Step 5: Review table rows
    // Expected: selected Oasis award Work Orders are displayed with their IDs and names
    await expect(awardInfo.workOrdersTable.getByRole('row').nth(1)).toBeVisible();

    // Step 6: Review Work Orders table controls
    // Expected: Work Orders are presented as a read-only list
    await expect(awardInfo.workOrdersTable).toBeVisible();
    // Confirm no edit buttons exist in the work orders table
    await expect(awardInfo.workOrdersTable.getByRole('button', { name: /edit/i })).toHaveCount(0);
  });

  test('TC_3650: Review current financial fields @regression', async ({ page, data, log }) => {
    const d = data<AwardData>('award-information.json');
    log.info('TC_3650 start');

    awardList = new AwardListPage(page);
    awardInfo = new AwardInformationPage(page);

    // Step 1: Open an award and expand Financial Information
    await awardList.goto();
    await awardList.openAwardByTitle(d.existingAwards.activeTestAward);
    await awardInfo.expandFinancialInformation();
    // Expected: current financial information section is displayed

    // Step 2: Review payment, indirect cost rate, reporting-template, currency, and budget-flexibility fields
    await expect(page.getByLabel(/payment type/i)).toBeVisible();
    await expect(awardInfo.indirectCostRateControl).toBeVisible();
    await expect(page.getByLabel(/currency/i)).toBeVisible();
    await expect(page.getByLabel(/budget flexibility/i)).toBeVisible();

    // Step 3: Review Work Orders table
    // Expected: Work Order ID and Work Order Name columns are displayed
    await expect(page.getByRole('columnheader', { name: /work order id/i })).toBeVisible();
    await expect(page.getByRole('columnheader', { name: /work order name/i })).toBeVisible();

    // Step 4: Review the full Financial Information section
    // Expected: Oasis Charge Code and QuickBooks Code are NOT displayed
    await expect(page.getByLabel(/oasis charge code/i)).toHaveCount(0);
    await expect(page.getByLabel(/quickbooks code/i)).toHaveCount(0);

    // Step 5: Review against current wireframe
    // Expected: Indirect Cost Rate and read-only Work Orders are present; retired charge-code fields absent
    await expect(awardInfo.indirectCostRateControl).toBeVisible();
    await expect(awardInfo.workOrdersTable).toBeVisible();
  });
});
