// tests/award-information/funder-contacts.spec.ts
// TC_3651 — Review Funder Contacts
// TC_3652 — Add a Funder Contact
// TC_3653 — Export Funder Contacts
import { test, expect } from '../../fixtures';
import AwardListPage from '../../pages/awards/award-list.page';
import AwardInformationPage from '../../pages/awards/award-information.page';

interface AwardData {
  existingAwards: { activeTestAward: string };
  funderContact: { name: string; title: string; email: string; role: string };
}

test.describe('Award Information — Funder Contacts', () => {
  let awardList: AwardListPage;
  let awardInfo: AwardInformationPage;

  test.beforeEach(async ({ page, data }) => {
    const d = data<AwardData>('award-information.json');
    awardList = new AwardListPage(page);
    awardInfo = new AwardInformationPage(page);

    // All three tests start by opening an award and expanding Funder Contacts
    await awardList.goto();
    await awardList.openAwardByTitle(d.existingAwards.activeTestAward);
    await awardInfo.expandFunderContacts();
  });

  test('TC_3651: Review Funder Contacts @regression', async ({ page, log }) => {
    log.info('TC_3651 start');

    // Step 1 (done in beforeEach): open award and expand Funder Contacts
    // Expected: Funder Contacts subsection is displayed
    await expect(awardInfo.contactsTable).toBeVisible();

    // Step 2: Review the contact table headings
    // Expected: Name, Title, Email, Role, and Action columns are displayed
    await expect(page.getByRole('columnheader', { name: /name/i })).toBeVisible();
    await expect(page.getByRole('columnheader', { name: /title/i })).toBeVisible();
    await expect(page.getByRole('columnheader', { name: /email/i })).toBeVisible();
    await expect(page.getByRole('columnheader', { name: /role/i })).toBeVisible();
    await expect(page.getByRole('columnheader', { name: /action/i })).toBeVisible();

    // Step 3: Review the displayed contact row
    // Expected: contact values appear under the corresponding headings
    await expect(awardInfo.contactsTable.getByRole('row').nth(1)).toBeVisible();

    // Step 4: Review the Master Data Form note
    // Expected: note states contacts are sourced from backend Master Data Form
    await expect(awardInfo.masterDataFormNote).toBeVisible();

    // Step 5: Review the contact toolbar
    // Expected: Add Contact and Export to Excel controls are displayed
    await expect(page.getByRole('button', { name: 'Add Contact' })).toBeVisible();
    await expect(page.getByRole('button', { name: /export to excel/i })).toBeVisible();
  });

  test('TC_3652: Add a Funder Contact @regression', async ({ page, data, log }) => {
    const d = data<AwardData>('award-information.json');
    log.info('TC_3652 start');

    // Count existing rows before adding
    const rowsBefore = await awardInfo.contactsTable.getByRole('row').count();

    // Step 2: Select Add Contact
    await awardInfo.clickAddContact();
    // Expected: an editable contact row appears
    await expect(page.getByRole('row', { name: /editable|new contact/i })
      .or(page.getByLabel(/contact name/i))).toBeVisible();

    // Step 3: Enter Name and Title
    await awardInfo.fillContactRow({
      name: d.funderContact.name,
      title: d.funderContact.title,
      email: d.funderContact.email,
      role: d.funderContact.role,
    });
    // Expected: name and title are displayed in their respective inputs
    await expect(page.getByLabel(/contact name/i).or(page.getByPlaceholder(/name/i))).toHaveValue(d.funderContact.name);
    await expect(page.getByLabel(/contact title/i).or(page.getByPlaceholder(/title/i))).toHaveValue(d.funderContact.title);

    // Step 4: Verify email and role are set (done as part of fillContactRow)
    // Expected: email and Programmatic role are displayed
    await expect(page.getByLabel(/email/i)).toHaveValue(d.funderContact.email);

    // Step 5: Select the row Save action
    await awardInfo.saveContactRow();
    // Expected: editable row is displayed as a saved contact row

    // Step 6: Review saved contact and item count
    // Expected: contact details shown in correct columns and count includes new row
    const rowsAfter = await awardInfo.contactsTable.getByRole('row').count();
    expect(rowsAfter).toBeGreaterThan(rowsBefore);
    await expect(awardInfo.contactsTable.getByText(d.funderContact.name)).toBeVisible();
    await expect(awardInfo.contactsTable.getByText(d.funderContact.email)).toBeVisible();
  });

  test('TC_3653: Export Funder Contacts @regression', async ({ page, log }) => {
    log.info('TC_3653 start');

    // Step 1 (done in beforeEach): open award and expand Funder Contacts
    // Expected: contacts table and Export to Excel control are displayed
    await expect(page.getByRole('button', { name: /export to excel/i })).toBeVisible();

    // Step 2: Review the contact rows available for export
    // Expected: contact names and table values are displayed
    await expect(awardInfo.contactsTable.getByRole('row').nth(1)).toBeVisible();

    // Step 3: Select Export to Excel and capture the download
    // Expected: contacts export is generated
    const [download] = await Promise.all([
      page.waitForEvent('download'),
      awardInfo.clickExportToExcel(),
    ]);
    expect(download).toBeTruthy();

    // Step 4: Verify the generated file name
    // Expected: exported file opens and contains contact data
    // TODO: open the downloaded file and verify CSV content if file parsing is needed
    const fileName = download.suggestedFilename();
    expect(fileName).toMatch(/contact|funder/i);

    // Step 5: Review export headings (file-level check deferred to manual verification or CSV parser)
    // Expected: export includes Name, Title, Email, Role, and displayed contact rows
    // TODO: add CSV parsing using the xlsx utility if column-level verification is required
  });
});
