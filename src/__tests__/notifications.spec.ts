import { afterEach, describe, expect, it, vi } from 'vitest';
import type { IJob } from '../models/job.model';
import { notifyReminders, notifyStatusChanges } from '../utils/notifications';

const JOB: IJob = {
  code: '1/N/26/1',
  title: 'Inspektor',
  employer: 'Državni inspektorat',
  department: 'Služba nadzora',
  town: 'Rijeka',
  educationLevels: ['master'],
  payCoefficient: 2.05,
  isFixedTerm: false,
  deadline: '2027-01-02',
  url: 'https://selekcija.gov.hr'
};
const REMINDERS = ['2026-12-30', '2027-01-02'];

const stubChrome = (isAllowed: boolean) => {
  const items: Record<string, unknown> = {
    preferences: { notify: true },
    'saved:1/N/26/1': { job: JOB, reminders: REMINDERS }
  };
  const create = vi.fn();

  vi.stubGlobal('chrome', {
    i18n: { getMessage: (key: string) => (key === 'locale' ? 'hr' : key) },
    runtime: { getURL: (path: string) => path },
    notifications: { create },
    permissions: { contains: async () => isAllowed },
    storage: {
      sync: {
        get: async () => items,
        set: async (newItems: Record<string, unknown>) => {
          Object.assign(items, newItems);
        }
      }
    }
  });

  return { items, create };
};

describe('notifyStatusChanges', () => {
  afterEach(() => {
    vi.unstubAllGlobals();
  });

  it.each([
    ['Pozivanje kandidata i postupak testiranja u tijeku', 1],
    ['Obustavljen', 1],
    ['Zatvoren za prijavu', 0],
    ['Završen intervju', 0]
  ])(
    'should send for "%s" this many notifications: %d',
    async (status, count) => {
      const { create } = stubChrome(true);
      await notifyStatusChanges([JOB], { [JOB.code]: status });

      expect(create).toHaveBeenCalledTimes(count);
    }
  );
});

describe('notifyReminders', () => {
  afterEach(() => {
    vi.unstubAllGlobals();
  });

  it('should leave a reminder for another computer when this one may not notify', async () => {
    const { items, create } = stubChrome(false);
    await notifyReminders([JOB], '2026-12-30');

    expect(create).not.toHaveBeenCalled();
    expect(items['saved:1/N/26/1']).toEqual({ job: JOB, reminders: REMINDERS });
  });

  it('should use up a reminder it has shown', async () => {
    const { items, create } = stubChrome(true);
    await notifyReminders([JOB], '2026-12-30');

    expect(create).toHaveBeenCalledOnce();
    expect(items['saved:1/N/26/1']).toEqual({
      job: JOB,
      reminders: ['2027-01-02']
    });
  });
});
