import type { Worker } from '@playwright/test';
import { addDays, getToday } from '../src/utils/dates.ts';
import { expect, test } from './fixtures.ts';

// The dist-e2e build is given the permission. In this one it stays optional, as in the store.
test.use({ buildDirectory: 'dist-e2e-optional' });

const readSynced = (serviceWorker: Worker) =>
  serviceWorker.evaluate(() =>
    chrome.storage.sync.get<{
      preferences: { towns: string[]; notify: boolean };
      'saved:1/N/26/1': { reminders: string[] };
    }>(null)
  );

test('a new town on a computer without notifications keeps them on for the others', async ({
  extension,
  setPreferences
}) => {
  await setPreferences({ towns: ['Rijeka'], notify: true });
  const page = await extension.context.newPage();
  await page.goto(`${extension.url}/options.html`);
  await expect(
    page.getByRole('checkbox', { name: /Javi mi/ })
  ).not.toBeChecked();
  await page.getByLabel('Mjesto rada').fill('Split');
  await page.keyboard.press('Enter');
  await expect(page.getByRole('status')).toContainText('Spremljeno');

  expect((await readSynced(extension.serviceWorker)).preferences).toMatchObject(
    { towns: ['Rijeka', 'Split'], notify: true }
  );
});

test('a computer without notifications leaves the reminder to the others', async ({
  extension,
  openPopup,
  setPreferences,
  runBackgroundCheck
}) => {
  const reminders = [getToday(), addDays(getToday(), 5)];

  await setPreferences({ notify: true });
  await runBackgroundCheck();
  await extension.serviceWorker.evaluate(async days => {
    const { job_cache: cache } = await chrome.storage.local.get<{
      job_cache: { jobs: { code: string }[] };
    }>('job_cache');
    const job = cache.jobs.find(({ code }) => code === '1/N/26/1');

    await chrome.storage.sync.set({
      'saved:1/N/26/1': { job, reminders: days }
    });
  }, reminders);
  await runBackgroundCheck();
  const popup = await openPopup();

  await expect(popup.locator('.saved')).toContainText(
    'Bez obavijesti nema podsjetnika prije roka.'
  );
  expect(
    (await readSynced(extension.serviceWorker))['saved:1/N/26/1'].reminders
  ).toEqual(reminders);
});
