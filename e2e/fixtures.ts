import { type Page, test as base } from '@playwright/test';
import type { IPreferences } from '../src/models/preferences.model.ts';
import { type IExtension, openExtension } from './open-extension.ts';
import {
  BUILD_PORT,
  createRecord,
  type ISelekcijaServer,
  type JobRecord,
  startSelekcijaServer
} from './selekcija-server.ts';

const getWorkerPort = (parallelIndex: number): number =>
  BUILD_PORT + 1 + parallelIndex;

const INSPECTOR = createRecord({
  SifraNatjecaja: '1/N/26/1',
  RadnoMjestoNaziv: 'inspektor',
  StrucnaSprema: 'Razina 7.1.st HKO-a (VSS)',
  Koeficijent: 2.05
});
const CLERK = createRecord({ SifraNatjecaja: '1/N/26/2', daysLeft: 12 });
const TECHNICIAN = createRecord({
  SifraNatjecaja: '1/N/26/3',
  RadnoMjestoNaziv: 'informatički tehničar',
  MjestoRada: 'Čakovec',
  Koeficijent: 1.5
});

export const RECORDS: JobRecord[] = [INSPECTOR, CLERK, TECHNICIAN];

interface IFixtures {
  buildDirectory: string;
  server: ISelekcijaServer;
  extension: IExtension;
  openPopup: () => Promise<Page>;
  setPreferences: (preferences: Partial<IPreferences>) => Promise<void>;
  runBackgroundCheck: () => Promise<void>;
}

const readLastFetchTime = ({ serviceWorker }: IExtension): Promise<number> =>
  serviceWorker.evaluate(async () => {
    const { job_cache: cache } = await chrome.storage.local.get<{
      job_cache?: { fetchedAt: number };
    }>('job_cache');

    return cache?.fetchedAt ?? 0;
  });

export const test = base.extend<IFixtures>({
  buildDirectory: ['dist-e2e', { option: true }],

  server: [
    async ({}, use, { parallelIndex }) => {
      const server = await startSelekcijaServer(getWorkerPort(parallelIndex));

      server.serve(RECORDS);
      await use(server);
      await server.close();
    },
    { auto: true }
  ],

  extension: async (
    { buildDirectory, deviceScaleFactor },
    use,
    { parallelIndex }
  ) => {
    const extension = await openExtension(
      buildDirectory,
      [
        `--host-rules=MAP localhost:${BUILD_PORT} 127.0.0.1:${getWorkerPort(parallelIndex)}`
      ],
      deviceScaleFactor
    );

    await base.expect
      .poll(() => readLastFetchTime(extension))
      .toBeGreaterThan(0);
    await use(extension);
    await extension.context.close();
  },

  openPopup: async ({ extension }, use) => {
    await use(async () => {
      const page = await extension.context.newPage();

      await page.goto(`${extension.url}/popup.html`);

      return page;
    });
  },

  setPreferences: async ({ extension }, use) => {
    await use(async preferences => {
      await extension.serviceWorker.evaluate(
        newPreferences =>
          chrome.storage.sync.set({ preferences: newPreferences }),
        preferences
      );
    });
  },

  runBackgroundCheck: async ({ extension }, use) => {
    const readFetchTime = () => readLastFetchTime(extension);

    await use(async () => {
      const previousFetchTime = await readFetchTime();

      await extension.serviceWorker.evaluate(() =>
        chrome.alarms.create('refresh-jobs', { when: Date.now() })
      );
      await base.expect
        .poll(readFetchTime, { timeout: 15_000 })
        .toBeGreaterThan(previousFetchTime);
    });
  }
});

export { expect } from '@playwright/test';
