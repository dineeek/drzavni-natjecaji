import type { Worker } from '@playwright/test';
import { addDays, getToday } from '../src/utils/dates.ts';
import { expect, RECORDS, test } from './fixtures.ts';
import { createRecord } from './selekcija-server.ts';

const [INSPECTOR] = RECORDS;
const NEW_MATCH = createRecord({
  SifraNatjecaja: '1/N/26/7',
  RadnoMjestoNaziv: 'savjetnik'
});
const NEW_JOB_ELSEWHERE = createRecord({
  SifraNatjecaja: '1/N/26/8',
  MjestoRada: 'Split'
});
const JOB_PAGE =
  'https://selekcija.gov.hr/natjecaji/objavljeni-natjecaji/1-N-26-';

const readNotifications = (serviceWorker: Worker) =>
  serviceWorker.evaluate(async () =>
    Object.keys(await chrome.notifications.getAll())
  );

const saveInspector = (serviceWorker: Worker, reminders: string[]) =>
  serviceWorker.evaluate(async savedReminders => {
    const { job_cache: cache } = await chrome.storage.local.get<{
      job_cache: { jobs: { code: string }[] };
    }>('job_cache');
    const job = cache.jobs.find(({ code }) => code === '1/N/26/1');

    await chrome.storage.sync.set({
      'saved:1/N/26/1': { job, reminders: savedReminders }
    });
  }, reminders);

test('checks every three hours', async ({ extension }) => {
  await expect
    .poll(() =>
      extension.serviceWorker.evaluate(
        async () => (await chrome.alarms.get('refresh-jobs'))?.periodInMinutes
      )
    )
    .toBe(180);
});

test('notifies once about a new matching job', async ({
  server,
  extension,
  setPreferences,
  runBackgroundCheck
}) => {
  await setPreferences({ towns: ['Rijeka'], notify: true });
  await runBackgroundCheck();
  expect(await readNotifications(extension.serviceWorker)).toEqual([]);

  server.serve([...RECORDS, NEW_MATCH, NEW_JOB_ELSEWHERE]);
  await runBackgroundCheck();
  await expect
    .poll(() => readNotifications(extension.serviceWorker))
    .toEqual([`${JOB_PAGE}7`]);

  await extension.serviceWorker.evaluate(
    url => chrome.notifications.clear(url),
    `${JOB_PAGE}7`
  );
  await runBackgroundCheck();
  expect(await readNotifications(extension.serviceWorker)).toEqual([]);
});

test('several new matches share one notification', async ({
  server,
  extension,
  setPreferences,
  runBackgroundCheck
}) => {
  await setPreferences({ keywords: ['savjetnik'], notify: true });
  await runBackgroundCheck();
  server.serve([
    ...RECORDS,
    NEW_MATCH,
    { ...NEW_MATCH, SifraNatjecaja: '1/N/26/9' }
  ]);
  await runBackgroundCheck();

  await expect
    .poll(() => readNotifications(extension.serviceWorker))
    .toEqual([`${extension.url}/popup.html`]);
});

test('stays silent when notifications are off', async ({
  server,
  extension,
  setPreferences,
  runBackgroundCheck
}) => {
  await setPreferences({ towns: ['Rijeka'], notify: false });
  await runBackgroundCheck();
  server.serve([...RECORDS, NEW_MATCH]);
  await runBackgroundCheck();

  await expect
    .poll(() =>
      extension.serviceWorker.evaluate(() => chrome.action.getBadgeText({}))
    )
    .toBe('3');
  expect(await readNotifications(extension.serviceWorker)).toEqual([]);
});

test('reminds once about a saved job', async ({
  extension,
  setPreferences,
  runBackgroundCheck
}) => {
  await setPreferences({ notify: true });
  await runBackgroundCheck();
  await saveInspector(extension.serviceWorker, [
    getToday(),
    addDays(getToday(), 5)
  ]);
  await runBackgroundCheck();
  await expect
    .poll(() => readNotifications(extension.serviceWorker))
    .toEqual([`${JOB_PAGE}1`]);

  await extension.serviceWorker.evaluate(
    url => chrome.notifications.clear(url),
    `${JOB_PAGE}1`
  );
  await runBackgroundCheck();
  expect(await readNotifications(extension.serviceWorker)).toEqual([]);
});

test('sends no reminder for a saved job that was cancelled', async ({
  server,
  extension,
  setPreferences,
  runBackgroundCheck
}) => {
  await setPreferences({ notify: true });
  await runBackgroundCheck();
  await saveInspector(extension.serviceWorker, [getToday()]);
  server.serve(RECORDS.filter(record => record !== INSPECTOR));
  await runBackgroundCheck();

  await expect
    .poll(() =>
      extension.serviceWorker.evaluate(async () => {
        const stored =
          await chrome.storage.sync.get<
            Record<string, { reminders: string[] }>
          >('saved:1/N/26/1');

        return stored['saved:1/N/26/1'].reminders;
      })
    )
    .toEqual([]);
  expect(await readNotifications(extension.serviceWorker)).toEqual([]);
});

test('tells when a saved job moves to testing', async ({
  server,
  extension,
  setPreferences,
  runBackgroundCheck
}) => {
  await setPreferences({ notify: true });
  await runBackgroundCheck();
  await saveInspector(extension.serviceWorker, []);
  await runBackgroundCheck();
  server.serve([
    {
      ...INSPECTOR,
      StatusNaziv: 'Pozivanje kandidata i postupak testiranja u tijeku'
    }
  ]);
  await runBackgroundCheck();

  await expect
    .poll(() => readNotifications(extension.serviceWorker))
    .toEqual([`${JOB_PAGE}1`]);
});
