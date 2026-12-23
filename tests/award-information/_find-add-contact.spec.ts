// TEMPORARY exploration spec — delete after TC016 is fixed
import { test } from '../../fixtures';
import AwardInformationPage from '../../pages/awards/award-information.page';

const CANDIDATES = [
  '/awards/e6YW8rAXm7M4EImu6Vs2QGA',
  '/awards/eeQVhUgyK-IaiWj-vRxg9JA',
  '/awards/e0BRzvvrIZ8Seq5V62FkiOw',
  '/awards/eXkVb0nNKW1L-lvpRHotxfw',
  '/awards/ePwzEJo8ldYnaBABivAMmcQ',
  '/awards/esv_seyqasvmxnaNNacxeIA',
  '/awards/e912eH98oaz_xyUoSgvS3EQ',
  '/awards/eK1p6yetynyd76ZnoEobXlg',
];

test('EXPLORE4: get nick names from breadcrumb @explore', async ({ page, log }) => {
  const BASE_URL = 'https://ams-dev.azurewebsites.net';
  const awardInfo = new AwardInformationPage(page);

  for (const path of CANDIDATES) {
    await page.goto(`${BASE_URL}${path}`);
    await awardInfo.expectLoaded();

    // Nick name appears as the second breadcrumb item after the top nav
    // Pattern from EXPLORE3: nav items are ["HOME...", "<nick name>", "Award Information..."]
    const nickInput = page.locator('input#nick');
    const nickValue = await nickInput.inputValue().catch(() => '');

    // Fall back: breadcrumb anchor that is NOT "Home" and NOT a tab name
    const breadcrumbLinks = await page.locator('nav a, .breadcrumb a, [class*="breadcrumb"] a').allTextContents();
    const awardCrumb = breadcrumbLinks.find(t =>
      t.trim() && !/^home$/i.test(t.trim()) && !/^(award information|budget|fixed deliverable|staffing)/i.test(t.trim())
    ) ?? '';

    // Also try the page sub-header / award title line
    const subHeader = await page.locator('[class*="award-title"], [class*="page-title"], h1, h2').first().textContent().catch(() => '');

    log.info(`href=${path} | nick_input="${nickValue}" | breadcrumb="${awardCrumb.trim()}" | subHeader="${subHeader?.trim()}"`);
  }
});
