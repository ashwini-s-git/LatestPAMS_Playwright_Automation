// tests/award-information/award-details.spec.ts
// TC007 — Keep Award Status system-controlled
// TC008 — Select each supported Award Type
// TC009 — Set single-year and multi-year project duration
// TC010 — Save Countries and Regions
// TC012 — Show Indirect Cost Rate for eligible Award Types
// TC013 — Enter a Custom ICR description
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
      performanceBasedFinancing: string;
      hybridCrFfp: string;
      hybridCrPbf: string;
      hybridFfpPbf: string;
      hybridCrFfpPbf: string;
    };
    multiYear: { isMultiYearProject: 'Yes' | 'No'; years: string };
    countries: string[];
    region: string;
  };
  financialPreferences: {
    customICRRate: string;
    customICRDescription: string;
  };
  draftData: {
    awardTypeDraftNickName: string;
    countriesDraftNickName: string;
    customICRDraftNickName: string;
  };
}

test.describe('Award Information — Award Details', () => {

  test('TC007: Keep Award Status system-controlled @regression', async ({ page, data, log }) => {
    const d = data<AwardData>('award-information.json');
    log.info('TC007 start');

    const awardList = new AwardListPage(page);
    const awardInfo = new AwardInformationPage(page);

    // Step 1: Open an existing QA award whose workflow status is known
    // Expected: award opens on its Award Information tab
    await awardList.goto();

    await awardList.openAwardByTitle(d.existingAwards.activeTestAward);
    await awardInfo.expectLoaded();

    // Step 2: Locate Award Status in Award Details
    // Expected: Award Status is displayed as a system-generated field
    await expect(awardInfo.awardStatusControl).toBeVisible();

    // Step 3: Attempt to focus the Award Status control using normal keyboard navigation
    // Expected: read-only Award Status field is not available for user editing
    await expect(awardInfo.awardStatusControl).toBeDisabled();

    // Step 4: Review the available Award Information actions
    // Expected: no action on the page offers direct editing of Award Status
    await expect(page.getByRole('button', { name: /edit award status/i })).toHaveCount(0);

    // Step 5: Review the displayed status against the QA award's workflow state
    // Expected: displayed status matches the award's current workflow state
    // awardStatusControl is a Kendo combobox (not a native input), so toContainText is used
    await expect(awardInfo.awardStatusControl).toContainText(/Active|Draft|Pending/i);
  });

  test('TC008: Select each supported Award Type @regression', async ({ page, data, log }) => {
    const d = data<AwardData>('award-information.json');
    log.info('TC008 start');

    const awardList = new AwardListPage(page);
    const awardInfo = new AwardInformationPage(page);

    // Step 1: Create a new draft award and locate Award Type
    // Expected: Award Type selector is available for the editable draft
    await awardList.goto();
    await awardList.clickAddNewAward();
    await awardInfo.expectLoaded();
    await awardInfo.selectOasisAward(d.oasisAwardTitle);
    await awardInfo.setAwardNickName(d.draftData.awardTypeDraftNickName);

    // Step 2: Open the Award Type selector and review its choices
    // Expected: selector lists all seven supported Award Types
    await awardInfo.awardTypeLocator.click();
    await expect(page.getByRole('option', { name: d.awardDetails.awardTypeOptions.costReimbursable, exact: true })).toBeVisible();
    await expect(page.getByRole('option', { name: d.awardDetails.awardTypeOptions.firmFixedPrice, exact: true })).toBeVisible();
    await expect(page.getByRole('option', { name: d.awardDetails.awardTypeOptions.performanceBasedFinancing, exact: true })).toBeVisible();
    await expect(page.getByRole('option', { name: d.awardDetails.awardTypeOptions.hybridCrFfp, exact: true })).toBeVisible();
    await expect(page.getByRole('option', { name: d.awardDetails.awardTypeOptions.hybridCrPbf, exact: true })).toBeVisible();
    await expect(page.getByRole('option', { name: d.awardDetails.awardTypeOptions.hybridFfpPbf, exact: true })).toBeVisible();
    await expect(page.getByRole('option', { name: d.awardDetails.awardTypeOptions.hybridCrFfpPbf, exact: true })).toBeVisible();
    // Close the dropdown before selecting
    await page.keyboard.press('Escape');

    // Step 3: Select Cost-Reimbursable
    // Expected: Cost-Reimbursable is shown with a standard ASCII hyphen
    await awardInfo.selectAwardType(d.awardDetails.awardTypeOptions.costReimbursable);
    await expect(awardInfo.awardTypeLocator).toContainText(d.awardDetails.awardTypeOptions.costReimbursable);

    // Step 4: Select each of the other listed Award Types in turn
    // Expected: each supported Award Type can be selected and is displayed exactly as listed
    await awardInfo.selectAwardType(d.awardDetails.awardTypeOptions.firmFixedPrice);
    await expect(awardInfo.awardTypeLocator).toContainText(d.awardDetails.awardTypeOptions.firmFixedPrice);

    await awardInfo.selectAwardType(d.awardDetails.awardTypeOptions.performanceBasedFinancing);
    await expect(awardInfo.awardTypeLocator).toContainText(d.awardDetails.awardTypeOptions.performanceBasedFinancing);

    await awardInfo.selectAwardType(d.awardDetails.awardTypeOptions.hybridCrFfp);
    await expect(awardInfo.awardTypeLocator).toContainText(d.awardDetails.awardTypeOptions.hybridCrFfp);

    await awardInfo.selectAwardType(d.awardDetails.awardTypeOptions.hybridCrPbf);
    await expect(awardInfo.awardTypeLocator).toContainText(d.awardDetails.awardTypeOptions.hybridCrPbf);

    await awardInfo.selectAwardType(d.awardDetails.awardTypeOptions.hybridFfpPbf);
    await expect(awardInfo.awardTypeLocator).toContainText(d.awardDetails.awardTypeOptions.hybridFfpPbf);

    await awardInfo.selectAwardType(d.awardDetails.awardTypeOptions.hybridCrFfpPbf);
    await expect(awardInfo.awardTypeLocator).toContainText(d.awardDetails.awardTypeOptions.hybridCrFfpPbf);

    // Step 5: Save Draft with one selected Award Type and reopen the saved draft
    // Expected: final selected Award Type remains saved on the draft
    await awardInfo.selectAwardType(d.awardDetails.awardTypeOptions.costReimbursable);
    await awardInfo.clickSaveDraft();
    await expect(awardInfo.draftSavedConfirmation).toBeVisible();
    await awardInfo.dismissSaveDraftConfirmation();
    await awardList.goto();
    await awardList.openAwardByTitle(d.draftData.awardTypeDraftNickName);
    await awardInfo.expectLoaded();
    await expect(awardInfo.awardTypeLocator).toContainText(d.awardDetails.awardTypeOptions.costReimbursable);
  });

  test('TC009: Set single-year and multi-year project duration @regression', async ({ page, data, log }) => {
    const d = data<AwardData>('award-information.json');
    log.info('TC009 start');

    const awardList = new AwardListPage(page);
    const awardInfo = new AwardInformationPage(page);

    // Step 1: Create a new draft award and locate Is this a multi-year project?
    // Expected: Yes and No options are available
    await awardList.goto();
    await awardList.clickAddNewAward();
    await awardInfo.expectLoaded();
    await expect(awardInfo.multiYearProjectRadio('Yes')).toBeVisible();
    await expect(awardInfo.multiYearProjectRadio('No')).toBeVisible();

    // Step 2: Select Yes
    // Expected: How many years field is displayed
    await awardInfo.selectIsMultiYearProject(d.awardDetails.multiYear.isMultiYearProject);
    await expect(awardInfo.howManyYearsField).toBeVisible();

    // Step 3: Enter 2 in How many years
    // Expected: years field displays 2
    await awardInfo.setHowManyYears(d.awardDetails.multiYear.years);
    await expect(awardInfo.howManyYearsField).toHaveValue(d.awardDetails.multiYear.years);

    // Step 4: Select No
    // Expected: How many years field is hidden
    await awardInfo.selectIsMultiYearProject('No');
    await expect(awardInfo.howManyYearsField).toBeHidden();

    // Step 5: Select Yes again and review the project-duration controls
    // Expected: years field is displayed again with the configured project duration
    await awardInfo.selectIsMultiYearProject(d.awardDetails.multiYear.isMultiYearProject);
    await expect(awardInfo.howManyYearsField).toBeVisible();
    await expect(awardInfo.multiYearProjectRadio(d.awardDetails.multiYear.isMultiYearProject)).toBeChecked();
  });

  test('TC010: Save Countries and Regions @regression', async ({ page, data, log }) => {
    const d = data<AwardData>('award-information.json');
    log.info('TC010 start');

    const awardList = new AwardListPage(page);
    const awardInfo = new AwardInformationPage(page);

    // Step 1: Open an editable QA draft and locate Countries and Regions
    // Expected: country selector and region selector are available
    await awardList.goto();
    await awardList.clickAddNewAward();
    await awardInfo.expectLoaded();
    await awardInfo.selectOasisAward(d.oasisAwardTitle);
    await awardInfo.setAwardNickName(d.draftData.countriesDraftNickName);
    await expect(page.getByRole('combobox', { name: /add country/i })).toBeVisible();
    await expect(page.getByRole('combobox', { name: /add region/i })).toBeVisible();

    // Step 2: Add Kenya and Malawi using the Countries selector
    // Expected: Kenya and Malawi appear as selected country chips
    for (const country of d.awardDetails.countries) {
      await awardInfo.addCountry(country);
    }
    for (const country of d.awardDetails.countries) {
      await expect(page.getByText(country).first()).toBeVisible();
    }

    // Step 3: Select East & Southern Africa in Regions
    // Expected: East & Southern Africa is displayed as the selected region
    await awardInfo.selectRegion(d.awardDetails.region);
    await expect(page.getByText(d.awardDetails.region)).toBeVisible();

    // Step 4: Save Draft and reopen the same draft
    // Expected: saved country and region selections are loaded
    await awardInfo.clickSaveDraft();
    await expect(awardInfo.draftSavedConfirmation).toBeVisible();
    await awardInfo.dismissSaveDraftConfirmation();
    await awardList.goto();
    await awardList.openAwardByTitle(d.draftData.countriesDraftNickName);
    await awardInfo.expectLoaded();

    // Step 5: Review Countries and Regions
    // Expected: Kenya and Malawi remain selected and East & Southern Africa remains displayed
    for (const country of d.awardDetails.countries) {
      await expect(page.getByText(country).first()).toBeVisible();
    }
    await expect(page.getByText(d.awardDetails.region)).toBeVisible();
  });

  test('TC012: Show Indirect Cost Rate for eligible Award Types @regression', async ({ page, data, log }) => {
    const d = data<AwardData>('award-information.json');
    log.info('TC012 start');

    const awardList = new AwardListPage(page);
    const awardInfo = new AwardInformationPage(page);

    // Step 1: Open an editable draft and expand Financial Information
    // Expected: financial controls are displayed
    await awardList.goto();
    await awardList.clickAddNewAward();
    await awardInfo.expectLoaded();
    await awardInfo.expandFinancialInformation();

    // Step 2: Select Cost-Reimbursable as Award Type
    // Expected: Indirect Cost Rate selector is displayed
    await awardInfo.selectAwardType(d.awardDetails.awardTypeOptions.costReimbursable);
    await expect(awardInfo.indirectCostRateControl).toBeVisible();

    // Step 3: Select Hybrid: CR / FFP as Award Type
    // Expected: Indirect Cost Rate selector remains displayed for the hybrid that includes CR
    await awardInfo.selectAwardType(d.awardDetails.awardTypeOptions.hybridCrFfp);
    await expect(awardInfo.awardTypeLocator).toContainText(d.awardDetails.awardTypeOptions.hybridCrFfp);
    await expect(awardInfo.indirectCostRateControl).toBeVisible();

    // Step 4: Select Hybrid: CR / PBF as Award Type
    // Expected: Indirect Cost Rate selector remains displayed for the hybrid that includes CR
    await awardInfo.selectAwardType(d.awardDetails.awardTypeOptions.hybridCrPbf);
    await expect(awardInfo.awardTypeLocator).toContainText(d.awardDetails.awardTypeOptions.hybridCrPbf);
    await expect(awardInfo.indirectCostRateControl).toBeVisible();

    // Step 5: Select Firm Fixed Price and review Financial Information
    // Expected: Indirect Cost Rate selector is hidden for the award type without CR
    await awardInfo.selectAwardType(d.awardDetails.awardTypeOptions.firmFixedPrice);
    await expect(awardInfo.awardTypeLocator).toContainText(d.awardDetails.awardTypeOptions.firmFixedPrice);
    await expect(awardInfo.indirectCostRateControl).toBeHidden();
  });

  test('TC013: Enter a Custom ICR description @regression', async ({ page, data, log }) => {
    const d = data<AwardData>('award-information.json');
    log.info('TC013 start');

    const awardList = new AwardListPage(page);
    const awardInfo = new AwardInformationPage(page);

    // Step 1: Open an editable QA draft and select Cost-Reimbursable
    // Expected: selected Award Type is displayed
    await awardList.goto();
    await awardList.clickAddNewAward();
    await awardInfo.expectLoaded();
    await awardInfo.selectOasisAward(d.oasisAwardTitle);
    await awardInfo.setAwardNickName(d.draftData.customICRDraftNickName);
    await awardInfo.selectAwardType(d.awardDetails.awardTypeOptions.costReimbursable);
    await expect(awardInfo.awardTypeLocator).toContainText(d.awardDetails.awardTypeOptions.costReimbursable);

    // Step 2: Expand Financial Information and select Custom ICR
    // Expected: Custom ICR description field is displayed
    await awardInfo.expandFinancialInformation();
    await expect(awardInfo.indirectCostRateControl).toBeVisible();
    await awardInfo.selectIndirectCostRate(d.financialPreferences.customICRRate);
    await expect(awardInfo.customICRDescriptionField).toBeVisible();

    // Step 3: Enter the Custom ICR description
    // Expected: complete description is displayed in the text area
    await awardInfo.setCustomICRDescription(d.financialPreferences.customICRDescription);
    await expect(awardInfo.customICRDescriptionField).toHaveValue(d.financialPreferences.customICRDescription);

    // Step 4: Save Draft and reopen Financial Information
    // Expected: saved Custom ICR selection and description are loaded
    await awardInfo.clickSaveDraft();
    await expect(awardInfo.draftSavedConfirmation).toBeVisible();
    await awardInfo.dismissSaveDraftConfirmation();
    await awardList.goto();
    await awardList.openAwardByTitle(d.draftData.customICRDraftNickName);
    await awardInfo.expandFinancialInformation();

    // Step 5: Review the Indirect Cost Rate and Custom ICR description
    // Expected: Custom ICR is selected and entered description is retained
    await expect(awardInfo.indirectCostRateControl).toContainText(d.financialPreferences.customICRRate);
    await expect(awardInfo.customICRDescriptionField).toBeVisible();
    await expect(awardInfo.customICRDescriptionField).toHaveValue(d.financialPreferences.customICRDescription);
  });
});
