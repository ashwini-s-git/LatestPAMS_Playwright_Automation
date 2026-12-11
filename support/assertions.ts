// support/assertions.ts
// Reusable web-first assertions (auto-retrying, no fixed sleeps). Business outcomes are asserted in specs via these.
import { expect, type Locator, type Page } from '@playwright/test';
import { runStep } from './error-handler';

export const assertions = {
  visible: (page: Page, target: Locator, name: string) =>
    runStep(page, `Expect ${name} visible`, () => expect(target).toBeVisible()),

  hidden: (page: Page, target: Locator, name: string) =>
    runStep(page, `Expect ${name} hidden`, () => expect(target).toBeHidden()),

  text: (page: Page, target: Locator, expected: string | RegExp, name: string) =>
    runStep(page, `Expect ${name} text`, () => expect(target).toHaveText(expected)),

  containsText: (page: Page, target: Locator, expected: string | RegExp, name: string) =>
    runStep(page, `Expect ${name} contains text`, () => expect(target).toContainText(expected)),

  count: (page: Page, target: Locator, expected: number, name: string) =>
    runStep(page, `Expect ${name} count = ${expected}`, () => expect(target).toHaveCount(expected)),

  url: (page: Page, expected: string | RegExp) =>
    runStep(page, `Expect URL ${expected}`, () => expect(page).toHaveURL(expected)),

  title: (page: Page, expected: string | RegExp) =>
    runStep(page, `Expect title ${expected}`, () => expect(page).toHaveTitle(expected)),

  enabled: (page: Page, target: Locator, name: string, timeout = 5000) =>
    runStep(page, `Expect ${name} enabled`, () => expect(target).toBeEnabled({ timeout })),
};
