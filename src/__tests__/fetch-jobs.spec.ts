import { afterEach, describe, expect, it, vi } from 'vitest';
import { buildOpenJobsUrl, fetchOpenJobs } from '../utils/fetch-jobs';
import openJobs from './fixtures/open-jobs.json';

describe('fetchOpenJobs', () => {
  afterEach(() => {
    vi.restoreAllMocks();
  });

  it('should ask only for public competitions that take applications', () => {
    const filters = new URL(buildOpenJobsUrl()).searchParams.get('filters');

    expect(JSON.parse(filters ?? '')).toEqual([
      {
        Property: 'VrstaNatjecajaID',
        Operation: 'Equals',
        Value: 'f47ac10b-58cc-4372-a567-0e02b2c3d479'
      },
      {
        Property: 'StatusNaziv',
        Operation: 'Equals',
        Value: 'Prijave u tijeku'
      }
    ]);
  });

  it('should read the working hours of a fixed-term job only once', async () => {
    const [record] = openJobs.Records;
    const fixedTermList = {
      Records: [{ ...record, VrstaRadnogOdnosa: 'Određeno' }]
    };
    const fetchSpy = vi
      .spyOn(globalThis, 'fetch')
      .mockImplementation(async (_url, init) =>
        Response.json(
          init?.method === 'POST'
            ? { Osnovica: '1,035', BrojRadnihSati: 4 }
            : fixedTermList
        )
      );
    const { jobs } = await fetchOpenJobs();
    const requestCount = fetchSpy.mock.calls.length;
    const { jobs: laterJobs } = await fetchOpenJobs(jobs);

    expect(jobs[0].workingHours).toBe(4);
    expect(laterJobs[0].workingHours).toBe(4);
    expect(fetchSpy.mock.calls.length - requestCount).toBe(2);
  });

  it('should return the parsed jobs with the official pay base', async () => {
    vi.spyOn(globalThis, 'fetch')
      .mockResolvedValueOnce(Response.json(openJobs))
      .mockResolvedValueOnce(Response.json({ Osnovica: '1,050' }));
    const { jobs, payBase } = await fetchOpenJobs();

    expect(jobs.map(job => job.code)).toEqual(
      openJobs.Records.map(record => record.SifraNatjecaja)
    );
    expect(payBase).toBe(1050);
  });
});
