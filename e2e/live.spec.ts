import { expect, test } from '@playwright/test';
import { EMPTY_PREFERENCES } from '../src/utils/preferences.ts';
import { buildOpenJobsUrl } from '../src/utils/fetch-jobs.ts';
import { isMatch } from '../src/utils/match-job.ts';
import { parseJobs } from '../src/utils/parse-jobs.ts';
import { type IExtension, openExtension } from './open-extension.ts';

const PREFERENCES = {
  ...EMPTY_PREFERENCES,
  towns: ['Rijeka', 'Split'],
  educationLevels: ['master' as const]
};

let extension: IExtension;

const fetchJobs = async () => {
  const response = await fetch(buildOpenJobsUrl());

  return parseJobs(await response.json());
};

test.beforeEach(async () => {
  extension = await openExtension('dist');
});

test.afterEach(async () => {
  await extension.context.close();
});

test('popup shows every open job with the matches first', async () => {
  const jobs = await fetchJobs();
  const matches = jobs.filter(job => isMatch(job, PREFERENCES));
  const popup = await extension.context.newPage();

  await extension.serviceWorker.evaluate(
    preferences => chrome.storage.sync.set({ preferences }),
    PREFERENCES
  );
  await popup.goto(`${extension.url}/popup.html`);

  await expect(popup.locator('.matches .job')).toHaveCount(matches.length);
  await expect(popup.locator('.job')).toHaveCount(jobs.length);
  await popup.screenshot({ path: 'tmp/popup-live.png' });
  await popup.emulateMedia({ colorScheme: 'dark' });
  await popup.screenshot({ path: 'tmp/popup-live-dark.png' });
});

test('job link opens the official job page', async () => {
  const [job] = await fetchJobs();
  const page = await extension.context.newPage();

  await page.goto(job.url);

  await expect(page.getByText(`JAVNI NATJEČAJ ${job.code}`)).toBeVisible({
    timeout: 20_000
  });
});

test('settings page renders', async () => {
  const page = await extension.context.newPage();

  await page.setViewportSize({ width: 520, height: 900 });
  await page.goto(`${extension.url}/options.html`);
  await expect(page.getByRole('heading', { level: 1 })).toHaveText('Postavke');
  await page.screenshot({ path: 'tmp/settings-live.png' });
});
