// tests/award-information/funder-information.spec.ts
// TC_3638 | TC_3639 — Prime Funder sub-recipient visibility
import { test, expect } from '../../fixtures';
import AwardListPage from '../../pages/awards/award-list.page';
import AwardInformationPage from '../../pages/awards/award-information.page';

interface AwardData {
  oasisAwardTitle: string;
  funderInformation: { primeFunderName: string };
}

test.describe('Award Information — Funder Information', () => {
  let awardList: AwardListPage;
  let awardInfo: AwardInformationPage;

  test.beforeEach(async ({ page }) => {
    awardList = new AwardListPage(page);
    awardInfo = new AwardInformationPage(page);
    // Step 1 (shared): Open Awards page and select Add New Award
    await awardList.goto();
    await awardList.clickAddNewAward();
    await awardInfo.expectLoaded();
  });

  test('TC_3638: Set a Prime Funder for a sub-recipient @regression', async ({ page, data, log }) => {
    const d = data<AwardData>('award-information.json');
    log.info('TC_3638 start');

    // Step 2: Select the Oasis award
    await awardInfo.selectOasisAward(d.oasisAwardTitle);
    // Expected: selected Oasis award title is displayed and award details are populated
    await expect(page.getByText(d.oasisAwardTitle)).toBeVisible();

    // Step 3: Locate Is EGPAF a sub to another organization in Funder Information
    // Expected: Yes and No options are available on the draft
    await expect(page.getByRole('group', { name: /is egpaf a sub to another organization/i })).toBeVisible();

    // Step 4: Select Yes
    await awardInfo.selectIsEgpafSubRecipient('Yes');
    // Expected: Prime Funder field becomes visible
    await expect(awardInfo.primeFunderField).toBeVisible();

    // Step 5: Select UNICEF in Prime Funder
    await awardInfo.selectPrimeFunder(d.funderInformation.primeFunderName);
    // Expected: UNICEF is displayed as the selected Prime Funder
    await expect(awardInfo.primeFunderField).toContainText(d.funderInformation.primeFunderName);

    // Step 6: Review the Funder Information section
    // Expected: sub-recipient answer is Yes and UNICEF is shown as Prime Funder
    await expect(page.getByRole('group', { name: /is egpaf a sub to another organization/i })
      .getByRole('radio', { name: 'Yes' })).toBeChecked();
    await expect(awardInfo.primeFunderField).toBeVisible();
  });

  test('TC_3639: Hide Prime Funder when EGPAF is not a sub-recipient @regression', async ({ page, data, log }) => {
    const d = data<AwardData>('award-information.json');
    log.info('TC_3639 start');

    // Step 2: Select the Oasis award
    await awardInfo.selectOasisAward(d.oasisAwardTitle);
    // Expected: Oasis award is selected for the draft
    await expect(page.getByText(d.oasisAwardTitle)).toBeVisible();

    // Step 3: Select Yes for Is EGPAF a sub
    await awardInfo.selectIsEgpafSubRecipient('Yes');
    // Expected: Prime Funder field becomes visible
    await expect(awardInfo.primeFunderField).toBeVisible();

    // Step 4: Select No for Is EGPAF a sub
    await awardInfo.selectIsEgpafSubRecipient('No');
    // Expected: No is selected and Prime Funder field is hidden
    await expect(awardInfo.primeFunderField).toBeHidden();

    // Step 5: Review the Funder Information section
    // Expected: No response is selected and no Prime Funder input is displayed
    await expect(page.getByRole('group', { name: /is egpaf a sub to another organization/i })
      .getByRole('radio', { name: 'No' })).toBeChecked();
    await expect(awardInfo.primeFunderField).toBeHidden();
  });
});
