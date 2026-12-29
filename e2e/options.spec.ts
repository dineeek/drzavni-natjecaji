import { INTERNAL_AD_ID } from '../src/utils/parse-jobs.ts';
import { expect, RECORDS, test } from './fixtures.ts';
import { createRecord } from './selekcija-server.ts';

test('settings are saved at once and can be removed', async ({ extension }) => {
  const page = await extension.context.newPage();
  const status = page.getByRole('status');

  await page.goto(`${extension.url}/options.html`);
  await page.getByLabel('Mjesto rada').fill('Rijeka');
  await page.keyboard.press('Enter');
  await expect(status).toContainText('Spremljeno');
  await page.getByRole('checkbox', { name: /VSS/ }).check();
  await page.getByRole('checkbox', { name: /Javi mi/ }).click();
  await expect(page.getByRole('checkbox', { name: /Javi mi/ })).toBeChecked();
  await page.reload();

  await expect(page.getByRole('listitem')).toHaveText(['Rijeka 2']);
  await expect(page.getByRole('checkbox', { name: /VSS/ })).toBeChecked();
  await expect(page.getByRole('checkbox', { name: /Javi mi/ })).toBeChecked();

  await page.getByRole('button', { name: 'Ukloni: Rijeka' }).click();
  await page.reload();

  await expect(page.getByRole('checkbox', { name: /VSS/ })).toBeChecked();
  await expect(page.getByRole('listitem')).toHaveCount(0);
});

test('an everyday word shows what it finds', async ({ extension }) => {
  const page = await extension.context.newPage();
  const status = page.getByRole('status');

  await page.goto(`${extension.url}/options.html`);
  await expect(status).toBeEmpty();
  await page.getByRole('combobox', { name: 'Posao' }).fill('informatika');
  await page.keyboard.press('Enter');

  await expect(page.getByRole('listitem')).toHaveText(['informatika 1']);
  await expect(status).toContainText('1 natječaj za Vas');
  await expect(status).toContainText('Informatički tehničar');

  await page.getByRole('button', { name: 'Ukloni: informatika' }).click();
  await page
    .getByRole('combobox', { name: 'Posao' })
    .fill('pilot, referent, Pilot');
  await page.keyboard.press('Enter');

  await expect(page.getByRole('listitem')).toHaveText([
    'pilot 0',
    'Referent 1'
  ]);
  await page.getByRole('button', { name: 'Ukloni: Referent' }).click();
  await expect(status).toContainText('Trenutačno nema natječaja za Vas');
});

test('a field of study finds the jobs that ask for it', async ({
  server,
  extension,
  runBackgroundCheck
}) => {
  server.serve([
    ...RECORDS,
    createRecord({
      SifraNatjecaja: '1/N/26/7',
      RadnoMjestoNaziv: 'viši savjetnik',
      StrucnaSprema: 'Razina 7.1.st HKO-a (VSS)',
      Podrucje: '3176A070-2203-4A9F-BAAE-1FB0CE17B39C',
      Polje: 'AEE4FC64-3ED2-437C-8EB3-633BFDE6DCEB',
      Zanimanje: null
    })
  ]);
  await runBackgroundCheck();
  const page = await extension.context.newPage();
  await page.goto(`${extension.url}/options.html`);
  await page.getByRole('combobox', { name: 'Struka' }).fill('pravo');
  await page.keyboard.press('Enter');

  await expect(page.getByRole('listitem')).toHaveText(['Pravo 1']);
  await page.getByRole('combobox', { name: 'Struka' }).fill('pravnik');
  await page.keyboard.press('Enter');
  await expect(page.getByRole('alert')).toHaveText(/Odaberite struku s popisa/);
  await expect(page.getByRole('listitem')).toHaveCount(1);
  await expect(page.getByRole('status')).toContainText('Viši savjetnik');
});

test('internal ads appear only when they are switched on', async ({
  server,
  extension,
  openPopup,
  runBackgroundCheck
}) => {
  server.serve([
    ...RECORDS,
    createRecord({
      SifraNatjecaja: '1/IO/26/9',
      VrstaNatjecajaID: INTERNAL_AD_ID
    })
  ]);
  await runBackgroundCheck();
  const popup = await openPopup();
  await expect(popup.locator('.job')).toHaveCount(3);

  const page = await extension.context.newPage();
  const checkbox = page.getByRole('checkbox', { name: /interne oglase/ });
  await page.goto(`${extension.url}/options.html`);
  await checkbox.check();
  await expect(page.getByRole('status')).toContainText('Spremljeno');
  await popup.reload();
  await expect(popup.locator('.job')).toHaveCount(4);
  await expect(popup.locator('.tag')).toHaveText(['interni oglas']);

  await popup
    .locator('.job', { hasText: 'interni oglas' })
    .locator('.star')
    .click();
  await checkbox.uncheck();
  await popup.reload();
  await expect(popup.locator('.job')).toHaveCount(4);
  await expect(popup.locator('.saved .job')).toContainText('još 5 dana');
});

test('an open settings page keeps a change made on another computer', async ({
  extension,
  setPreferences
}) => {
  const page = await extension.context.newPage();
  await page.goto(`${extension.url}/options.html`);
  await expect(page.getByRole('heading', { level: 1 })).toBeVisible();
  await setPreferences({ towns: ['Zadar'], notify: true });
  await expect(page.getByRole('listitem')).toHaveText(['Zadar 0']);
  await page.getByLabel('Mjesto rada').fill('Rijeka');
  await page.keyboard.press('Enter');
  await expect(page.getByRole('status')).toContainText('Spremljeno');

  expect(
    await extension.serviceWorker.evaluate(() =>
      chrome.storage.sync.get('preferences')
    )
  ).toMatchObject({
    preferences: { towns: ['Zadar', 'Rijeka'], notify: true }
  });
});
