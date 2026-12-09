// tests/fixed-deliverables/fixed-deliverables.spec.ts
// TC_3661 — Open Fixed Deliverables tab and review page content
// TC_3662 — Grid lists only the deliverables of the open award
import { test, expect } from '../../fixtures';
import AwardListPage from '../../pages/awards/award-list.page';
import AwardInformationPage from '../../pages/awards/award-information.page';
import FixedDeliverablesPage from '../../pages/awards/fixed-deliverables.page';

interface AwardData {
  existingAwards: {
    multiYearActiveAward: string;
    firstTestAward: string;
    secondTestAward: string;
  };
  fixedDeliverables: {
    scopeTestDeliverableTitle: string;
    deliverableType: string;
    awardYear: string;
    dueDateOffsetDays: number;
    egpafPoc: string;
    sourceType: string;
    sourceReference: string;
    guidanceText: string;
    belowGridNote: string;
  };
}

test.describe('Award Detail — Fixed Deliverables Tab', () => {

  test('TC_3661: Open Fixed Deliverables tab and review page content @regression', async ({
    page,
    data,
    log,
  }) => {
    const d = data<AwardData>('award-information.json');
    log.info('TC_3661 start');

    const awardList = new AwardListPage(page);
    const awardInfo = new AwardInformationPage(page);
    const fixedDel = new FixedDeliverablesPage(page);

    // Step 1: Open the PAMS Dashboard (awards list serves as the dashboard entry point)
    await awardList.goto();
    // Expected: Dashboard / Awards list opens

    // Step 2: Click the award title of a multi-year Active award on the Dashboard
    // Precondition: award must be Active, Is multi-year project = Yes, 2 years
    await awardList.openAwardByTitle(d.existingAwards.multiYearActiveAward);
    // Expected: award opens on the Award Information tab
    await awardInfo.expectLoaded();

    // Step 3: Click the Fixed Deliverables tab
    await awardInfo.clickFixedDeliverablesTab();
    // Expected: Fixed Deliverables tab opens
    await fixedDel.expectLoaded();

    // Step 4: Read the guidance text at the top of the page
    // Expected: specific guidance text is displayed
    await expect(fixedDel.guidanceText).toBeVisible();
    await expect(fixedDel.guidanceText).toContainText('Every non-PBF deliverable');

    // Step 5: Review the controls above the grid
    // Expected: Status, Deliverable Type, EGPAF POC filters and Add Bulk, Add, Export buttons are displayed
    await expect(fixedDel.statusFilter).toBeVisible();
    await expect(fixedDel.deliverableTypeFilter).toBeVisible();
    await expect(fixedDel.egpafPocFilter).toBeVisible();
    await expect(page.getByRole('button', { name: /add bulk deliverables/i })).toBeVisible();
    await expect(page.getByRole('button', { name: /\+ add deliverable|add deliverable/i })).toBeVisible();
    await expect(page.getByRole('button', { name: /export to excel/i })).toBeVisible();

    // Step 6: Review the note below the grid
    // Expected: note explains expandable rows and that IDs are 3-digit, sequential, system-generated
    await expect(fixedDel.belowGridNote).toBeVisible();
  });

  test('TC_3662: Grid lists only the deliverables of the open award @regression', async ({
    page,
    data,
    log,
  }) => {
    const d = data<AwardData>('award-information.json');
    log.info('TC_3662 start');

    const awardList = new AwardListPage(page);
    const awardInfo = new AwardInformationPage(page);
    const fixedDel = new FixedDeliverablesPage(page);

    const { scopeTestDeliverableTitle } = d.fixedDeliverables;

    // Step 1: Precondition — two Active awards (award A and award B) must exist
    // (Verified by test setup; titles are defined in test-data/award-information.json)

    // Step 2: Open Dashboard and navigate to award A's Fixed Deliverables tab
    await awardList.goto();
    // Expected: Dashboard opens

    // Step 3: Click award A title and open Fixed Deliverables tab
    await awardList.openAwardByTitle(d.existingAwards.firstTestAward);
    await awardInfo.clickFixedDeliverablesTab();
    await fixedDel.expectLoaded();
    // Expected: Fixed Deliverables tab of award A opens

    // Step 4: Click Add Deliverable
    await fixedDel.clickAddDeliverable();
    // Expected: Add Deliverable dialog opens
    await expect(page.getByRole('dialog')).toBeVisible();

    // Step 5: Enter title in the dialog
    await page.getByRole('dialog').getByLabel(/title/i).fill(scopeTestDeliverableTitle);
    // Expected: title is displayed in the Title field
    await expect(page.getByRole('dialog').getByLabel(/title/i)).toHaveValue(scopeTestDeliverableTitle);

    // Step 6: Select Deliverable Type, Award Year 2, and Due Date (45 days from today)
    await page.getByRole('dialog').getByLabel(/deliverable type/i).click();
    await page.getByRole('option', { name: d.fixedDeliverables.deliverableType }).click();

    await page.getByRole('dialog').getByLabel(/award year/i).click();
    await page.getByRole('option', { name: d.fixedDeliverables.awardYear }).click();

    const dueDate = new Date();
    dueDate.setDate(dueDate.getDate() + d.fixedDeliverables.dueDateOffsetDays);
    await page.getByRole('dialog').getByLabel(/due date/i).fill(dueDate.toLocaleDateString('en-US'));
    // Expected: selected values are displayed

    // Step 7: Select EGPAF POC, Source Type, and Source/Reference
    await page.getByRole('dialog').getByLabel(/egpaf poc/i).click();
    await page.getByRole('option', { name: d.fixedDeliverables.egpafPoc }).click();

    await page.getByRole('dialog').getByLabel(/source type/i).click();
    await page.getByRole('option', { name: d.fixedDeliverables.sourceType }).click();

    await page.getByRole('dialog').getByLabel(/source\/reference/i).click();
    await page.getByRole('option', { name: d.fixedDeliverables.sourceReference }).click();
    // Expected: selected values are displayed

    // Step 8: Click Add Deliverable button in the dialog
    await page.getByRole('dialog').getByRole('button', { name: 'Add Deliverable' }).click();
    // Expected: dialog closes
    await expect(page.getByRole('dialog')).toBeHidden();

    // Step 9: Review the grid — QA Scope Check A row is listed
    await expect(fixedDel.deliverableRowByTitle(scopeTestDeliverableTitle)).toBeVisible();

    // Step 10 & 11: Navigate to award B's Fixed Deliverables tab
    await awardList.goto();
    // Expected: Dashboard opens
    await awardList.openAwardByTitle(d.existingAwards.secondTestAward);
    await awardInfo.clickFixedDeliverablesTab();
    await fixedDel.expectLoaded();
    // Expected: Fixed Deliverables tab of award B opens

    // Step 12: Verify QA Scope Check A is NOT listed on award B
    await expect(fixedDel.deliverableRowByTitle(scopeTestDeliverableTitle)).toBeHidden();

    // Step 13: Reopen award A and verify QA Scope Check A is still listed
    await awardList.goto();
    await awardList.openAwardByTitle(d.existingAwards.firstTestAward);
    await awardInfo.clickFixedDeliverablesTab();
    await fixedDel.expectLoaded();
    // Expected: QA Scope Check A deliverable is listed
    await expect(fixedDel.deliverableRowByTitle(scopeTestDeliverableTitle)).toBeVisible();
  });
});
