// tests/award-information/funder-information.spec.ts
// TC005 — Set Prime Funder for a sub-award
// TC006 — Hide Prime Funder when not a sub-award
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
    // Step 1 (shared): Create a new draft and open Funder Information
    await awardList.goto();
    await awardList.clickAddNewAward();
    await awardInfo.expectLoaded();
  });

  test('TC005: Set Prime Funder for a sub-award @regression', async ({ page, data, log }) => {
    test.setTimeout(120_000); // selectPrimeFunder waits up to 30 s for API-loaded options + 30 s for Save Draft
    const d = data<AwardData>('award-information.json');
    log.info('TC005 start');

    // Step 1 (done in beforeEach): Create a new draft and open Funder Information
    // Expected: Funder controls and Yes/No sub-recipient options are displayed
    // The question renders as plain text + radio elements (no ARIA group role on the container).
    await expect(page.getByText(/is egpaf a sub to another organization/i)).toBeVisible();

    // Step 2: Select Yes for Is EGPAF a sub to another organization?
    // Expected: Prime Funder field becomes visible
    await awardInfo.selectIsEgpafSubRecipient('Yes');
    await expect(awardInfo.primeFunderField).toBeVisible();

    // Step 3: Open the Prime Funder selector
    // Expected: available Prime Funder choices are displayed
    await awardInfo.primeFunderField.click();
    await expect(page.getByRole('option', { name: d.funderInformation.primeFunderName })).toBeVisible();

    // Step 4: Select UNICEF as Prime Funder
    // Expected: UNICEF is displayed in the Prime Funder field
    await awardInfo.selectPrimeFunder(d.funderInformation.primeFunderName);
    await expect(awardInfo.primeFunderField).toContainText(d.funderInformation.primeFunderName);

    // Step 5: Review the Funder Information section
    // Expected: Yes sub-recipient selection and UNICEF Prime Funder are displayed together
    // .last() resolves to the innermost matching div (EGPAF radios only), matching the
    // approach used in selectIsEgpafSubRecipient in the page object.
    const egpafSubGroupTC005 = page.locator('div').filter({
      hasText: /is egpaf a sub to another organization/i,
      has: page.getByRole('radio'),
    }).last();
    await expect(egpafSubGroupTC005.getByRole('radio', { name: 'Yes' })).toBeChecked();
    await expect(awardInfo.primeFunderField).toBeVisible();
  });

  test('TC006: Hide Prime Funder when not a sub-award @regression', async ({ page, data, log }) => {
    const d = data<AwardData>('award-information.json');
    log.info('TC006 start');

    // Step 1 (done in beforeEach): Create a new draft and open Funder Information
    // Expected: sub-recipient choices are displayed
    await expect(page.getByText(/is egpaf a sub to another organization/i)).toBeVisible();

    // Scope to the innermost div that contains the EGPAF question and its radio buttons.
    // .last() resolves to that innermost match, excluding the broader section wrapper which
    // also contains "Is this a multi-year project?" and its Yes/No radios.
    const egpafSubGroup = page.locator('div').filter({
      hasText: /is egpaf a sub to another organization/i,
      has: page.getByRole('radio'),
    }).last();

    // Step 2: Select No for Is EGPAF a sub to another organization?
    // Expected: No is selected
    await awardInfo.selectIsEgpafSubRecipient('No');
    await expect(egpafSubGroup.getByRole('radio', { name: 'No' })).toBeChecked();

    // Step 3: Review the Prime Funder area
    // Expected: Prime Funder field is not displayed while No is selected
    await expect(awardInfo.primeFunderField).toBeHidden();

    // Step 4: Select Yes for the sub-recipient question
    // Expected: Prime Funder field is displayed
    await awardInfo.selectIsEgpafSubRecipient('Yes');
    await expect(awardInfo.primeFunderField).toBeVisible();

    // Step 5: Select No again and review Funder Information
    // Expected: Prime Funder field is hidden and No selection remains displayed
    await awardInfo.selectIsEgpafSubRecipient('No');
    await expect(awardInfo.primeFunderField).toBeHidden();
    await expect(egpafSubGroup.getByRole('radio', { name: 'No' })).toBeChecked();
  });
});
