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

test('every job in the popup matches its official details', async () => {
  test.setTimeout(120_000);

  const list = await (await fetch(buildOpenJobsUrl())).json();
  const popup = await extension.context.newPage();
  await popup.goto(`${extension.url}/popup.html`);
  await expect(popup.locator('.job')).toHaveCount(list.Records.length);

  const readOfficialRow = async (record: { ID: string }) => {
    const response = await fetch(
      new URL(
        '../SkupiDetaljeObjavljenogNatjecaja/',
        buildOpenJobsUrl().split('?')[0]
      ),
      {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ NatjecajID: record.ID })
      }
    );
    const details = await response.json();
    const [day, month] = details.RokZaPrijavu.split('.').map(Number);
    const pay =
      details.Koeficijent *
      Number(details.Osnovica.replace(',', '')) *
      (details.Vjezbenik ? 0.9 : 1) *
      ((details.BrojRadnihSati ?? 8) / 8);

    return [
      details.Sifra.replaceAll('/', '-'),
      details.MjestoRada.trim(),
      `do ${day}. ${month}.`,
      details.VrstaRadnogOdnosa === 'Određeno',
      Math.round(pay)
    ].join(' | ');
  };
  const officialRows: string[] = [];

  for (let start = 0; start < list.Records.length; start += 5) {
    officialRows.push(
      ...(await Promise.all(
        list.Records.slice(start, start + 5).map(readOfficialRow)
      ))
    );
  }

  const popupRows = await popup.locator('.job').evaluateAll(rows =>
    rows.map(row => {
      const readText = (selector: string) =>
        row.querySelector(selector)?.textContent ?? '';

      return [
        row.querySelector('a')?.href.split('/').at(-1),
        readText('.town'),
        readText('.note'),
        readText('.detail').includes('na određeno'),
        Number(readText('.pay').replace(/\D/g, ''))
      ].join(' | ');
    })
  );

  expect(popupRows.sort()).toEqual(officialRows.sort());
});
