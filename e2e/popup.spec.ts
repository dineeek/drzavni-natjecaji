import type { Worker } from '@playwright/test';
import { addDays, formatDay, getToday } from '../src/utils/dates.ts';
import { evaluateInTarget } from './cdp-target.ts';
import { expect, RECORDS, test } from './fixtures.ts';
import { createRecord } from './selekcija-server.ts';

const [INSPECTOR, CLERK, TECHNICIAN] = RECORDS;

const NEW_BADGE_COLOR = [179, 38, 30, 255];
const SEEN_BADGE_COLOR = [94, 94, 89, 255];

const readBadge = (serviceWorker: Worker) =>
  serviceWorker.evaluate(async () => [
    await chrome.action.getBadgeText({}),
    await chrome.action.getBadgeBackgroundColor({})
  ]);

test('first opening leads to the settings where a place can be added', async ({
  extension,
  openPopup
}) => {
  const popup = await openPopup();

  await expect(popup.getByRole('heading', { level: 1 })).toHaveText(
    'Koji posao tražite?'
  );
  await expect(popup.getByRole('heading', { level: 2 })).toHaveText(
    '3 otvorena natječaja'
  );
  await expect(popup.getByRole('listitem')).toHaveCount(3);

  const [settings] = await Promise.all([
    extension.context.waitForEvent('page'),
    popup.getByRole('button', { name: 'Postavi', exact: true }).click()
  ]);

  await settings.getByLabel('Mjesto rada').fill('Rijeka');
  await settings.keyboard.press('Enter');
  await expect(settings.getByRole('listitem')).toHaveText(['Rijeka 2']);
  await popup.reload();

  await expect(popup.getByRole('heading', { level: 1 })).toHaveText(
    '2 nova natječaja za Vas'
  );
});

test('matches come first and are new only once', async ({
  extension,
  openPopup,
  setPreferences
}) => {
  const badge = () => readBadge(extension.serviceWorker);

  await setPreferences({ towns: ['rijeka'] });
  await expect.poll(badge).toEqual(['2', NEW_BADGE_COLOR]);
  const popup = await openPopup();
  const match = popup.locator('.matches .job').first();

  await expect(popup.getByRole('heading', { level: 1 })).toHaveText(
    '2 nova natječaja za Vas'
  );
  await expect(match).toContainText('Inspektor');
  await expect(match).toContainText('Općinski sud u Rijeci · VSS · još 5 dana');
  await expect(match).toContainText('2.122 €');
  await expect(popup.getByRole('heading', { level: 2 })).toHaveText(
    '1 ostali natječaj'
  );
  await expect.poll(badge).toEqual(['2', SEEN_BADGE_COLOR]);

  await popup.reload();

  await expect(popup.getByRole('heading', { level: 1 })).toHaveText(
    '2 natječaja za Vas'
  );
});

test('a week without a match says so', async ({
  openPopup,
  setPreferences
}) => {
  await setPreferences({ towns: ['Zadar'], educationLevels: ['master'] });
  const popup = await openPopup();

  await expect(popup.getByRole('heading', { level: 1 })).toHaveText(
    'Trenutačno nema natječaja za Vas'
  );
  await expect(popup.locator('.head')).toContainText('Tražite: VSS · Zadar.');
});

test('search ignores accents and the columns sort', async ({ openPopup }) => {
  const popup = await openPopup();
  const titles = popup.locator('.title');

  await expect(titles).toHaveText([
    'Inspektor',
    'Informatički tehničar',
    'Referent'
  ]);
  await popup.getByRole('button', { name: 'Bruto' }).click();
  await expect(titles.first()).toHaveText('Referent');
  await popup.getByRole('button', { name: 'Mjesto' }).click();
  await expect(titles.first()).toHaveText('Informatički tehničar');

  await popup.getByRole('searchbox').fill('cakovec');
  await expect(titles).toHaveText(['Informatički tehničar']);
  await popup.getByRole('searchbox').fill('pilot');
  await expect(popup.getByText('Nema natječaja za „pilot”')).toBeVisible();
});

test('search covers the matches and says how much it found', async ({
  openPopup,
  setPreferences
}) => {
  await setPreferences({ towns: ['Rijeka'] });
  const popup = await openPopup();

  await expect(popup.locator('.matches .job')).toHaveCount(2);
  await popup.getByRole('searchbox').fill('inspektor');
  await expect(popup.locator('.title')).toHaveText(['Inspektor']);
  await expect(popup.getByRole('heading', { level: 2 })).toHaveText(
    '1 pronađeni natječaj'
  );
  await expect(popup.getByRole('searchbox')).toBeFocused();

  await popup.getByRole('searchbox').fill('');
  await expect(popup.locator('.matches .job')).toHaveCount(2);
});

test('a click anywhere in the row opens the job', async ({
  extension,
  openPopup
}) => {
  await extension.context.route('https://selekcija.gov.hr/**', route =>
    route.fulfill({ body: 'job page' })
  );
  const popup = await openPopup();
  const [page] = await Promise.all([
    extension.context.waitForEvent('page'),
    popup.locator('.job', { hasText: 'Referent' }).locator('.town').click({
      force: true
    })
  ]);

  expect(page.url()).toBe(
    'https://selekcija.gov.hr/natjecaji/objavljeni-natjecaji/1-N-26-2'
  );
});

