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
  private readonly awardInfoTab: Locator = this.page.getByRole('tab', { name: 'Award Information' });
  private readonly fixedDeliverablesTab: Locator = this.page.getByRole('tab', { name: 'Fixed Deliverables' });

  // ── Oasis Award selector ─────────────────────────────────────────────────
  // TODO: verify label — may be a combobox labelled differently
  private readonly oasisAwardInput: Locator = this.page.getByLabel(/oasis award/i);

  // ── Funder Information section ───────────────────────────────────────────
  // TODO: adjust selector if the section uses a different role/label
  private readonly funderInfoGroup: Locator = this.page.getByRole('group', {
    name: /funder information/i,
  });

  get primeFunderField(): Locator {
    // TODO: verify whether Prime Funder is a combobox or plain input
    return this.page.getByLabel(/prime funder/i);
  }

  // ── Award Details section ────────────────────────────────────────────────
  // TODO: Award Status is a read-only/disabled control, not a form input
  get awardStatusControl(): Locator {
    return this.page.getByLabel(/award status/i);
  }

  get awardStatusValue(): Locator {
    // TODO: verify selector for the displayed status text
    return this.page.locator('[data-field="award-status"], [aria-label*="Award Status"]').first();
  }

  get draftBanner(): Locator {
    // TODO: verify banner selector
    return this.page.getByText(/award status is managed by the approval workflow/i);
  }

  // TODO: adjust if Award Type is a native <select> — use actions.selectOption() instead
  private readonly awardTypeControl: Locator = this.page.getByLabel(/^award type/i);

  get awardTypeLocator(): Locator {
    return this.awardTypeControl;
  }

  private readonly awardNickNameInput: Locator = this.page.getByLabel(/award nick name/i);

  private readonly isMultiYearGroup: Locator = this.page.getByRole('group', {
    name: /is this a multi-year project/i,
  });

  get howManyYearsField(): Locator {
    return this.page.getByLabel(/how many years/i);
  }

  private readonly countriesSelector: Locator = this.page.getByLabel(/countries/i);
  private readonly regionsSelector: Locator = this.page.getByLabel(/regions/i);

  private readonly useEgpafTemplateGroup: Locator = this.page.getByRole('group', {
    name: /use egpaf financial reporting template/i,
  });

  // ── Financial Information section (expandable) ───────────────────────────
  // TODO: accordion trigger may be a button or a heading with a toggle
  private readonly financialInfoTrigger: Locator = this.page.getByRole('button', {
    name: /financial information/i,
  });

  get indirectCostRateControl(): Locator {
    return this.page.getByLabel(/indirect cost rate/i);
  }

  get customICRDescriptionField(): Locator {
    // TODO: verify label; visible only when Custom ICR is selected
    return this.page.getByLabel(/custom icr description/i);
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
    return this.page.getByRole('table', { name: /funder contacts/i }).or(
      this.page.locator('[aria-label*="Funder Contacts"] table'),
    );
  }

  get masterDataFormNote(): Locator {
    // TODO: verify text matches the actual note
    return this.page.getByText(/contacts are sourced from the backend master data form/i);
  }

  private readonly addContactBtn: Locator = this.page.getByRole('button', { name: 'Add Contact' });
  private readonly exportToExcelBtn: Locator = this.page.getByRole('button', {
    name: /export to excel/i,
  });

  // ── Programmatic Information section (expandable) ────────────────────────
  private readonly programmaticInfoTrigger: Locator = this.page.getByRole('button', {
    name: /programmatic information/i,
  });

  private readonly technicalAreasSelector: Locator = this.page.getByLabel(/technical areas/i);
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
    // TODO: verify toast/alert text
    return this.page.getByText(/draft saved/i);
  }

  get submissionConfirmation(): Locator {
    return this.page.getByText(/submission confirmation|submitted/i);
  }

  // ── Active-award action bar ───────────────────────────────────────────────
  private readonly saveBtn: Locator = this.page.getByRole('button', { name: /^save$/i });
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
      await this.oasisAwardInput.click();
      // Type a partial title to trigger the search, then click the matching option
      await this.oasisAwardInput.fill(title.slice(0, 25));
      await this.page.getByRole('option', { name: new RegExp(title.slice(0, 20), 'i') }).click();
    });
  }

  // =========================================================================
  // Funder Information
  // =========================================================================

  async selectIsEgpafSubRecipient(value: 'Yes' | 'No'): Promise<void> {
    return runStep(this.page, `Select Is EGPAF sub-recipient: ${value}`, async () => {
      await this.funderInfoGroup.getByRole('radio', { name: value }).click();
    });
  }

  async selectPrimeFunder(funder: string): Promise<void> {
    return runStep(this.page, `Select Prime Funder: ${funder}`, async () => {
      await this.primeFunderField.click();
      await this.page.getByRole('option', { name: funder }).click();
    });
  }

  // =========================================================================
  // Award Details
  // =========================================================================

  async selectAwardType(type: string): Promise<void> {
    return runStep(this.page, `Select Award Type: ${type}`, async () => {
      await this.awardTypeControl.click();
      await this.page.getByRole('option', { name: type }).click();
    });
  }

  async setAwardNickName(name: string): Promise<void> {
    await actions.fill(this.page, this.awardNickNameInput, name, 'Award Nick Name');
  }

  async selectIsMultiYearProject(value: 'Yes' | 'No'): Promise<void> {
    return runStep(this.page, `Select Is multi-year project: ${value}`, async () => {
      await this.isMultiYearGroup.getByRole('radio', { name: value }).click();
    });
  }

  async setHowManyYears(years: string): Promise<void> {
    await actions.fill(this.page, this.howManyYearsField, years, 'How many years');
  }

  async addCountry(country: string): Promise<void> {
    return runStep(this.page, `Add country: ${country}`, async () => {
      await this.countriesSelector.click();
      await this.page.getByRole('option', { name: country }).click();
    });
  }

  async selectRegion(region: string): Promise<void> {
    return runStep(this.page, `Select region: ${region}`, async () => {
      await this.regionsSelector.click();
      await this.page.getByRole('option', { name: region }).click();
    });
  }

  async selectUseEgpafTemplate(value: 'Yes' | 'No'): Promise<void> {
    return runStep(this.page, `Select Use EGPAF Template: ${value}`, async () => {
      await this.useEgpafTemplateGroup.getByRole('radio', { name: value }).click();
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
      await this.page.getByLabel(/payment type/i).click();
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
      await this.page.getByLabel(/currency/i).click();
      await this.page.getByRole('option', { name: currency }).click();
    });
  }

  async selectBudgetFlexibility(value: string): Promise<void> {
    return runStep(this.page, `Select Budget Flexibility: ${value}`, async () => {
      await this.page.getByLabel(/budget flexibility/i).click();
      await this.page.getByRole('option', { name: value }).click();
    });
  }

  async selectUseEgpafTemplateInFinancial(value: 'Yes' | 'No'): Promise<void> {
    return runStep(this.page, `Select Use EGPAF Template (financial): ${value}`, async () => {
      // TODO: verify whether this control is in Financial Information or Award Details
      await this.useEgpafTemplateGroup.getByRole('radio', { name: value }).click();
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
    // TODO: verify chip container selector
    return this.page.locator('[aria-label*="Technical Areas"] [role="listitem"]').or(
      this.page.getByTestId('technical-area-chip'),
    );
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
        .getByRole('button', { name: /confirm|yes|submit/i })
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
    await actions.click(this.page, this.saveBtn, 'Save');
  }

  async clickClearChanges(): Promise<void> {
    await actions.click(this.page, this.clearChangesBtn, 'Clear Changes');
  }
}
