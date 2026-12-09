// pages/awards/fixed-deliverables.page.ts
// Page object for the Fixed Deliverables tab on the Award detail view.
// Navigation: AwardInformationPage.clickFixedDeliverablesTab() → this page.
import { type Locator, type Page } from '@playwright/test';
import { BasePage } from '../base.page';
import { actions } from '../../support/actions';
import { assertions } from '../../support/assertions';
import { runStep } from '../../support/error-handler';

export default class FixedDeliverablesPage extends BasePage {
  // Not navigated to directly — always reached via tab click
  readonly path = '/awards/fixed-deliverables';

  // ── Page-level elements ───────────────────────────────────────────────────
  // TODO: verify the guidance text selector
  get guidanceText(): Locator {
    return this.page.getByText(
      /every non-pbf deliverable owed under this award/i,
    );
  }

  // ── Filters ───────────────────────────────────────────────────────────────
  get statusFilter(): Locator {
    return this.page.getByLabel(/^status/i);
  }

  get deliverableTypeFilter(): Locator {
    return this.page.getByLabel(/deliverable type/i);
  }

  get egpafPocFilter(): Locator {
    return this.page.getByLabel(/egpaf poc/i);
  }

  // ── Toolbar buttons ───────────────────────────────────────────────────────
  private readonly addBulkDeliverablesBtn: Locator = this.page.getByRole('button', {
    name: /add bulk deliverables/i,
  });

  private readonly addDeliverableBtn: Locator = this.page.getByRole('button', {
    name: /add deliverable/i,
  });

  private readonly exportToExcelBtn: Locator = this.page.getByRole('button', {
    name: /export to excel/i,
  });

  // ── Grid ─────────────────────────────────────────────────────────────────
  get grid(): Locator {
    // TODO: verify grid selector — may be a table or a data-grid component
    return this.page
      .getByRole('grid', { name: /deliverables/i })
      .or(this.page.getByRole('table', { name: /deliverables/i }));
  }

  // ── Below-grid note ───────────────────────────────────────────────────────
  get belowGridNote(): Locator {
    // TODO: verify text matches the actual note
    return this.page.getByText(/deliverable ids are 3-digit, sequential and system-generated/i);
  }

  // =========================================================================
  // expectLoaded
  // =========================================================================

  async expectLoaded(): Promise<void> {
    await assertions.visible(this.page, this.guidanceText, 'Fixed Deliverables guidance text');
  }

  // =========================================================================
  // Actions
  // =========================================================================

  async clickAddDeliverable(): Promise<void> {
    await actions.click(this.page, this.addDeliverableBtn, 'Add Deliverable');
  }

  async clickAddBulkDeliverables(): Promise<void> {
    await actions.click(this.page, this.addBulkDeliverablesBtn, 'Add Bulk Deliverables');
  }

  async clickExportToExcel(): Promise<void> {
    await actions.click(this.page, this.exportToExcelBtn, 'Export to Excel');
  }

  /** Fill the Add Deliverable dialog and submit. */
  async addDeliverable(opts: {
    title: string;
    deliverableType: string;
    awardYear: string;
    dueDateOffset: number; // days from today
    egpafPoc: string;
    sourceType: string;
    sourceReference: string;
  }): Promise<void> {
    return runStep(this.page, `Add deliverable: ${opts.title}`, async () => {
      const dialog = this.page.getByRole('dialog');

      // TODO: verify field labels in the dialog
      await dialog.getByLabel(/title/i).fill(opts.title);

      await dialog.getByLabel(/deliverable type/i).click();
      await this.page.getByRole('option', { name: opts.deliverableType }).click();

      await dialog.getByLabel(/award year/i).click();
      await this.page.getByRole('option', { name: opts.awardYear }).click();

      // Set due date as today + offset
      const dueDate = new Date();
      dueDate.setDate(dueDate.getDate() + opts.dueDateOffset);
      const dueDateStr = dueDate.toLocaleDateString('en-US');
      await dialog.getByLabel(/due date/i).fill(dueDateStr);

      await dialog.getByLabel(/egpaf poc/i).click();
      await this.page.getByRole('option', { name: opts.egpafPoc }).click();

      await dialog.getByLabel(/source type/i).click();
      await this.page.getByRole('option', { name: opts.sourceType }).click();

      await dialog.getByLabel(/source\/reference/i).click();
      await this.page.getByRole('option', { name: opts.sourceReference }).click();

      await dialog.getByRole('button', { name: 'Add Deliverable' }).click();
    });
  }

  /** Check whether a row with the given title exists in the grid. */
  deliverableRowByTitle(title: string): Locator {
    return this.grid.getByRole('row', { name: new RegExp(title, 'i') });
  }
}