test('every job shows its department and the number of positions', async ({
  server,
  openPopup,
  runBackgroundCheck
}) => {
  server.serve([
    CLERK,
    {
      ...CLERK,
      SifraNatjecaja: '1/N/26/9',
      UstrojstvenaJedinicaNaziv: 'ODJEL ZA ARHIV',
      TrazeniBrojIzvrsitelja: 7
    },
    TECHNICIAN
  ]);
  await runBackgroundCheck();
  const popup = await openPopup();

  await expect(popup.getByText('Pisarnica', { exact: true })).toHaveCount(2);
  await expect(
    popup.locator('.job', { hasText: 'Odjel za arhiv' })
  ).toContainText('SSS · 7 izvršitelja · do');
  await expect(popup.getByText('izvršitelja')).toHaveCount(1);
});

test('a saved job stays after it leaves the open list', async ({
  server,
  openPopup,
  runBackgroundCheck
}) => {
  const popup = await openPopup();

  await popup.getByRole('button', { name: 'Spremi: Referent' }).click();
  await expect(popup.locator('.saved .job')).toContainText('još 12 dana');
  await expect(popup.locator('.job')).toHaveCount(3);

  server.serve([INSPECTOR, TECHNICIAN]);
  await runBackgroundCheck();
  await popup.reload();
  await expect(popup.locator('.saved .job')).toContainText('više nije otvoren');

  await popup.getByRole('button', { name: 'Spremi: Referent' }).click();
  await expect(popup.locator('.saved')).toHaveCount(0);
});

test('a job that does not fit into synced storage says so', async ({
  extension,
  openPopup
}) => {
  const popup = await openPopup();

  await extension.serviceWorker.evaluate(async () => {
    for (let index = 0; index < 13; index++) {
      await chrome.storage.sync.set({ [`filler${index}`]: 'x'.repeat(7860) });
    }
  });
  await popup.getByRole('button', { name: 'Spremi: Referent' }).click();

  await expect(popup.getByRole('status')).toContainText(
    'Spremanje nije uspjelo.'
  );
  await expect(popup.locator('.saved')).toHaveCount(0);
});

test('a saved job shows its official stage after the deadline', async ({
  server,
  extension,
  openPopup,
  runBackgroundCheck
}) => {
  const popup = await openPopup();
  const savedJob = popup.locator('.saved .job');

  await popup.getByRole('button', { name: 'Spremi: Referent' }).click();
  await expect(savedJob).toContainText('još 12 dana');
  await runBackgroundCheck();

  server.serve([
    INSPECTOR,
    TECHNICIAN,
    {
      ...CLERK,
      StatusNaziv: 'Pozivanje kandidata i postupak testiranja u tijeku'
    }
  ]);
  await runBackgroundCheck();
  await popup.reload();
  await expect(savedJob).toContainText('testiranje u tijeku');
  await expect(savedJob.locator('.note')).toHaveCount(0);

  await extension.serviceWorker.evaluate(() =>
    chrome.storage.local.remove('statuses_checked_on')
  );
  server.serve([INSPECTOR, TECHNICIAN, { ...CLERK, StatusNaziv: 'Novo' }]);
  await runBackgroundCheck();
  await popup.reload();
  await expect(savedJob).toContainText('Novo');
});

test('a saved job shows its reminder when notifications are on', async ({
  openPopup,
  setPreferences
}) => {
  await setPreferences({ towns: ['Čakovec'], notify: true });
  const popup = await openPopup();

  await popup.getByRole('button', { name: 'Spremi: Referent' }).click();

  await expect(popup.locator('.saved .job')).toContainText(
    `još 12 dana · podsjetnik ${formatDay(addDays(getToday(), 9), 'hr')}`
  );
});

test('a failed refresh keeps the old list', async ({
  server,
  extension,
  openPopup
}) => {
  const popup = await openPopup();
  await expect(popup.getByRole('listitem')).toHaveCount(3);

  server.failWith(404);
  await extension.serviceWorker.evaluate(async () => {
    const { job_cache: cache } = await chrome.storage.local.get<{
      job_cache: object;
    }>('job_cache');

    await chrome.storage.local.set({ job_cache: { ...cache, fetchedAt: 1 } });
  });
  await popup.reload();

  await expect(popup.getByRole('status')).toContainText(
    'Osvježavanje nije uspjelo.'
  );
  await expect(popup.getByRole('listitem')).toHaveCount(3);
});

test('a failed first load can be retried', async ({
  server,
  extension,
  openPopup
}) => {
  server.failWith(404);
  await extension.serviceWorker.evaluate(() => chrome.storage.local.clear());
  const popup = await openPopup();
  await expect(popup.getByRole('alert')).toContainText(
    'Natječaji trenutačno nisu dostupni'
  );

  server.failWith(undefined);
  server.serve([createRecord({ SifraNatjecaja: '1/N/26/5' })]);
  await popup.getByRole('button', { name: 'Pokušaj ponovno' }).click();

  await expect(popup.getByRole('listitem')).toHaveCount(1);
});

