// pages/awards/award-list.page.ts
import { type Locator, type Page } from '@playwright/test';
import { BasePage } from '../base.page';
import { actions } from '../../support/actions';
import { assertions } from '../../support/assertions';
import { runStep } from '../../support/error-handler';

export default class AwardListPage extends BasePage {
  readonly path = '/dashboard';

  private readonly pageHeading: Locator = this.page.getByRole('heading', { name: /awards/i });
  private readonly addNewAwardBtn: Locator = this.page.getByRole('button', { name: 'Add New Award' });
  private readonly awardSearchInput: Locator = this.page.getByRole('textbox', { name: 'Search' });

  async expectLoaded(): Promise<void> {
    await assertions.visible(this.page, this.pageHeading, 'Awards page heading');
  }

  async clickAddNewAward(): Promise<void> {
    await actions.click(this.page, this.addNewAwardBtn, 'Add New Award');
  }

  /** Navigate to an award's detail page by searching the list and following the row link. */
  async openAwardByTitle(title: string): Promise<void> {
    await actions.fill(this.page, this.awardSearchInput, title, 'award search');
    return runStep(this.page, `Open award: ${title}`, async () => {
      const row = this.page.getByRole('row').filter({ hasText: title });
      // The row uses an invisible overlay anchor (.doclink); read its href and navigate directly.
      const href = await row.getByRole('link').first().getAttribute('href');
      if (!href) throw new Error(`No navigation link found for award: ${title}`);
      await this.page.goto(href);
    });
  }
}
