// tests/award-information/financial-preferences.spec.ts
// TC_3646 — Set draft financial preferences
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
}

test.describe('Award Information — Financial Preferences', () => {

  test('TC_3646: Set draft financial preferences @regression', async ({ page, data, log }) => {
    const d = data<AwardData>('award-information.json');
    log.info('TC_3646 start');

    const awardList = new AwardListPage(page);
    const awardInfo = new AwardInformationPage(page);

    // Step 1: Open Awards page and Add New Award
    await awardList.goto();
    await awardList.clickAddNewAward();
    // Expected: new editable draft opens
    await awardInfo.expectLoaded();

    // Step 2: Select Cost-Reimbursable in Award Type
    await awardInfo.selectAwardType(d.awardDetails.awardTypeOptions.costReimbursable);
    // Expected: Cost-Reimbursable is displayed as the selected Award Type
    await expect(awardInfo.awardTypeLocator).toContainText(d.awardDetails.awardTypeOptions.costReimbursable);

    // Step 3: Expand Financial Information
    await awardInfo.expandFinancialInformation();
    // Expected: financial preference controls are displayed

    // Step 4: Select Advance Payment in Payment Type
    await awardInfo.selectPaymentType(d.financialPreferences.paymentType);
    // Expected: Advance Payment is displayed as the selected payment type
    await expect(page.getByLabel(/payment type/i)).toContainText(d.financialPreferences.paymentType);

    // Step 5: Select Full NICRA in Indirect Cost Rate
    await awardInfo.selectIndirectCostRate(d.financialPreferences.indirectCostRate);
    // Expected: Full NICRA is displayed as the selected indirect cost rate
    await expect(awardInfo.indirectCostRateControl).toContainText(d.financialPreferences.indirectCostRate);

    // Step 6: Select Yes in Use EGPAF Financial Reporting Template and EUR in Currency
    await awardInfo.selectUseEgpafTemplateInFinancial(d.financialPreferences.useEgpafTemplate);
    await awardInfo.selectCurrency(d.financialPreferences.currency);
    // Expected: selected values are Yes and EUR
    await expect(page.getByLabel(/currency/i)).toContainText(d.financialPreferences.currency);

    // Step 7: Select 25% in Budget Flexibility
    await awardInfo.selectBudgetFlexibility(d.financialPreferences.budgetFlexibility);
    // Expected: 25% is displayed as the selected budget flexibility
    await expect(page.getByLabel(/budget flexibility/i)).toContainText(d.financialPreferences.budgetFlexibility);

    // Step 8: Review all financial preference controls
    // Expected: payment type, ICR, reporting option, currency, and budget flexibility are all displayed
    await expect(page.getByLabel(/payment type/i)).toContainText(d.financialPreferences.paymentType);
    await expect(awardInfo.indirectCostRateControl).toContainText(d.financialPreferences.indirectCostRate);
    await expect(page.getByLabel(/currency/i)).toContainText(d.financialPreferences.currency);
    await expect(page.getByLabel(/budget flexibility/i)).toContainText(d.financialPreferences.budgetFlexibility);
  });
});
