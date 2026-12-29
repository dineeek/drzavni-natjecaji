import { afterEach, describe, expect, it, vi } from 'vitest';
import type { IJob } from '../models/job.model';
import { loadJobStatuses, refreshJobStatuses } from '../utils/job-statuses';

const TODAY = '2027-01-10';
const TESTING = 'Pozivanje kandidata i postupak testiranja u tijeku';

const createJob = (code: string, deadline = '2027-01-02'): IJob => ({
  code,
  title: 'Referent',
  employer: 'Općinski sud u Rijeci',
  department: 'Pisarnica',
  town: 'Rijeka',
  educationLevels: ['secondary'],
  payCoefficient: 1.4,
  isFixedTerm: false,
  deadline,
  url: 'https://selekcija.gov.hr'
});

const stubStorage = (
  savedJobs: IJob[],
  knownStatuses: Record<string, string>
) => {
  const local: Record<string, unknown> = { job_statuses: knownStatuses };

  vi.stubGlobal('chrome', {
    storage: {
      sync: {
        get: async () =>
          Object.fromEntries(
            savedJobs.map(job => [`saved:${job.code}`, { job, reminders: [] }])
          )
      },
      local: {
        get: async () => local,
        set: async (items: Record<string, unknown>) => {
          Object.assign(local, items);
        }
      }
    }
  });
};

const serveStatuses = (statuses: Record<string, string>) =>
  vi.spyOn(globalThis, 'fetch').mockImplementation(async () =>
    Response.json({
      Records: Object.entries(statuses).map(([code, status]) => ({
        SifraNatjecaja: code,
        StatusNaziv: status
      }))
    })
  );

describe('refreshJobStatuses', () => {
  afterEach(() => {
    vi.restoreAllMocks();
    vi.unstubAllGlobals();
  });

  it('should ask for nothing while every saved job is open', async () => {
    const job = createJob('1/N/26/1');
    const fetchSpy = serveStatuses({});
    stubStorage([job], {});
    const { changedJobs } = await refreshJobStatuses([job], TODAY);

    expect(fetchSpy).not.toHaveBeenCalled();
    expect(changedJobs).toEqual([]);
    expect(await loadJobStatuses()).toEqual({ '1/N/26/1': 'Prijave u tijeku' });
  });

  it('should report a job whose status has changed', async () => {
    const job = createJob('1/N/26/1');
    serveStatuses({ '1/N/26/1': TESTING, '1/N/26/2': 'Obustavljen' });
    stubStorage([job], { '1/N/26/1': 'Prijave u tijeku' });

    expect(await refreshJobStatuses([], TODAY)).toEqual({
      statuses: { '1/N/26/1': TESTING },
      changedJobs: [job]
    });
  });

  it('should not report the first status this computer learns', async () => {
    serveStatuses({ '1/N/26/1': TESTING });
    stubStorage([createJob('1/N/26/1')], {});

    expect((await refreshJobStatuses([], TODAY)).changedJobs).toEqual([]);
  });

  it('should stop asking about a finished job', async () => {
    const fetchSpy = serveStatuses({});
    stubStorage([createJob('1/N/26/1')], { '1/N/26/1': 'Obustavljen' });
    const { statuses } = await refreshJobStatuses([], TODAY);

    expect(fetchSpy).not.toHaveBeenCalled();
    expect(statuses).toEqual({ '1/N/26/1': 'Obustavljen' });
  });

  it('should keep the last status when the site does not answer', async () => {
    vi.spyOn(globalThis, 'fetch').mockResolvedValue(
      new Response(null, { status: 404 })
    );
    stubStorage([createJob('1/N/26/1')], { '1/N/26/1': 'Zatvoren za prijavu' });

    expect(await refreshJobStatuses([], TODAY)).toEqual({
      statuses: { '1/N/26/1': 'Zatvoren za prijavu' },
      changedJobs: []
    });

    serveStatuses({ '1/N/26/1': TESTING });

    expect((await refreshJobStatuses([], TODAY)).changedJobs).toHaveLength(1);
  });

  it('should ask once a day', async () => {
    const fetchSpy = serveStatuses({ '1/N/26/1': TESTING });
    stubStorage([createJob('1/N/26/1')], {});
    await refreshJobStatuses([], TODAY);
    await refreshJobStatuses([], TODAY);

    expect(fetchSpy).toHaveBeenCalledTimes(1);

    await refreshJobStatuses([], '2027-01-11');

    expect(fetchSpy).toHaveBeenCalledTimes(2);
  });

  it('should stop following a job a year after its deadline', async () => {
    const fetchSpy = serveStatuses({});
    stubStorage([createJob('1/N/25/1', '2026-01-02')], {
      '1/N/25/1': 'Postupak intervjua'
    });
    await refreshJobStatuses([], TODAY);

    expect(fetchSpy).not.toHaveBeenCalled();
  });
});
