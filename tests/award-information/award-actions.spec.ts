// tests/award-information/award-actions.spec.ts
// TC028 — Review page sections and current actions
import { test, expect } from '../../fixtures';
import AwardListPage from '../../pages/awards/award-list.page';
import AwardInformationPage from '../../pages/awards/award-information.page';

interface AwardData {
  existingAwards: { activeNonDraftAward: string };
}

test.describe('Award Information — Page Sections and Actions', () => {

  test('TC028: Review page sections and current actions @regression', async ({ page, data, log }) => {
    const d = data<AwardData>('award-information.json');
    log.info('TC028 start');

    const awardList = new AwardListPage(page);
    const awardInfo = new AwardInformationPage(page);

    // Step 1: Open Award Information for a QA award
    // Expected: Award Information tab is displayed
    await awardList.goto();
    await awardList.openAwardByTitle(d.existingAwards.activeNonDraftAward);
    await awardInfo.expectLoaded();

    // Step 2: Review the page introduction and section headings
    // Expected: page contains Funder Information, Award Details, Financial Information,
    //           Funder Contacts, and Programmatic Information
    await expect(page.getByText(/funder information/i)).toBeVisible();
    await expect(page.getByText(/award details/i)).toBeVisible();
    await expect(page.getByText(/financial information/i)).toBeVisible();
    await expect(page.getByRole('button', { name: /funder contacts/i }).first()).toBeVisible();
    await expect(page.getByText(/programmatic information/i)).toBeVisible();

    // Step 3: Review the Award Information page action bar for a non-Draft award
    // Expected: Save Changes and Clear Changes are displayed
    await expect(page.getByRole('button', { name: /save changes/i })).toBeVisible();
    await expect(page.getByRole('button', { name: /clear changes/i })).toBeVisible();

    // Step 4: Review the page for To-Do and Questions panels
    // Expected: To-Do and Questions panels are not present on the Award Information tab
    await expect(page.getByRole('region', { name: /to.?do/i })).toHaveCount(0);
    await expect(page.getByRole('region', { name: /questions/i })).toHaveCount(0);

    // Step 5: Review the page layout and visible sections
    // Expected: Award Information content is organized under the named sections
    //           without To-Do or Questions panels
    await expect(page.getByText(/funder information/i)).toBeVisible();
    await expect(page.getByRole('button', { name: /save changes/i })).toBeVisible();
    await expect(page.getByRole('button', { name: /clear changes/i })).toBeVisible();
  });
});
