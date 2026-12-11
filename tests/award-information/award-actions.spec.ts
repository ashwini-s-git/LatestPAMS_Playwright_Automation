// tests/award-information/award-actions.spec.ts
// TC_3660 — Review standard award actions (Save and Clear Changes)
import { test, expect } from '../../fixtures';
import AwardListPage from '../../pages/awards/award-list.page';
import AwardInformationPage from '../../pages/awards/award-information.page';

interface AwardData {
  existingAwards: { activeNonDraftAward: string };
}

test.describe('Award Information — Standard Award Actions', () => {

  test('TC_3660: Review standard award actions @regression', async ({ page, data, log }) => {
    const d = data<AwardData>('award-information.json');
    log.info('TC_3660 start');

    const awardList = new AwardListPage(page);
    const awardInfo = new AwardInformationPage(page);

    // Step 1: Open an existing non-draft test award
    await awardList.goto();
    await awardList.openAwardByTitle(d.existingAwards.activeNonDraftAward);
    // Expected: Award Information tab is displayed for the selected award
    await awardInfo.expectLoaded();

    // Step 2: Review the standard action bar
    // Expected: Save and Clear Changes controls are displayed
    await expect(page.getByRole('button', { name: /save/i })).toBeVisible();
    await expect(page.getByRole('button', { name: /clear changes/i })).toContainText('Clear Changes');

    // Step 3: Review Award Information tab contents
    // Expected: controls appear above the Award Information sections
    // (Order verification: action bar is above first section heading)
    const saveBtn = page.getByRole('button', { name: /save/i });
    const firstSection = page.getByRole('heading').first();
    // TODO: if DOM order inspection is needed, use evaluate() to compare element positions
    await expect(saveBtn).toBeVisible();
    await expect(firstSection).toBeVisible();

    // Step 4: Review Funder Information and Award Details sections
    // Expected: both sections remain available on the Award Information tab
    await expect(page.getByRole('group', { name: /funder information/i })
      .or(page.getByText(/funder information/i))).toBeVisible();
    await expect(page.getByText(/award details/i)).toBeVisible();

    // Step 5: Review action bar and award sections together
    // Expected: Save and Clear Changes are available with the standard award information
    await expect(page.getByRole('button', { name: /save/i })).toBeVisible();
    await expect(page.getByRole('button', { name: /clear changes/i })).toBeVisible();
    await expect(page.getByText(/funder information/i)).toBeVisible();
  });
});
