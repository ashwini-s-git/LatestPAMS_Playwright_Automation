import { type Locator, type Page } from '@playwright/test';
import { BasePage } from '../base.page';
import { actions } from '../../support/actions';
import { assertions } from '../../support/assertions';

export default class BudgetPage extends BasePage {
  readonly path: string;

  private readonly budgetTab: Locator = this.page.getByRole('link', { name: 'Budget' });
  private readonly awardInformationTab: Locator = this.page.getByRole('link', {
    name: 'Award Information',
  });
  private readonly budgetHeading: Locator = this.page.getByText(/^Current Budget\b/i);
  private readonly personnelBudgetInput: Locator = this.page.locator('#bd-line-1');
  private readonly obligatedAmountInput: Locator = this.page.locator('#bd-obl');
  private readonly saveDraftButton: Locator = this.page.getByRole('button', { name: 'Save Draft' });
  private readonly saveConfirmationDialog: Locator = this.page.getByRole('dialog', {
    name: 'Success',
  });

  constructor(page: Page) {
    super(page);
    const awardPath = new URL(page.url()).pathname.match(/^\/awards\/[^/]+/);
    if (!awardPath) {
      throw new Error('BudgetPage requires an open award.');
    }
    this.path = `${awardPath[0]}/budget`;
  }

  async expectLoaded(): Promise<void> {
    await assertions.visible(this.page, this.budgetHeading, 'Budget page');
  }

  async open(): Promise<void> {
    await actions.click(this.page, this.budgetTab, 'Budget tab');
    await this.expectLoaded();
  }

  async setPersonnelBudget(amount: string): Promise<void> {
    await actions.fill(this.page, this.personnelBudgetInput, amount, 'Personnel budget');
  }

  async setObligatedAmount(amount: string): Promise<void> {
    await actions.fill(this.page, this.obligatedAmountInput, amount, 'Obligated Amount');
  }

  async saveDraft(): Promise<void> {
    await actions.click(this.page, this.saveDraftButton, 'Save Budget Draft');
    await assertions.visible(
      this.page,
      this.saveConfirmationDialog.getByText('Budget saved.'),
      'Budget saved confirmation',
    );
    await actions.click(
      this.page,
      this.saveConfirmationDialog.getByRole('button', { name: 'OK' }),
      'Dismiss budget saved confirmation',
    );
  }

  async returnToAwardInformation(): Promise<void> {
    await actions.click(this.page, this.awardInformationTab, 'Award Information tab');
    await this.page.waitForURL((url) => url.pathname.endsWith('/information'));
  }
}
