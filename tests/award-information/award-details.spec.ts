// tests/award-information/award-details.spec.ts
// TC_3641 — Keep Award Status approval-controlled
// TC_3642 — Select the Cost-Reimbursable award type
// TC_3643 — Record a multi-year project duration
// TC_3647 — Show Indirect Cost Rate for eligible award types
// TC_3648 — Enter a Custom ICR description
import { test, expect } from '../../fixtures';
import AwardListPage from '../../pages/awards/award-list.page';
import AwardInformationPage from '../../pages/awards/award-information.page';

interface AwardData {
  oasisAwardTitle: string;
  existingAwards: { activeTestAward: string };
  awardDetails: {
    awardTypeOptions: {
      costReimbursable: string;
      firmFixedPrice: string;
      hybridCrFfp: string;
    };
    multiYear: { years: string };
  };
  financialPreferences: {
    indirectCostRate: string;
    customICRRate: string;
    customICRDescription: string;
  };
}

test.describe('Award Information — Award Details', () => {

  test('TC_3641: Keep Award Status approval-controlled @regression', async ({ page, data, log }) => {
    const d = data<AwardData>('award-information.json');
    log.info('TC_3641 start');

    const awardList = new AwardListPage(page);
    const awardInfo = new AwardInformationPage(page);

    // Step 1: Open Awards page and Add New Award
    await awardList.goto();
    await awardList.clickAddNewAward();
    // Expected: new award is displayed as a draft
    await awardInfo.expectLoaded();

    // Step 2: Review Award Status in Award Details
    // Expected: status is Draft and Award Status control is disabled
    await expect(page.getByText('Draft')).toBeVisible();
    await expect(awardInfo.awardStatusControl).toBeDisabled();

    // Step 3: Review the draft banner
    // Expected: banner states that Award Status is managed by the approval workflow
    await expect(awardInfo.draftBanner).toBeVisible();

    // Step 4: Open an existing Active test award
    await awardList.goto();
    await awardList.openAwardByTitle(d.existingAwards.activeTestAward);
    await awardInfo.expectLoaded();
    // Expected: selected award is displayed with Active status
    await expect(page.getByText('Active')).toBeVisible();

    // Step 5: Review the Award Status control on the Active award
    // Expected: Active is displayed and the control is disabled
    await expect(awardInfo.awardStatusControl).toBeDisabled();

    // Step 6: Review Award Status on the open test award
    // Expected: displayed status is unchanged and remains non-editable
    await expect(page.getByText('Active')).toBeVisible();
    await expect(awardInfo.awardStatusControl).toBeDisabled();
  });

  test('TC_3642: Select the Cost-Reimbursable award type @regression', async ({ page, data, log }) => {
    const d = data<AwardData>('award-information.json');
    log.info('TC_3642 start');

    const awardList = new AwardListPage(page);
    const awardInfo = new AwardInformationPage(page);

    // Step 1: Open Awards page and Add New Award
    await awardList.goto();
    await awardList.clickAddNewAward();
    await awardInfo.expectLoaded();

    // Step 2: Select an Oasis award to populate required identity fields
    await awardInfo.selectOasisAward(d.oasisAwardTitle);
    // Expected: Oasis Award Number, Funder, and Award Title are populated
    await expect(page.getByText(d.oasisAwardTitle)).toBeVisible();

    // Step 3: Open the Award Type list
    // Expected: Available types include Cost-Reimbursable, Firm Fixed Price, Performance Based Financing, Hybrid types
    await awardInfo.awardTypeLocator.click();
    await expect(page.getByRole('option', { name: d.awardDetails.awardTypeOptions.costReimbursable })).toBeVisible();
    await expect(page.getByRole('option', { name: d.awardDetails.awardTypeOptions.firmFixedPrice })).toBeVisible();

    // Step 4: Select Cost-Reimbursable
    await page.getByRole('option', { name: d.awardDetails.awardTypeOptions.costReimbursable }).click();
    // Expected: Award Type displays exact value Cost-Reimbursable with standard hyphen
    await expect(awardInfo.awardTypeLocator).toContainText(d.awardDetails.awardTypeOptions.costReimbursable);

    // Step 5: Expand Financial Information
    await awardInfo.expandFinancialInformation();
    // Expected: Indirect Cost Rate control is available for Cost-Reimbursable
    await expect(awardInfo.indirectCostRateControl).toBeVisible();

    // Step 6: Review Award Type and Financial Information
    // Expected: Cost-Reimbursable remains selected and matching financial controls are displayed
    await expect(awardInfo.awardTypeLocator).toContainText(d.awardDetails.awardTypeOptions.costReimbursable);
    await expect(awardInfo.indirectCostRateControl).toBeVisible();
  });

  test('TC_3643: Record a multi-year project duration @regression', async ({ page, data, log }) => {
    const d = data<AwardData>('award-information.json');
    log.info('TC_3643 start');

    const awardList = new AwardListPage(page);
    const awardInfo = new AwardInformationPage(page);

    // Step 1: Open Awards page and Add New Award
    await awardList.goto();
    await awardList.clickAddNewAward();
    // Expected: new draft award opens
    await awardInfo.expectLoaded();

    // Step 2: Review Is this a multi-year project in Award Details
    // Expected: draft default is No and How many years field is hidden
    await expect(page.getByRole('group', { name: /is this a multi-year project/i })
      .getByRole('radio', { name: 'No' })).toBeChecked();
    await expect(awardInfo.howManyYearsField).toBeHidden();

    // Step 3: Select Yes
    await awardInfo.selectIsMultiYearProject('Yes');
    // Expected: Yes is selected and How many years becomes visible
    await expect(awardInfo.howManyYearsField).toBeVisible();

    // Step 4: Enter 3 in How many years
    await awardInfo.setHowManyYears(d.awardDetails.multiYear.years);
    // Expected: field displays 3
    await expect(awardInfo.howManyYearsField).toHaveValue(d.awardDetails.multiYear.years);

    // Step 5: Review multi-year controls
    // Expected: Yes remains selected and duration is displayed as 3 years
    await expect(page.getByRole('group', { name: /is this a multi-year project/i })
      .getByRole('radio', { name: 'Yes' })).toBeChecked();
    await expect(awardInfo.howManyYearsField).toHaveValue(d.awardDetails.multiYear.years);
  });

  test('TC_3647: Show Indirect Cost Rate for eligible award types @regression', async ({ page, data, log }) => {
    const d = data<AwardData>('award-information.json');
    log.info('TC_3647 start');

    const awardList = new AwardListPage(page);
    const awardInfo = new AwardInformationPage(page);

    // Step 1: Open an editable draft and select Cost-Reimbursable
    await awardList.goto();
    await awardList.clickAddNewAward();
    await awardInfo.expectLoaded();
    await awardInfo.selectAwardType(d.awardDetails.awardTypeOptions.costReimbursable);
    // Expected: Cost-Reimbursable is displayed as the selected Award Type
    await expect(awardInfo.awardTypeLocator).toContainText(d.awardDetails.awardTypeOptions.costReimbursable);

    // Step 2: Expand Financial Information
    await awardInfo.expandFinancialInformation();
    // Expected: Indirect Cost Rate is displayed for Cost-Reimbursable
    await expect(awardInfo.indirectCostRateControl).toBeVisible();

    // Step 3: Select Hybrid: CR / FFP
    await awardInfo.selectAwardType(d.awardDetails.awardTypeOptions.hybridCrFfp);
    // Expected: hybrid Award Type is displayed
    await expect(awardInfo.awardTypeLocator).toContainText(d.awardDetails.awardTypeOptions.hybridCrFfp);

    // Step 4: Review Financial Information — ICR remains for hybrid CR type
    // Expected: Indirect Cost Rate remains available because this hybrid includes Cost-Reimbursable
    await expect(awardInfo.indirectCostRateControl).toBeVisible();

    // Step 5: Select Firm Fixed Price
    await awardInfo.selectAwardType(d.awardDetails.awardTypeOptions.firmFixedPrice);
    // Expected: Firm Fixed Price is displayed
    await expect(awardInfo.awardTypeLocator).toContainText(d.awardDetails.awardTypeOptions.firmFixedPrice);

    // Step 6: Review Financial Information — ICR not shown for FFP
    // Expected: Indirect Cost Rate is NOT displayed for Firm Fixed Price-only award type
    await expect(awardInfo.indirectCostRateControl).toBeHidden();
  });

  test('TC_3648: Enter a Custom ICR description @regression', async ({ page, data, log }) => {
    const d = data<AwardData>('award-information.json');
    log.info('TC_3648 start');

    const awardList = new AwardListPage(page);
    const awardInfo = new AwardInformationPage(page);

    // Step 1: Open an editable draft and select Cost-Reimbursable
    await awardList.goto();
    await awardList.clickAddNewAward();
    await awardInfo.expectLoaded();
    await awardInfo.selectAwardType(d.awardDetails.awardTypeOptions.costReimbursable);
    // Expected: Cost-Reimbursable is displayed
    await expect(awardInfo.awardTypeLocator).toContainText(d.awardDetails.awardTypeOptions.costReimbursable);

    // Step 2: Expand Financial Information
    await awardInfo.expandFinancialInformation();
    // Expected: Indirect Cost Rate control is displayed
    await expect(awardInfo.indirectCostRateControl).toBeVisible();

    // Step 3: Select Custom ICR
    await awardInfo.selectIndirectCostRate(d.financialPreferences.customICRRate);
    // Expected: Custom ICR description field is displayed
    await expect(awardInfo.customICRDescriptionField).toBeVisible();

    // Step 4: Enter the description
    await awardInfo.setCustomICRDescription(d.financialPreferences.customICRDescription);
    // Expected: complete description is displayed in the text area
    await expect(awardInfo.customICRDescriptionField).toHaveValue(d.financialPreferences.customICRDescription);

    // Step 5: Review ICR and description
    // Expected: Custom ICR is selected and entered description remains visible
    await expect(awardInfo.indirectCostRateControl).toContainText(d.financialPreferences.customICRRate);
    await expect(awardInfo.customICRDescriptionField).toBeVisible();
  });
});
