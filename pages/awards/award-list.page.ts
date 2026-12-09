// pages/awards/award-list.page.ts
import { type Locator, type Page } from '@playwright/test';
import { BasePage } from '../base.page';
import { actions } from '../../support/actions';
import { assertions } from '../../support/assertions';

export default class AwardListPage extends BasePage {
  // TODO: verify the actual /awards path in the PAMS application
  readonly path = '/awards';

  private readonly pageHeading: Locator = this.page.getByRole('heading', { name: /awards/i });
  private readonly addNewAwardBtn: Locator = this.page.getByRole('button', { name: 'Add New Award' });

  async expectLoaded(): Promise<void> {
    await assertions.visible(this.page, this.pageHeading, 'Awards page heading');
  }

  async clickAddNewAward(): Promise<void> {
    await actions.click(this.page, this.addNewAwardBtn, 'Add New Award');
  }

  /** Click an award title link to open that award's detail page. */
  async openAwardByTitle(title: string): Promise<void> {
    // TODO: verify whether awards are listed as links or rows — adjust role if needed
    const link = this.page.getByRole('link', { name: title });
    await actions.click(this.page, link, `Award title: ${title}`);
  }
}
