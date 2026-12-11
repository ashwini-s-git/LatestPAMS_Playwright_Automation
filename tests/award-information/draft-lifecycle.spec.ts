// tests/award-information/draft-lifecycle.spec.ts
// TC_3656 — Save programmatic narrative on a draft
// TC_3657 — Save draft details across sections
// TC_3658 — Submit a complete draft for approval
// TC_3659 — Discard an unsubmitted draft
import { test, expect } from '../../fixtures';
import AwardListPage from '../../pages/awards/award-list.page';
import AwardInformationPage from '../../pages/awards/award-information.page';
import BudgetPage from '../../pages/awards/budget.page';

interface AwardData {
  oasisAwardTitle: string;
  oasisAwardNumber: string;
  qaAwardRecord: {
    projectStartDate: string;
    projectCloseDate: string;
    indirectCostRate: string;
    budgetCeiling: string;
    currentObligation: string;
  };
  funderInformation: { primeFunderName: string };
  awardDetails: {
    awardTypeOptions: { costReimbursable: string };
  };
  draftData: {
    programmaticNickName: string;
    programmaticNarrative: string;
    multiSectionNickName: string;
    multiSectionNarrative: string;
    approvalNickName: string;
    discardNickName: string;
  };
}

test.describe('Award Information — Draft Lifecycle', () => {

  test('TC_3656: Save programmatic narrative on a draft @regression', async ({ page, data, log }) => {
    const d = data<AwardData>('award-information.json');
    log.info('TC_3656 start');

    const awardList = new AwardListPage(page);
    const awardInfo = new AwardInformationPage(page);

    // Step 1: Open Awards page and Add New Award
    await awardList.goto();
    await awardList.clickAddNewAward();
    // Expected: new editable draft opens
    await awardInfo.expectLoaded();

    // Step 2: Select the Oasis award
    await awardInfo.selectOasisAward(d.oasisAwardTitle);
    // Expected: draft is populated with selected Oasis award details
    await expect(page.getByLabel(/award title/i)).toHaveValue(d.oasisAwardTitle);

    // Step 3: Enter Nick Name and select Cost-Reimbursable
    await awardInfo.setAwardNickName(d.draftData.programmaticNickName);
    await awardInfo.selectAwardType(d.awardDetails.awardTypeOptions.costReimbursable);
    // Expected: draft displays nickname and Cost-Reimbursable Award Type
    await expect(page.getByLabel(/award nick name/i)).toHaveValue(d.draftData.programmaticNickName);
    await expect(awardInfo.awardTypeLocator).toContainText(d.awardDetails.awardTypeOptions.costReimbursable);

    // Step 4: Enter Narrative/Summary in Programmatic Information
    await awardInfo.expandProgrammaticInformation();
    await awardInfo.setNarrativeSummary(d.draftData.programmaticNarrative);
    // Expected: entered narrative is displayed in the text area
    await expect(page.getByLabel(/narrative\/summary/i)).toHaveValue(d.draftData.programmaticNarrative);

    // Step 5: Select Save Draft
    await awardInfo.clickSaveDraft();
    // Expected: Draft saved confirmation is displayed
    await expect(awardInfo.draftSavedConfirmation).toBeVisible();

    // Step 6: Reopen the saved draft and review Programmatic Information
    await awardList.goto();
    await awardList.openAwardByTitle(d.draftData.programmaticNickName);
    await awardInfo.expandProgrammaticInformation();
    // Expected: draft retains narrative text and associated Award Information
    await expect(page.getByLabel(/narrative\/summary/i)).toHaveValue(d.draftData.programmaticNarrative);
    await expect(page.getByLabel(/award title/i)).toHaveValue(d.oasisAwardTitle);
  });

  test('TC_3657: Save draft details across sections @regression', async ({ page, data, log }) => {
    const d = data<AwardData>('award-information.json');
    log.info('TC_3657 start');

    const awardList = new AwardListPage(page);
    const awardInfo = new AwardInformationPage(page);

    // Step 1: Open Awards page and Add New Award
    await awardList.goto();
    await awardList.clickAddNewAward();
    await awardInfo.expectLoaded();

    // Step 2: Select an Oasis award to populate identity fields
    await awardInfo.selectOasisAward(d.oasisAwardTitle);
    // Expected: Oasis-sourced award details are displayed
    await expect(page.getByLabel(/award title/i)).toHaveValue(d.oasisAwardTitle);

    // Step 3: Enter Nick Name and select Cost-Reimbursable
    await awardInfo.setAwardNickName(d.draftData.multiSectionNickName);
    await awardInfo.selectAwardType(d.awardDetails.awardTypeOptions.costReimbursable);
    // Expected: nickname and Award Type are displayed
    await expect(page.getByLabel(/award nick name/i)).toHaveValue(d.draftData.multiSectionNickName);

    // Step 4: Enter narrative in Programmatic Information
    await awardInfo.expandProgrammaticInformation();
    await awardInfo.setNarrativeSummary(d.draftData.multiSectionNarrative);
    // Expected: narrative is displayed
    await expect(page.getByLabel(/narrative\/summary/i)).toHaveValue(d.draftData.multiSectionNarrative);

    // Step 5: Select Save Draft from the draft action bar
    await awardInfo.clickSaveDraft();
    // Expected: Draft saved confirmation is displayed
    await expect(awardInfo.draftSavedConfirmation).toBeVisible();

    // Step 6: Reopen the saved draft and review Award Details and Programmatic Information
    await awardList.goto();
    await awardList.openAwardByTitle(d.draftData.multiSectionNickName);
    await awardInfo.expectLoaded();
    // Expected: nickname, Award Type, and narrative are retained on the same draft
    await expect(page.getByLabel(/award nick name/i)).toHaveValue(d.draftData.multiSectionNickName);
    await expect(awardInfo.awardTypeLocator).toContainText(d.awardDetails.awardTypeOptions.costReimbursable);
    await awardInfo.expandProgrammaticInformation();
    await expect(page.getByLabel(/narrative\/summary/i)).toHaveValue(d.draftData.multiSectionNarrative);
  });

  test('TC_3658: Submit a complete draft for approval @regression', async ({ page, data, log }) => {
    const d = data<AwardData>('award-information.json');
    log.info('TC_3658 start');

    const awardList = new AwardListPage(page);
    const awardInfo = new AwardInformationPage(page);

    // Step 1: Open Awards page and Add New Award
    await awardList.goto();
    await awardList.clickAddNewAward();
    // Expected: new draft award opens
    await awardInfo.expectLoaded();

    // Step 2: Fill Oasis identity fields (Award Number, Title, Funder)
    await awardInfo.setOasisAwardNumber(d.oasisAwardNumber);
    await awardInfo.selectOasisAward(d.oasisAwardTitle);
    await awardInfo.selectPrimeFunder(d.funderInformation.primeFunderName);
    // Expected: Award Title and Funder reflect the selected Oasis award
    await expect(page.getByLabel(/award title/i)).toHaveValue(d.oasisAwardTitle);

    // Step 3: Enter Nick Name
    await awardInfo.setAwardNickName(d.draftData.approvalNickName);
    // Expected: Award Nick Name field displays value
    await expect(page.getByLabel(/award nick name/i)).toHaveValue(d.draftData.approvalNickName);

    // Step 4: Select Cost-Reimbursable and set project dates (required for submission)
    await awardInfo.selectAwardType(d.awardDetails.awardTypeOptions.costReimbursable);
    await awardInfo.setProjectStartDate(d.qaAwardRecord.projectStartDate);
    await awardInfo.setProjectCloseDate(d.qaAwardRecord.projectCloseDate);
    await awardInfo.expandFinancialInformation();
    await awardInfo.selectIndirectCostRate(d.qaAwardRecord.indirectCostRate);
    // Expected: Award Type displays exact value Cost-Reimbursable
    await expect(awardInfo.awardTypeLocator).toContainText(d.awardDetails.awardTypeOptions.costReimbursable);

    // Step 5: Save the draft (required by the app before submission)
    await awardInfo.clickSaveDraft();
    await expect(awardInfo.draftSavedConfirmation).toBeVisible();
    await awardInfo.dismissSaveDraftConfirmation();

    // Step 6: Enter and save the budget before submitting for approval
    const budgetPage = new BudgetPage(page);
    await budgetPage.open();
    const personnelBudget = d.qaAwardRecord.budgetCeiling.replace(/[$,]/g, '');
    const obligatedAmount = d.qaAwardRecord.currentObligation.replace(/[$,]/g, '');
    await budgetPage.setPersonnelBudget(personnelBudget);
    await budgetPage.setObligatedAmount(obligatedAmount);
    await budgetPage.saveDraft();

    // Step 7: Select Submit for Approval and acknowledge the confirmation
    await budgetPage.returnToAwardInformation();
    await awardInfo.expectLoaded();
    await awardInfo.clickSubmitForApproval();
    await awardInfo.confirmSubmitForApproval();
    // Expected: award is submitted and submission confirmation is displayed
    await expect(awardInfo.submissionConfirmation).toBeVisible();

    // Step 8: Review submitted award status.
    // Success: Award Status changes to In Approval.
    // TODO: navigate to My Approvals and verify the incoming award item appears there
    await expect(page.getByText('In Approval', { exact: true })).toBeVisible();
  });

  test('TC_3659: Discard an unsubmitted draft @regression', async ({ page, data, log }) => {
    const d = data<AwardData>('award-information.json');
    log.info('TC_3659 start');

    const awardList = new AwardListPage(page);
    const awardInfo = new AwardInformationPage(page);

    // Step 1: Open Awards page and Add New Award
    await awardList.goto();
    await awardList.clickAddNewAward();
    // Expected: new unsubmitted draft opens
    await awardInfo.expectLoaded();

    // Step 2: Select an Oasis award
    await awardInfo.selectOasisAward(d.oasisAwardTitle);
    // Expected: draft displays selected Oasis details
    await expect(page.getByLabel(/award title/i)).toHaveValue(d.oasisAwardTitle);

    // Step 3: Enter Nick Name and select Cost-Reimbursable
    await awardInfo.setAwardNickName(d.draftData.discardNickName);
    await awardInfo.selectAwardType(d.awardDetails.awardTypeOptions.costReimbursable);
    // Expected: test draft displays nickname and Award Type
    await expect(page.getByLabel(/award nick name/i)).toHaveValue(d.draftData.discardNickName);

    // Step 4: Select Save Draft
    await awardInfo.clickSaveDraft();
    // Expected: Draft saved confirmation is displayed
    await expect(awardInfo.draftSavedConfirmation).toBeVisible();
    // Dismiss the success dialog so its overlay no longer blocks the action bar
    await awardInfo.dismissSaveDraftConfirmation();

    // Step 5: Select Discard Draft
    await awardInfo.clickDiscardDraft();
    // Expected: confirmation is displayed for discarding the draft
    await expect(page.getByRole('dialog')).toBeVisible();

    // Step 6: Confirm the discard
    await awardInfo.confirmDiscardDraft();
    // Expected: draft is discarded and Awards page is displayed
    await expect(page).toHaveURL(/\/awards/);

    // Step 7: Review Awards list
    // Expected: discarded test draft is no longer listed
    const awardListPage = new AwardListPage(page);
    await expect(page.getByRole('link', { name: d.draftData.discardNickName })).toHaveCount(0);
  });
});
