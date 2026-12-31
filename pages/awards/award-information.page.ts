// pages/awards/award-information.page.ts
// Page object for the Award Information tab.
// Navigation: AwardListPage.goto() → clickAddNewAward() → this page.
// All locators are based on accessible-name heuristics; verify each against the live application.
import { type Locator, type Page } from '@playwright/test';
import { BasePage } from '../base.page';
import { actions } from '../../support/actions';
import { assertions } from '../../support/assertions';
import { runStep } from '../../support/error-handler';

export default class AwardInformationPage extends BasePage {
  // TODO: verify path; for existing awards the path includes the award ID
  readonly path = '/awards/new';

  // ── Tab ──────────────────────────────────────────────────────────────────
  // TODO: adjust tab label to match the actual tab text
  private readonly awardInfoTab: Locator = this.page.getByRole('link', { name: 'Award Information' });
  private readonly fixedDeliverablesTab: Locator = this.page.getByRole('link', { name: 'Fixed Deliverables' });

  // ── Oasis Award selector ─────────────────────────────────────────────────
  // TODO: verify label — may be a combobox labelled differently
  private readonly awardTitleInput: Locator = this.page.getByLabel(/award title/i);

  // ── Funder Information section ───────────────────────────────────────────
  // .first() avoids a strict-mode violation when a wrapper div also matches the filter.
  private readonly funderInfoGroup: Locator = this.page.locator('div').filter({
    has: this.page.getByText('Is EGPAF a sub to another organization?'),
  }).first();

  get primeFunderField(): Locator {
    // The Funder Information row holds two Kendo pickers when "Yes" is selected:
    //   index 0 → Oasis Funder (kendo-dropdownlist id="funder", always present)
    //   index 1 → Prime Funder (only rendered when EGPAF sub-recipient is "Yes")
    // Chain two .filter() calls — a single object literal with two 'has' keys silently
    // drops the first because duplicate keys are overwritten in JS object literals.
    // .last() = innermost div satisfying both constraints = the Funder Information row.
    // .nth(1) = Prime Funder; when "No" is selected nothing exists → toBeHidden() passes.
    return this.page
      .locator('div')
      .filter({ has: this.page.getByText('Is EGPAF a sub to another organization?', { exact: true }) })
      .filter({ has: this.page.locator('kendo-dropdownlist, kendo-combobox') })
      .last()
      .locator('kendo-dropdownlist, kendo-combobox')
      .nth(1);
  }

  // ── Award Details section ────────────────────────────────────────────────
  get awardStatusControl(): Locator {
    return this.page.getByRole('combobox').filter({ hasText: /^(Draft|Active)$/ });
  }

  get awardStatusValue(): Locator {
    // TODO: verify selector for the displayed status text
    return this.page.locator('[data-field="award-status"], [aria-label*="Award Status"]').first();
  }

  private readonly awardTypeControl: Locator = this.page.locator('#atype');

  get awardTypeLocator(): Locator {
    return this.awardTypeControl;
  }

  private readonly awardNickNameInput: Locator = this.page.getByLabel(/award nick name/i);

  private readonly isMultiYearSection: Locator = this.page
    .getByText(/^Is this a multi-year project\?$/)
    .locator('..');

  multiYearProjectRadio(value: 'Yes' | 'No'): Locator {
    return this.isMultiYearSection.getByRole('radio', { name: value });
  }

  get howManyYearsField(): Locator {
    return this.page.getByLabel(/how many years/i);
  }

  // Countries and Regions use Kendo multi-select comboboxes with placeholder text as their accessible name.
  private readonly countriesSelector: Locator = this.page.getByRole('combobox', { name: /add country/i });
  private readonly regionsSelector: Locator = this.page.getByRole('combobox', { name: /add region/i });

  // ── Financial Information section (expandable) ───────────────────────────
  private readonly financialInfoTrigger: Locator = this.page.getByRole('button', {
    name: /financial information/i,
  });

  // Financial Information comboboxes have div labels, not <label> elements.
  // Use CSS :has() with Playwright's :text() to scope each dropdown to its label sibling.
  get paymentTypeControl(): Locator {
    return this.page.locator('div:has(> :text("Payment Type")) kendo-dropdownlist');
  }

  get indirectCostRateControl(): Locator {
    return this.page.locator('#icr');
  }

  get useEgpafTemplateControl(): Locator {
    return this.page.locator('div:has(> :text("Use EGPAF Financial Reporting Template")) kendo-dropdownlist');
  }

  get currencyControl(): Locator {
    return this.page.locator('div:has(> :text("Currency")) kendo-dropdownlist');
  }