test('a holiday week without any open job explains itself', async ({
  server,
  extension,
  openPopup
}) => {
  server.serve([]);
  await extension.serviceWorker.evaluate(() => chrome.storage.local.clear());
  const popup = await openPopup();

  await expect(
    popup.getByText('Trenutačno nema otvorenih natječaja.')
  ).toBeVisible();
  await expect(popup.getByRole('searchbox')).toHaveCount(0);
});

test('the settings button works in the toolbar popup', async ({
  extension
}) => {
  const { context, serviceWorker, url } = extension;
  const session = await context.newCDPSession(await context.newPage());
  const runInPopup = (expression: string) =>
    evaluateInTarget<string>(session, '/popup.html', expression);

  await serviceWorker.evaluate(() => chrome.action.openPopup());
  await expect
    .poll(() => runInPopup(`String(document.querySelectorAll('.job').length)`))
    .toBe('3');
  await runInPopup(`document.querySelector('.set-up').click()`);

  await expect
    .poll(() => context.pages().map(page => page.url()))
    .toContain(`${url}/options.html`);
});

test('pay follows the official base and the trainee rule', async ({
  server,
  extension,
  openPopup
}) => {
  const openWithBase = async (payBase: string) => {
    server.setPayBase(payBase);
    await extension.serviceWorker.evaluate(async () => {
      const { job_cache: cache } = await chrome.storage.local.get<{
        job_cache: object;
      }>('job_cache');

      await chrome.storage.local.set({ job_cache: { ...cache, fetchedAt: 1 } });
    });

    return openPopup();
  };

  await openPopup();
  server.serve([
    { ...INSPECTOR, Koeficijent: 2 },
    { ...CLERK, Koeficijent: 2, JeVjezbenik: true }
  ]);

  const popup = await openWithBase('1,100');
  await expect(popup.locator('.pay')).toHaveText(['2.200 €', '1.980 €']);

  const popupAfterStrangeBase = await openWithBase('1.100,00');
  await expect(popupAfterStrangeBase.locator('.pay')).toHaveText([
    '2.200 €',
    '1.980 €'
  ]);
});

test('a part-time job shows its hours and half of the pay', async ({
  server,
  openPopup,
  runBackgroundCheck
}) => {
  server.serve([
    { ...INSPECTOR, Koeficijent: 2, VrstaRadnogOdnosa: 'Određeno', hours: 4 },
    { ...CLERK, Koeficijent: 1.5, VrstaRadnogOdnosa: 'Određeno' }
  ]);
  await runBackgroundCheck();
  const popup = await openPopup();
  const jobs = popup.locator('.job');

  await expect(popup.locator('.pay')).toHaveText(['1.553 €', '1.035 €']);
  await expect(jobs.first()).toContainText('SSS · na određeno · do');
  await expect(jobs.last()).toContainText(
    'VSS · na određeno · nepuno radno vrijeme (4 h) · do'
  );
});

test('the badge keeps its number when a setting finds jobs already seen', async ({
  extension,
  openPopup,
  setPreferences
}) => {
  const badge = () => readBadge(extension.serviceWorker);

  await setPreferences({ keywords: ['informatika'] });
  await openPopup();
  await setPreferences({ keywords: ['informa'] });
  await expect.poll(badge).toEqual(['1', SEEN_BADGE_COLOR]);

  await setPreferences({ keywords: ['pilot'] });
  await expect.poll(async () => (await badge())[0]).toBe('');
});

test('a slow popup does not bring back an old badge number', async ({
  extension,
  setPreferences
}) => {
  const badge = async () => (await readBadge(extension.serviceWorker))[0];

  await setPreferences({ keywords: ['informatika'] });
  await expect.poll(badge).toBe('1');
  const popup = await extension.context.newPage();
  await popup.addInitScript(() => {
    const setBadgeText = chrome.action.setBadgeText.bind(chrome.action);

    chrome.action.setBadgeText = async (details: { text?: string }) => {
      await new Promise(resolve => setTimeout(resolve, 1000));
      await setBadgeText(details);
    };
  });
  await popup.goto(`${extension.url}/popup.html`);
  await expect(popup.locator('.matches .job')).toHaveCount(1);
  await setPreferences({ keywords: ['pilot'] });
  await expect.poll(badge).toBe('');
  await popup.waitForTimeout(1500);

  expect(await badge()).toBe('');
});

test('the badge comes back when the site is down', async ({
  server,
  extension,
  setPreferences
}) => {
  await setPreferences({ towns: ['Rijeka'] });
  await expect
    .poll(async () => (await readBadge(extension.serviceWorker))[0])
    .toBe('2');
  server.failWith(404);
  await extension.serviceWorker.evaluate(async () => {
    await chrome.action.setBadgeText({ text: '' });
    await chrome.alarms.create('refresh-jobs', { when: Date.now() });
  });

  await expect
    .poll(async () => (await readBadge(extension.serviceWorker))[0], {
      timeout: 15_000
    })
    .toBe('2');
});
