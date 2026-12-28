import { SELEKCIJA_URL } from '../meta/selekcija-url';
import type { IJob } from '../models/job.model';
import { fetchWithRetry } from './fetchWithRetry';
import { type IJobsResponse, parseJobs } from './parse-jobs';

const JOBS_PATH =
  '/MPUCSZ_Backend_Prod/rest/Natjecaji/ObjavljeniNatjecajiList/';
const PUBLIC_COMPETITION_ID = 'f47ac10b-58cc-4372-a567-0e02b2c3d479';
const OPEN_STATUS = 'Prijave u tijeku';

export function buildOpenJobsUrl(): string {
  const url = new URL(JOBS_PATH, SELEKCIJA_URL);

  url.searchParams.set(
    'filters',
    JSON.stringify([
      {
        Property: 'VrstaNatjecajaID',
        Operation: 'Equals',
        Value: PUBLIC_COMPETITION_ID
      },
      { Property: 'StatusNaziv', Operation: 'Equals', Value: OPEN_STATUS }
    ])
  );
  url.searchParams.set('sort', 'DatumObjaveNatjecaja desc');

  return url.href;
}

export async function fetchOpenJobs(): Promise<IJob[]> {
  const response = await fetchWithRetry(buildOpenJobsUrl());
  const body: IJobsResponse = await response.json();

  return parseJobs(body);
}
