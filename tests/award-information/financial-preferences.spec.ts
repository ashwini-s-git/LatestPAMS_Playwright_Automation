// tests/award-information/financial-preferences.spec.ts
// TC011 — Set optional financial preferences
import { test, expect } from '../../fixtures';
import AwardListPage from '../../pages/awards/award-list.page';
import AwardInformationPage from '../../pages/awards/award-information.page';

interface AwardData {
  oasisAwardTitle: string;
  awardDetails: { awardTypeOptions: { costReimbursable: string } };
  financialPreferences: {
    paymentType: string;
    indirectCostRate: string;
    useEgpafTemplate: 'Yes' | 'No';
    currency: string;
    budgetFlexibility: string;
  };
  draftData: { requiredDraftNickName: string };
}

test.describe('Award Information — Financial Preferences', () => {

  test('TC011: Set optional financial preferences @regression', async ({ page, data, log }) => {
    const d = data<AwardData>('award-information.json');
    log.info('TC011 start');

    const awardList = new AwardListPage(page);
    const awardInfo = new AwardInformationPage(page);

    // Step 1: Open a new editable QA draft and select Cost-Reimbursable for Award Type
    // Expected: Cost-Reimbursable is selected for the draft
    await awardList.goto();
    await awardList.clickAddNewAward();
    await awardInfo.expectLoaded();
    await awardInfo.selectOasisAward(d.oasisAwardTitle);
    await awardInfo.setAwardNickName(d.draftData.requiredDraftNickName);
    await awardInfo.selectAwardType(d.awardDetails.awardTypeOptions.costReimbursable);
    await expect(awardInfo.awardTypeLocator).toContainText(d.awardDetails.awardTypeOptions.costReimbursable);

    // Step 2: Expand Financial Information
    // Expected: Payment Type, Indirect Cost Rate, Use EGPAF Financial Reporting Template,
    //           Currency, and Budget Flexibility controls are displayed
    await awardInfo.expandFinancialInformation();
    await expect(awardInfo.paymentTypeControl).toBeVisible();
    await expect(awardInfo.indirectCostRateControl).toBeVisible();
    await expect(awardInfo.currencyControl).toBeVisible();
    await expect(awardInfo.budgetFlexibilityControl).toBeVisible();

    // Step 3: Select Advance Payment, Full NICRA, No for the reporting template, EUR, and 25%
    // Expected: each selected value is displayed in its corresponding financial field
    await awardInfo.selectPaymentType(d.financialPreferences.paymentType);
    await expect(awardInfo.paymentTypeControl).toContainText(d.financialPreferences.paymentType);

    await awardInfo.selectIndirectCostRate(d.financialPreferences.indirectCostRate);
    await expect(awardInfo.indirectCostRateControl).toContainText(d.financialPreferences.indirectCostRate);

    await awardInfo.selectUseEgpafTemplateInFinancial(d.financialPreferences.useEgpafTemplate);
    await awardInfo.selectCurrency(d.financialPreferences.currency);
    await expect(awardInfo.currencyControl).toContainText(d.financialPreferences.currency);

    await awardInfo.selectBudgetFlexibility(d.financialPreferences.budgetFlexibility);
    await expect(awardInfo.budgetFlexibilityControl).toContainText(d.financialPreferences.budgetFlexibility);

    // Step 4: Save Draft and reopen Financial Information
    // Expected: saved financial preferences are available on the draft
    await awardInfo.clickSaveDraft();
    await expect(awardInfo.draftSavedConfirmation).toBeVisible();
    await awardInfo.dismissSaveDraftConfirmation();
    await awardList.goto();
    await awardList.openAwardByTitle(d.draftData.requiredDraftNickName);
    await awardInfo.expandFinancialInformation();

    // Step 5: Review each financial control
    // Expected: Advance Payment, Full NICRA, No, EUR, and 25% remain selected
    await expect(awardInfo.paymentTypeControl).toContainText(d.financialPreferences.paymentType);
    await expect(awardInfo.indirectCostRateControl).toContainText(d.financialPreferences.indirectCostRate);
    await expect(awardInfo.currencyControl).toContainText(d.financialPreferences.currency);
    await expect(awardInfo.budgetFlexibilityControl).toContainText(d.financialPreferences.budgetFlexibility);
  });
});
