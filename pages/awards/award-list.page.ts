// pages/awards/award-list.page.ts
import { type Locator, type Page } from '@playwright/test';
import { BasePage } from '../base.page';
import { actions } from '../../support/actions';
import { assertions } from '../../support/assertions';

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

  /** Click an award title link to open that award's detail page. */
  async openAwardByTitle(title: string): Promise<void> {
    await actions.fill(this.page, this.awardSearchInput, title, 'award search');
    const row = this.page.getByRole('row').filter({ hasText: title });
    const link = row.getByRole('link').first();
    await actions.click(this.page, link, `Award title: ${title}`);
  }
}
