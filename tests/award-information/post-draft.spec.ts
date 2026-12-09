// tests/award-information/post-draft.spec.ts
// TC_3644 — Review post-Draft read-only fields
// TC_3645 — Update allowed post-Draft details
import { test, expect } from '../../fixtures';
import AwardListPage from '../../pages/awards/award-list.page';
import AwardInformationPage from '../../pages/awards/award-information.page';

interface AwardData {
  existingAwards: {
    activeTestAward: string;
    activeAwardWithoutGuinea: string;
  };
  awardDetails: {
    postDraftEditable: {
      nickName: string;
      country: string;
      region: string;
      useEgpafTemplate: 'Yes' | 'No';
    };
  };
}

test.describe('Award Information — Post-Draft Behaviour', () => {

  test('TC_3644: Review post-Draft read-only fields @regression', async ({ page, data, log }) => {
    const d = data<AwardData>('award-information.json');
    log.info('TC_3644 start');

    const awardList = new AwardListPage(page);
    const awardInfo = new AwardInformationPage(page);

    // Step 1: Open an existing Active test award
    await awardList.goto();
    await awardList.openAwardByTitle(d.existingAwards.activeTestAward);
    await awardInfo.expectLoaded();
    // Expected: award opens on Award Information tab with saved values displayed

    // Step 2: Review Award Status and Award Type
    // Expected: both controls display current values and are read-only
    await expect(awardInfo.awardStatusControl).toBeDisabled();
    await expect(awardInfo.awardTypeLocator).toBeDisabled();

    // Step 3: Review Oasis Award Number, Award Title, Funder, Funder Award Number, project dates
    // Expected: saved values are visible and their controls are read-only
    await expect(page.getByLabel(/oasis award number/i)).toBeDisabled();
    await expect(page.getByLabel(/award title/i)).toBeDisabled();
    await expect(page.getByLabel(/^funder$/i).first()).toBeDisabled();
    await expect(page.getByLabel(/funder award number/i)).toBeDisabled();
    await expect(page.getByLabel(/project start date/i)).toBeDisabled();
    await expect(page.getByLabel(/project close date/i)).toBeDisabled();

    // Step 4: Review Payment Type, ICR, Currency, Budget Flexibility (read-only for post-Draft)
    // Expected: saved financial values are visible and read-only for post-Draft award
    await awardInfo.expandFinancialInformation();
    await expect(page.getByLabel(/payment type/i)).toBeDisabled();
    await expect(awardInfo.indirectCostRateControl).toBeDisabled();
    await expect(page.getByLabel(/currency/i)).toBeDisabled();
    await expect(page.getByLabel(/budget flexibility/i)).toBeDisabled();

    // Step 5: Review Award Nick Name, Countries, Regions, and Use EGPAF template (still editable)
    // Expected: these fields remain available for editing on the post-Draft award
    await expect(page.getByLabel(/award nick name/i)).toBeEnabled();
    await expect(page.getByLabel(/countries/i)).toBeEnabled();
    await expect(page.getByLabel(/regions/i)).toBeEnabled();

    // Step 6: Review Funder Contacts and Programmatic Information (still editable)
    // Expected: contacts and programmatic fields remain available for editing
    await awardInfo.expandFunderContacts();
    await expect(page.getByRole('button', { name: 'Add Contact' })).toBeEnabled();
    await awardInfo.expandProgrammaticInformation();
    await expect(page.getByLabel(/narrative\/summary/i)).toBeEnabled();

    // Step 7: Final verification — only documented post-Draft editable fields remain editable
    await expect(awardInfo.awardStatusControl).toBeDisabled();
    await expect(awardInfo.awardTypeLocator).toBeDisabled();
    await expect(page.getByLabel(/award nick name/i)).toBeEnabled();
  });

  test('TC_3645: Update allowed post-Draft details @regression', async ({ page, data, log }) => {
    const d = data<AwardData>('award-information.json');
    log.info('TC_3645 start');

    const awardList = new AwardListPage(page);
    const awardInfo = new AwardInformationPage(page);

    // Step 1: Open a designated Active test award that does not already include Guinea
    await awardList.goto();
    await awardList.openAwardByTitle(d.existingAwards.activeAwardWithoutGuinea);
    await awardInfo.expectLoaded();
    // Expected: award opens with its saved Award Information

    // Step 2: Enter QA Active Award in Award Nick Name
    await awardInfo.setAwardNickName(d.awardDetails.postDraftEditable.nickName);
    // Expected: Award Nick Name field displays the entered value
    await expect(page.getByLabel(/award nick name/i)).toHaveValue(d.awardDetails.postDraftEditable.nickName);

    // Step 3: Add Guinea using the Countries selector
    await awardInfo.addCountry(d.awardDetails.postDraftEditable.country);
    // Expected: Guinea is displayed as a selected country chip
    await expect(page.getByText(d.awardDetails.postDraftEditable.country)).toBeVisible();

    // Step 4: Select West & Central Africa in Regions
    await awardInfo.selectRegion(d.awardDetails.postDraftEditable.region);
    // Expected: West & Central Africa is displayed as the selected region
    await expect(page.getByLabel(/regions/i)).toContainText(d.awardDetails.postDraftEditable.region);

    // Step 5: Select No in Use EGPAF Financial Reporting Template
    await awardInfo.selectUseEgpafTemplate(d.awardDetails.postDraftEditable.useEgpafTemplate);
    // Expected: No is displayed as the selected reporting-template setting
    await expect(page.getByRole('group', { name: /use egpaf financial reporting template/i })
      .getByRole('radio', { name: d.awardDetails.postDraftEditable.useEgpafTemplate })).toBeChecked();

    // Step 6: Review the four updated fields
    // Expected: all four show the selected values
    await expect(page.getByLabel(/award nick name/i)).toHaveValue(d.awardDetails.postDraftEditable.nickName);
    await expect(page.getByText(d.awardDetails.postDraftEditable.country)).toBeVisible();
    await expect(page.getByLabel(/regions/i)).toContainText(d.awardDetails.postDraftEditable.region);
    await expect(page.getByRole('group', { name: /use egpaf financial reporting template/i })
      .getByRole('radio', { name: d.awardDetails.postDraftEditable.useEgpafTemplate })).toBeChecked();
  });
});
