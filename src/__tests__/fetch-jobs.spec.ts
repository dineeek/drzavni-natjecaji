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

  it('should return the parsed jobs', async () => {
    vi.spyOn(globalThis, 'fetch').mockResolvedValue(Response.json(openJobs));
    const jobs = await fetchOpenJobs();

    expect(jobs.map(job => job.code)).toEqual(
      openJobs.Records.map(record => record.SifraNatjecaja)
    );
  });
});
