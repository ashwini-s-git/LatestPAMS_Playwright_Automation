// pages/auth/login.page.ts
import { type Page } from '@playwright/test';
import { BasePage } from '../base.page';
import { actions } from '../../support/actions';
import { assertions } from '../../support/assertions';

export default class LoginPage extends BasePage {
  readonly path = '/login';

  private readonly emailInput    = this.page.getByLabel('Email');
  private readonly passwordInput = this.page.getByLabel('Password');
  private readonly submitButton  = this.page.getByRole('button', { name: 'Login' });

  async expectLoaded(): Promise<void> {
    await assertions.visible(this.page, this.emailInput, 'email field');
  }

  async login(username: string, password: string): Promise<void> {
    await actions.fill(this.page, this.emailInput, username, 'email');
    await actions.fill(this.page, this.passwordInput, password, 'password');
    await actions.click(this.page, this.submitButton, 'Login button');
  }
}
