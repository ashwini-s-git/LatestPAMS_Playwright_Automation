// tests/award-information/technical-areas.spec.ts
// TC_3654 — Add and remove Technical Areas
// TC_3655 — Keep Technical Areas separate by award
import { test, expect } from '../../fixtures';
import AwardListPage from '../../pages/awards/award-list.page';
import AwardInformationPage from '../../pages/awards/award-information.page';

interface AwardData {
  existingAwards: {
    activeTestAward: string;
    activeNonDraftAward: string;
  };
  technicalAreas: {
    first: string;
    second: string;
    forIsolationTest: string;
  };
}

test.describe('Award Information — Technical Areas', () => {

  test('TC_3654: Add and remove Technical Areas @regression', async ({ page, data, log }) => {
    const d = data<AwardData>('award-information.json');
    log.info('TC_3654 start');

    const awardList = new AwardListPage(page);
    const awardInfo = new AwardInformationPage(page);

    // Step 1: Open the Award Information tab and expand Programmatic Information
    await awardList.goto();
    await awardList.openAwardByTitle(d.existingAwards.activeTestAward);
    await awardInfo.expandProgrammaticInformation();
    // Expected: Technical Areas selector and Narrative/Summary field are displayed
    await expect(page.getByLabel(/technical areas/i)).toBeVisible();
    await expect(page.getByLabel(/narrative\/summary/i)).toBeVisible();

    // Step 2: Open the Technical Areas selector
    await awardInfo.openTechnicalAreasSelector();
    // Expected: available technical area options are displayed
    await expect(page.getByRole('option', { name: d.technicalAreas.first })).toBeVisible();

    // Step 3: Select Pediatric Treatment
    await awardInfo.selectTechnicalAreaOption(d.technicalAreas.first);
    // Expected: Pediatric Treatment appears as a selected chip
    await expect(awardInfo.technicalAreaChips.filter({ hasText: d.technicalAreas.first })).toBeVisible();

    // Step 4: Select HIV Treatment from the selector
    await awardInfo.openTechnicalAreasSelector();
    await awardInfo.selectTechnicalAreaOption(d.technicalAreas.second);
    // Expected: HIV Treatment appears as a second selected chip
    await expect(awardInfo.technicalAreaChips.filter({ hasText: d.technicalAreas.second })).toBeVisible();

    // Step 5: Remove the Pediatric Treatment chip
    await awardInfo.removeTechnicalAreaChip(d.technicalAreas.first);
    // Expected: Pediatric Treatment is removed and HIV Treatment remains
    await expect(awardInfo.technicalAreaChips.filter({ hasText: d.technicalAreas.first })).toBeHidden();
    await expect(awardInfo.technicalAreaChips.filter({ hasText: d.technicalAreas.second })).toBeVisible();

    // Step 6: Review Technical Areas chips
    // Expected: only HIV Treatment remains selected
    await expect(awardInfo.technicalAreaChips).toHaveCount(1);
    await expect(awardInfo.technicalAreaChips.first()).toContainText(d.technicalAreas.second);
  });

  test('TC_3655: Keep Technical Areas separate by award @regression', async ({ page, data, log }) => {
    const d = data<AwardData>('award-information.json');
    log.info('TC_3655 start');

    const awardList = new AwardListPage(page);
    const awardInfo = new AwardInformationPage(page);

    // Step 1: Open the first designated test award and expand Programmatic Information
    await awardList.goto();
    await awardList.openAwardByTitle(d.existingAwards.activeTestAward);
    await awardInfo.expandProgrammaticInformation();
    // Expected: first award displays its own Technical Areas selection

    // Step 2: Add Laboratory Systems to the first award
    await awardInfo.openTechnicalAreasSelector();
    await awardInfo.selectTechnicalAreaOption(d.technicalAreas.forIsolationTest);
    // Expected: Laboratory Systems appears as a selected chip for that award
    await expect(awardInfo.technicalAreaChips.filter({ hasText: d.technicalAreas.forIsolationTest })).toBeVisible();

    // Step 3: Open a second designated award
    await awardList.goto();
    await awardList.openAwardByTitle(d.existingAwards.activeNonDraftAward);
    await awardInfo.expectLoaded();
    // Expected: second award's Award Information is displayed

    // Step 4: Review Technical Areas for the second award
    await awardInfo.expandProgrammaticInformation();
    // Expected: second award displays its own saved selection and does NOT inherit the first award's value
    await expect(awardInfo.technicalAreaChips.filter({ hasText: d.technicalAreas.forIsolationTest })).toBeHidden();

    // Step 5: Reopen the first designated award
    await awardList.goto();
    await awardList.openAwardByTitle(d.existingAwards.activeTestAward);
    await awardInfo.expandProgrammaticInformation();
    // Expected: first award's Technical Areas are displayed again

    // Step 6: Review the first award selection
    // Expected: Laboratory Systems remains associated with the first award
    await expect(awardInfo.technicalAreaChips.filter({ hasText: d.technicalAreas.forIsolationTest })).toBeVisible();
  });
});
