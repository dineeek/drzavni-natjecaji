import { type BrowserContext, chromium, expect, test } from '@playwright/test';
import { resolve } from 'node:path';
import { buildOpenJobsUrl } from '../src/utils/fetch-jobs.ts';
import { isMatch } from '../src/utils/match-job.ts';
import { parseJobs } from '../src/utils/parse-jobs.ts';

const EXTENSION_DIR = resolve(import.meta.dirname, '../dist');

let context: BrowserContext;

test.beforeEach(async () => {
  context = await chromium.launchPersistentContext('', {
    channel: 'chromium',
    args: [
      `--disable-extensions-except=${EXTENSION_DIR}`,
      `--load-extension=${EXTENSION_DIR}`
    ]
  });
});

test.afterEach(async () => {
  await context.close();
});

test('extension loads every open job from selekcija.gov.hr', async () => {
  const response = await fetch(buildOpenJobsUrl());
  const openJobCount = (await response.json()).Records.length;
  const serviceWorker =
    context.serviceWorkers()[0] ??
    (await context.waitForEvent('serviceworker'));

  await expect
    .poll(() =>
      serviceWorker.evaluate(async () => {
        const { job_cache: cache } = await chrome.storage.local.get<{
          job_cache?: { jobs: unknown[] };
        }>('job_cache');

        return cache?.jobs.length;
      })
    )
    .toBe(openJobCount);

  const popup = await context.newPage();

  await popup.setViewportSize({ width: 400, height: 600 });
  await popup.goto(
    `chrome-extension://${new URL(serviceWorker.url()).host}/popup.html`
  );

  await expect(popup.getByRole('listitem')).toHaveCount(openJobCount);
  await popup.screenshot({ path: 'tmp/popup-live.png' });
});

test('job link opens the official job page', async () => {
  const response = await fetch(buildOpenJobsUrl());
  const [job] = parseJobs(await response.json());
  const page = await context.newPage();

  await page.goto(job.url);

  await expect(page.getByText(`JAVNI NATJEČAJ ${job.code}`)).toBeVisible({
    timeout: 20_000
  });
});

test('settings move matching jobs to the top of the popup', async () => {
  const response = await fetch(buildOpenJobsUrl());
  const jobs = parseJobs(await response.json());
  const matches = jobs.filter(job =>
    isMatch(job, {
      towns: ['Zagreb'],
      educationLevels: ['master'],
      keywords: []
    })
  );
  const serviceWorker =
    context.serviceWorkers()[0] ??
    (await context.waitForEvent('serviceworker'));
  const extensionUrl = `chrome-extension://${new URL(serviceWorker.url()).host}`;
  const page = await context.newPage();

  await page.setViewportSize({ width: 520, height: 760 });
  await page.goto(`${extensionUrl}/options.html`);
  await page.getByRole('combobox').first().fill('Zagreb');
  await page.keyboard.press('Enter');
  await page.getByRole('checkbox', { name: /VSS/ }).check();
  await expect(page.getByRole('status')).not.toBeEmpty();
  await page.screenshot({ path: 'tmp/settings-live.png' });
  await page.reload();
  await expect(page.getByRole('checkbox', { name: /VSS/ })).toBeChecked();

  await page.setViewportSize({ width: 400, height: 600 });
  await page.goto(`${extensionUrl}/popup.html`);

  await expect(page.locator('.matches li')).toHaveCount(matches.length);
  await expect(page.getByRole('listitem')).toHaveCount(jobs.length);
  await page.screenshot({ path: 'tmp/popup-live.png' });
});