  get budgetFlexibilityControl(): Locator {
    return this.page.locator('div:has(> :text("Budget Flexibility")) kendo-dropdownlist');
  }

  get customICRDescriptionField(): Locator {
    // Visible only when Custom ICR is selected. Label text in the live app is
    // "Custom ICR (describe the rate and how it is applied)".
    return this.page.getByRole('textbox', { name: /custom icr \(describe the rate/i });
  }

  get workOrdersTable(): Locator {
    // TODO: verify selector — may be a table with a caption or a labelled section
    return this.page.getByRole('table', { name: /work orders/i });
  }

  // ── Funder Contacts section (expandable) ─────────────────────────────────
  private readonly funderContactsTrigger: Locator = this.page.getByRole('button', {
    name: /funder contacts/i,
  });

  get contactsTable(): Locator {
    // Kendo grid does not expose an accessible table name; find the table that contains
    // the Email column header, which is unique to the Funder Contacts grid.
    return this.page.locator('table').filter({
      has: this.page.getByRole('columnheader', { name: /email/i }),
    });
  }

  get masterDataFormNote(): Locator {
    // The note text varies; match any visible note in the Funder Contacts section.
    return this.page.getByText(/funder contact|master data|select a funder/i).first();
  }

  private readonly addContactBtn: Locator = this.page.getByRole('button', { name: 'Add Contact' });
  private readonly exportToExcelBtn: Locator = this.page.getByRole('button', {
    name: /export to excel/i,
  });

  // ── Programmatic Information section (expandable) ────────────────────────
  private readonly programmaticInfoTrigger: Locator = this.page.getByRole('button', {
    name: /programmatic information/i,
  });

  // Technical Areas uses a Kendo multi-select combobox with "+ Add technical area…" placeholder.
  private readonly technicalAreasSelector: Locator = this.page.getByRole('combobox', { name: /add technical area/i });
  private readonly narrativeSummaryInput: Locator = this.page.getByLabel(/narrative\/summary/i);

  // ── Draft action bar ─────────────────────────────────────────────────────
  private readonly saveDraftBtn: Locator = this.page.getByRole('button', { name: 'Save Draft' });
  private readonly submitForApprovalBtn: Locator = this.page.getByRole('button', {
    name: 'Submit for Approval',
  });
  private readonly discardDraftBtn: Locator = this.page.getByRole('button', {
    name: 'Discard Draft',
  });

  get draftSavedConfirmation(): Locator {
    return this.page.getByText(/award draft saved successfully/i);
  }

  async dismissSaveDraftConfirmation(): Promise<void> {
    return runStep(this.page, 'Dismiss save draft confirmation', async () => {
      await this.page.getByRole('dialog').getByRole('button', { name: /^ok$/i }).click();
    });
  }

  get submissionConfirmation(): Locator {
    // After submission the app may show a toast, alert, or status banner.
    // Accept any of these common patterns; step 6 also verifies Pending status.
    return this.page
      .getByText(/submission confirmation|submitted for approval|award submitted|successfully submitted/i)
      .or(this.page.getByRole('alert'))
      .or(this.page.getByRole('status'));
  }

  // ── Active-award action bar ───────────────────────────────────────────────
  // "Save Changes" (not /save/i) to avoid matching "Save Draft" if both are ever
  // visible simultaneously, and to surface a clear error when the form is disabled.
  private readonly saveBtn: Locator = this.page.getByRole('button', { name: /save changes/i });
  private readonly clearChangesBtn: Locator = this.page.getByRole('button', {
    name: /clear changes/i,
  });

  // =========================================================================
  // expectLoaded
  // =========================================================================

  async expectLoaded(): Promise<void> {
    // TODO: verify this element is always present on the Award Information tab
    await assertions.visible(this.page, this.awardInfoTab, 'Award Information tab');
  }

  // =========================================================================
  // Oasis Award
  // =========================================================================

  async selectOasisAward(title: string): Promise<void> {
    return runStep(this.page, `Select Oasis Award: ${title}`, async () => {
      // `fill()` sets the value directly without firing keydown/keyup events.
      // The Oasis Award Title autocomplete listens to key events, so click to focus
      // then pressSequentially to simulate real character-by-character typing.
      await this.awardTitleInput.click();
      await this.awardTitleInput.pressSequentially(title, { delay: 150 });
      // After typing, the autocomplete fetches records from Oasis (up to 20 s).
      // Kendo AutoComplete renders suggestions as role="option" in a listbox popup;
      // fall back to .k-list-item class if the ARIA role is absent.
      const option = this.page
        .getByRole('option', { name: title })
        .or(this.page.locator('.k-list-item', { hasText: title }))
        .or(this.page.locator('li', { hasText: title }).first());
      await option.click({ timeout: 20_000 });
    });
  }

  async setOasisAwardNumber(number: string): Promise<void> {
    await actions.fill(
      this.page,
      this.page.getByLabel(/oasis award number/i),
      number,
      'Oasis Award Number',
    );
  }

  async setProjectStartDate(date: string): Promise<void> {
    return runStep(this.page, `Set Project Start Date: ${date}`, async () => {
      const field = this.page.getByLabel(/project start date/i);
      await field.fill(date);
      await field.press('Tab');
    });
  }

  async setProjectCloseDate(date: string): Promise<void> {
    return runStep(this.page, `Set Project Close Date: ${date}`, async () => {
      const field = this.page.getByLabel(/project close date/i);
      await field.fill(date);
      await field.press('Tab');
    });
  }

  // =========================================================================
  // Funder Information
  // =========================================================================

  async selectIsEgpafSubRecipient(value: 'Yes' | 'No'): Promise<void> {
    return runStep(this.page, `Select Is EGPAF sub-recipient: ${value}`, async () => {
      // The funder section can contain several radio groups; scope to the smallest div
      // that contains both the question text and the target radio to avoid ambiguity.
      const questionGroup = this.page.locator('div').filter({
        has: this.page.getByText('Is EGPAF a sub to another organization?', { exact: true }),
      }).filter({ has: this.page.getByRole('radio', { name: value }) }).last();
      await questionGroup.getByRole('radio', { name: value }).click();
    });
  }

  async selectPrimeFunder(funder: string): Promise<void> {
    return runStep(this.page, `Select Prime Funder: ${funder}`, async () => {
      // Only open the dropdown if it is not already open — clicking an open Kendo DropDownList
      // toggles it closed, which would hide the options we are about to click.
      const isExpanded = await this.primeFunderField.getAttribute('aria-expanded');
      if (isExpanded !== 'true') {
        await this.primeFunderField.click();
      }
      // Options load from an API after the dropdown opens; allow up to 30 s.
      await this.page.getByRole('option', { name: funder }).click({ timeout: 30_000 });
      // Funder selection triggers an Oasis API call that disables the action bar.
      // Wait for Save Draft to re-enable, confirming the form has settled.
      await assertions.enabled(this.page, this.saveDraftBtn, 'Save Draft', 30000);
    });
  }

  // =========================================================================
  // Award Details
  // =========================================================================

  async selectAwardType(type: string): Promise<void> {
    return runStep(this.page, `Select Award Type: ${type}`, async () => {
      await this.awardTypeControl.click();
      await this.page.getByRole('option', { name: type, exact: true }).click();
    });
  }

  async setAwardNickName(name: string): Promise<void> {
    return runStep(this.page, `Set Award Nick Name: ${name}`, async () => {
      // Use click + Ctrl+A + pressSequentially rather than fill() so that Angular's
      // Zone.js intercepts the keydown/keyup events and marks the FormControl dirty.
      // fill() sets the DOM value directly and may not trigger Angular's dirty tracking.
      await this.awardNickNameInput.click();
      await this.page.keyboard.press('Control+a');
      await this.awardNickNameInput.pressSequentially(name, { delay: 30 });
    });
  }

  async selectIsMultiYearProject(value: 'Yes' | 'No'): Promise<void> {
    return runStep(this.page, `Select Is multi-year project: ${value}`, async () => {
      await this.multiYearProjectRadio(value).click();
    });
  }

  async setHowManyYears(years: string): Promise<void> {
    await actions.fill(this.page, this.howManyYearsField, years, 'How many years');
  }

  async addCountry(country: string): Promise<void> {
    return runStep(this.page, `Add country: ${country}`, async () => {
      await this.countriesSelector.click();
      // Type to trigger the typeahead filter — the Kendo MultiSelect loads only a subset
      // of options on open; typing narrows the list to the matching entry.
      await this.countriesSelector.pressSequentially(country, { delay: 80 });
      // exact: true avoids matching partial names like "Equatorial Guinea" for "Guinea".
      await this.page.getByRole('option', { name: country, exact: true }).click({ timeout: 15_000 });
    });
  }

  async selectRegion(region: string): Promise<void> {
    return runStep(this.page, `Select region: ${region}`, async () => {
      await this.regionsSelector.click();
      // Type to trigger the typeahead filter — same pattern as addCountry.
      await this.regionsSelector.pressSequentially(region, { delay: 80 });
      await this.page.getByRole('option', { name: region, exact: true }).click({ timeout: 15_000 });
    });
  }

  async selectUseEgpafTemplate(value: 'Yes' | 'No'): Promise<void> {
    return runStep(this.page, `Select Use EGPAF Template: ${value}`, async () => {
      await this.useEgpafTemplateControl.click();
      await this.page.getByRole('option', { name: value }).click();
    });
  }

  // =========================================================================
  // Financial Information
  // =========================================================================

  async expandFinancialInformation(): Promise<void> {
    return runStep(this.page, 'Expand Financial Information', async () => {
      // Only click if not already expanded
      const isExpanded = await this.financialInfoTrigger.getAttribute('aria-expanded');
      if (isExpanded !== 'true') {
        await this.financialInfoTrigger.click();
      }
    });
  }

  async selectPaymentType(type: string): Promise<void> {
    return runStep(this.page, `Select Payment Type: ${type}`, async () => {
      await this.paymentTypeControl.click();
      await this.page.getByRole('option', { name: type }).click();
    });
  }

  async selectIndirectCostRate(rate: string): Promise<void> {
    return runStep(this.page, `Select Indirect Cost Rate: ${rate}`, async () => {
      await this.indirectCostRateControl.click();
      await this.page.getByRole('option', { name: rate }).click();
    });
  }

  async setCustomICRDescription(description: string): Promise<void> {
    await actions.fill(this.page, this.customICRDescriptionField, description, 'Custom ICR description');
  }

  async selectCurrency(currency: string): Promise<void> {
    return runStep(this.page, `Select Currency: ${currency}`, async () => {
      await this.currencyControl.click();
      await this.page.getByRole('option', { name: currency }).click();
    });
  }

  async selectBudgetFlexibility(value: string): Promise<void> {
    return runStep(this.page, `Select Budget Flexibility: ${value}`, async () => {
      await this.budgetFlexibilityControl.click();
      await this.page.getByRole('option', { name: value }).click();
    });
  }

  async selectUseEgpafTemplateInFinancial(value: 'Yes' | 'No'): Promise<void> {
    return runStep(this.page, `Select Use EGPAF Template (financial): ${value}`, async () => {
      // Control is a Kendo combobox in the Financial Information section, not a radio group.
      await this.useEgpafTemplateControl.click();
      await this.page.getByRole('option', { name: value }).click();
    });
  }

  // =========================================================================
  // Funder Contacts
  // =========================================================================

  async expandFunderContacts(): Promise<void> {
    return runStep(this.page, 'Expand Funder Contacts', async () => {
      const isExpanded = await this.funderContactsTrigger.getAttribute('aria-expanded');
      if (isExpanded !== 'true') {
        await this.funderContactsTrigger.click();
      }
    });
  }

  async clickAddContact(): Promise<void> {
    await actions.click(this.page, this.addContactBtn, 'Add Contact');
  }

  /** Fill all fields in the editable contact row that appears after clicking Add Contact. */
  async fillContactRow(opts: {
    name: string;
    title: string;
    email: string;
    role: string;
  }): Promise<void> {
    return runStep(this.page, `Fill contact row: ${opts.name}`, async () => {
      // TODO: verify that the editable row inputs have these labels/placeholders
      await this.page.getByLabel(/contact name/i).or(this.page.getByPlaceholder(/name/i)).fill(opts.name);
      await this.page.getByLabel(/contact title/i).or(this.page.getByPlaceholder(/title/i)).fill(opts.title);
      await this.page.getByLabel(/email/i).fill(opts.email);
      await this.page.getByLabel(/role/i).click();
      await this.page.getByRole('option', { name: opts.role }).click();
    });
  }

  /** Click the Save action on the editable contact row. */
  async saveContactRow(): Promise<void> {
    return runStep(this.page, 'Save contact row', async () => {
      // TODO: verify selector for the row-level save action
      await this.page.getByRole('button', { name: /^save$/i }).last().click();
    });
  }

  async clickExportToExcel(): Promise<void> {
    await actions.click(this.page, this.exportToExcelBtn, 'Export to Excel');
  }

  // =========================================================================
  // Programmatic Information
  // =========================================================================

  async expandProgrammaticInformation(): Promise<void> {
    return runStep(this.page, 'Expand Programmatic Information', async () => {
      const isExpanded = await this.programmaticInfoTrigger.getAttribute('aria-expanded');
      if (isExpanded !== 'true') {
        await this.programmaticInfoTrigger.click();
      }
    });
  }

  async openTechnicalAreasSelector(): Promise<void> {
    await actions.click(this.page, this.technicalAreasSelector, 'Technical Areas selector');
  }

  async selectTechnicalAreaOption(area: string): Promise<void> {
    return runStep(this.page, `Select technical area: ${area}`, async () => {
      await this.page.getByRole('option', { name: area }).click();
    });
  }

  async removeTechnicalAreaChip(area: string): Promise<void> {
    return runStep(this.page, `Remove technical area chip: ${area}`, async () => {
      // TODO: verify the chip remove button selector — common pattern: button with aria-label "Remove <area>"
      await this.page
        .getByRole('button', { name: new RegExp(`remove ${area}`, 'i') })
        .or(this.page.locator(`[aria-label="Remove ${area}"]`))
        .click();
    });
  }

  /** Returns all selected Technical Area chip labels for assertion. */
  get technicalAreaChips(): Locator {
    return this.page
      .locator('.field')
      .filter({ has: this.technicalAreasSelector })
      .locator('.line, li[class*="k-"], .k-chip, [class*="chip-label"]');
  }

  /**
   * Closes the Kendo MultiSelect dropdown and waits for the auto-save AJAX call to settle.
   * Technical Areas are wired outside Angular's reactive form; Kendo fires its own save
   * on the change event that is triggered when the dropdown is closed via Escape.
   * Must be called after selectTechnicalAreaOption() before navigating away.
   */
  async saveTechnicalAreaSelection(): Promise<void> {
    return runStep(this.page, 'Save Technical Area selection (Kendo auto-save)', async () => {
      // Start listening BEFORE triggering the close so the response is never missed.
      await Promise.all([
        this.page.waitForResponse(
          resp =>
            (resp.request().method() === 'PUT' ||
              resp.request().method() === 'PATCH' ||
              resp.request().method() === 'POST') &&
            resp.status() < 400,
          { timeout: 15_000 },
        ),
        // Escape closes the Kendo MultiSelect and fires its change event → auto-save AJAX.
        this.page.keyboard.press('Escape'),
      ]);
    });
  }

  async setNarrativeSummary(text: string): Promise<void> {
    await actions.fill(this.page, this.narrativeSummaryInput, text, 'Narrative/Summary');
  }

  // =========================================================================
  // Tab navigation
  // =========================================================================

  async clickFixedDeliverablesTab(): Promise<void> {
    await actions.click(this.page, this.fixedDeliverablesTab, 'Fixed Deliverables tab');
  }

  // =========================================================================
  // Draft action bar
  // =========================================================================

  async clickSaveDraft(): Promise<void> {
    await actions.click(this.page, this.saveDraftBtn, 'Save Draft');
  }

  async clickSubmitForApproval(): Promise<void> {
    await actions.click(this.page, this.submitForApprovalBtn, 'Submit for Approval');
  }

  /** Confirm the submit-for-approval dialog. */
  async confirmSubmitForApproval(): Promise<void> {
    return runStep(this.page, 'Confirm submit for approval', async () => {
      // TODO: verify dialog confirm button label
      await this.page
        .getByRole('dialog')
        .getByRole('button', { name: /confirm|yes|submit|ok/i })
        .click();
    });
  }

  async clickDiscardDraft(): Promise<void> {
    await actions.click(this.page, this.discardDraftBtn, 'Discard Draft');
  }

  /** Confirm the discard-draft dialog. */
  async confirmDiscardDraft(): Promise<void> {
    return runStep(this.page, 'Confirm discard draft', async () => {
      // TODO: verify dialog confirm button label
      await this.page
        .getByRole('dialog')
        .getByRole('button', { name: /confirm|yes|discard/i })
        .click();
    });
  }

  // =========================================================================
  // Active-award action bar
  // =========================================================================

  async clickSave(): Promise<void> {
    return runStep(this.page, 'Click Save Changes', async () => {
      // Assert enabled first — a disabled button silently does nothing on click.
      // The form is disabled when pristine (no changes) or invalid (required fields empty).
      await assertions.enabled(this.page, this.saveBtn, 'Save Changes', 10_000);
      // Wait for the save request to reach the server before returning.
      // Without this, a caller that navigates away immediately (e.g. awardList.goto())
      // may cancel the in-flight PUT/PATCH, leaving the server with the old value.
      await Promise.all([
        this.page.waitForResponse(
          resp =>
            (resp.request().method() === 'PUT' || resp.request().method() === 'PATCH') &&
            resp.status() < 400,
          { timeout: 15_000 },
        ),
        this.saveBtn.click(),
      ]);
    });
  }

  async clickClearChanges(): Promise<void> {
    await actions.click(this.page, this.clearChangesBtn, 'Clear Changes');
  }
}
