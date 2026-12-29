import { afterEach, describe, expect, it, vi } from 'vitest';
import {
  buildOpenJobsUrl,
  fetchOpenJobs,
  fetchStatuses
} from '../utils/fetch-jobs';
import openJobs from './fixtures/open-jobs.json';

describe('fetchOpenJobs', () => {
  afterEach(() => {
    vi.restoreAllMocks();
  });

  it('should ask for open jobs and internal ads', () => {
    const filters = new URL(buildOpenJobsUrl()).searchParams.get('filters');

    expect(JSON.parse(filters ?? '')).toEqual([
      {
        Property: 'VrstaNatjecajaID',
        Operation: 'In',
        Value: [
          'f47ac10b-58cc-4372-a567-0e02b2c3d479',
          '9b2e8f5a-3c4d-4f7a-8b9f-12d3456e7a89'
        ]
      },
      {
        Property: 'StatusNaziv',
        Operation: 'Equals',
        Value: 'Prijave u tijeku'
      }
    ]);
  });

  it('should ask for statuses by deadline and never by job', async () => {
    const fetchSpy = vi.spyOn(globalThis, 'fetch').mockResolvedValue(
      Response.json({
        Records: [{ SifraNatjecaja: '1/N/26/1', StatusNaziv: 'Obustavljen' }]
      })
    );
    const statuses = await fetchStatuses(['2027-01-02']);
    const url = new URL(String(fetchSpy.mock.calls[0][0]));

    expect(JSON.parse(url.searchParams.get('filters') ?? '')).toEqual([
      {
        Property: 'RokZaPrijavuISO8601',
        Operation: 'In',
        Value: ['2027-01-02']
      }
    ]);
    expect(statuses.get('1/N/26/1')).toBe('Obustavljen');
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
