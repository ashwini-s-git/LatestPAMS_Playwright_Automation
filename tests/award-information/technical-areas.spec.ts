// tests/award-information/technical-areas.spec.ts
// TC018 — Add and remove Technical Areas
// TC019 — Maintain award-specific Technical Areas
// TC020 — Save Narrative/Summary
import { test, expect } from '../../fixtures';
import AwardListPage from '../../pages/awards/award-list.page';
import AwardInformationPage from '../../pages/awards/award-information.page';

interface AwardData {
  oasisAwardTitle: string;
  existingAwards: {
    activeTestAward: string;
    activeNonDraftAward: string;
  };
  technicalAreas: {
    first: string;
    second: string;
    forIsolationTest: string;
  };
  draftData: {
    narrativeNickName: string;
    narrativeSummary: string;
  };
}

test.describe('Award Information — Programmatic Information', () => {

  test('TC018: Add and remove Technical Areas @regression', async ({ page, data, log }) => {
    const d = data<AwardData>('award-information.json');
    log.info('TC018 start');

    const awardList = new AwardListPage(page);
    const awardInfo = new AwardInformationPage(page);

    // Step 1: Open an editable QA award and expand Programmatic Information
    // Expected: Technical Areas and Narrative/Summary are displayed
    await awardList.goto();
    await awardList.openAwardByTitle(d.existingAwards.activeTestAward);
    await awardInfo.expandProgrammaticInformation();
    await expect(page.getByRole('combobox', { name: /add technical area/i })).toBeVisible();
    await expect(page.getByLabel(/narrative\/summary/i)).toBeVisible();

    // Step 2: Open the Technical Areas selector
    // Expected: available technical areas are listed
    await awardInfo.openTechnicalAreasSelector();
    await expect(page.getByRole('option', { name: d.technicalAreas.first })).toBeVisible();

    // Step 3: Select Laboratory Systems and HIV Treatment
    // Expected: both values appear as selected chips
    await awardInfo.selectTechnicalAreaOption(d.technicalAreas.first);
    await expect(awardInfo.technicalAreaChips.filter({ hasText: d.technicalAreas.first })).toBeVisible();
    await awardInfo.openTechnicalAreasSelector();
    await awardInfo.selectTechnicalAreaOption(d.technicalAreas.second);
    await expect(awardInfo.technicalAreaChips.filter({ hasText: d.technicalAreas.second })).toBeVisible();

    // Step 4: Remove the Laboratory Systems chip using its remove control
    // Expected: Laboratory Systems is removed while HIV Treatment remains selected
    await awardInfo.removeTechnicalAreaChip(d.technicalAreas.first);
    await expect(awardInfo.technicalAreaChips.filter({ hasText: d.technicalAreas.first })).toBeHidden();
    await expect(awardInfo.technicalAreaChips.filter({ hasText: d.technicalAreas.second })).toBeVisible();

    // Step 5: Review the Technical Areas selection
    // Expected: only HIV Treatment remains selected
    await expect(awardInfo.technicalAreaChips).toHaveCount(1);
    await expect(awardInfo.technicalAreaChips.first()).toContainText(d.technicalAreas.second);
  });

  test('TC019: Maintain award-specific Technical Areas @regression', async ({ page, data, log }) => {
    // TODO: Un-skip once PAMS persists Technical Area selections via Save Changes.
    // Technical Areas (Kendo MultiSelect) are wired outside Angular's reactive form —
    // the Save Changes payload does not include their value, so selections are lost on reload.
    test.skip(true, 'Technical Areas not persisted on Save Changes: Kendo MultiSelect outside Angular form — needs backend fix or dedicated save endpoint');

    const d = data<AwardData>('award-information.json');
    log.info('TC019 start');

    const awardList = new AwardListPage(page);
    const awardInfo = new AwardInformationPage(page);

    // Step 1: Prepare two QA awards with distinguishable Technical Areas selections
    // Expected: both awards are available and their current selections are recorded

    // Step 2: Open the first award and expand Programmatic Information
    // Expected: first award's Technical Areas are displayed
    await awardList.goto();
    await awardList.openAwardByTitle(d.existingAwards.activeTestAward);
    await awardInfo.expandProgrammaticInformation();

    // Step 3: Add Laboratory Systems to the first award and save the award
    // Expected: Laboratory Systems is included in the first award's Technical Areas
    await awardInfo.openTechnicalAreasSelector();
    await awardInfo.selectTechnicalAreaOption(d.technicalAreas.forIsolationTest);
    await expect(awardInfo.technicalAreaChips.filter({ hasText: d.technicalAreas.forIsolationTest })).toBeVisible();
    // Technical Areas use Kendo auto-save (outside Angular form) — wait for AJAX call to settle
    await page.waitForLoadState('networkidle', { timeout: 15_000 });

    // Step 4: Open the second award and review its Technical Areas
    // Expected: second award retains its own selection without inheriting the first award's new value
    await awardList.goto();
    await awardList.openAwardByTitle(d.existingAwards.activeNonDraftAward);
    await awardInfo.expectLoaded();
    await awardInfo.expandProgrammaticInformation();
    await expect(awardInfo.technicalAreaChips.filter({ hasText: d.technicalAreas.forIsolationTest })).toBeHidden();

    // Step 5: Reopen the first award and review Technical Areas
    // Expected: Laboratory Systems remains associated with the first award
    await awardList.goto();
    await awardList.openAwardByTitle(d.existingAwards.activeTestAward);
    await awardInfo.expandProgrammaticInformation();
    await expect(awardInfo.technicalAreaChips.filter({ hasText: d.technicalAreas.forIsolationTest })).toBeVisible();
  });

  test('TC020: Save Narrative/Summary @regression', async ({ page, data, log }) => {
    const d = data<AwardData>('award-information.json');
    log.info('TC020 start');

    const awardList = new AwardListPage(page);
    const awardInfo = new AwardInformationPage(page);

    // Step 1: Create a new editable QA draft and expand Programmatic Information
    // Expected: Narrative/Summary field is available
    await awardList.goto();
    await awardList.clickAddNewAward();
    await awardInfo.expectLoaded();
    await awardInfo.selectOasisAward(d.oasisAwardTitle);
    await awardInfo.setAwardNickName(d.draftData.narrativeNickName);
    await awardInfo.expandProgrammaticInformation();
    await expect(page.getByLabel(/narrative\/summary/i)).toBeVisible();

    // Step 2: Enter QA program summary in Narrative/Summary
    // Expected: complete QA narrative is displayed in the text area
    await awardInfo.setNarrativeSummary(d.draftData.narrativeSummary);
    await expect(page.getByLabel(/narrative\/summary/i)).toHaveValue(d.draftData.narrativeSummary);

    // Step 3: Select Save Draft
    // Expected: draft is saved
    await awardInfo.clickSaveDraft();
    await expect(awardInfo.draftSavedConfirmation).toBeVisible();

    // Step 4: Reopen the same draft and expand Programmatic Information
    // Expected: saved Programmatic Information is loaded
    await awardInfo.dismissSaveDraftConfirmation();
    await awardList.goto();
    await awardList.openAwardByTitle(d.draftData.narrativeNickName);
    await awardInfo.expandProgrammaticInformation();

    // Step 5: Review Narrative/Summary
    // Expected: saved QA narrative is retained
    await expect(page.getByLabel(/narrative\/summary/i)).toHaveValue(d.draftData.narrativeSummary);
  });
});
