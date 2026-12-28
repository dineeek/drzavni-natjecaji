import { SELEKCIJA_URL } from '../meta/selekcija-url';
import type { IJob } from '../models/job.model';
import { fetchWithRetry } from './fetchWithRetry';
import {
  type IJobRecord,
  type IJobsResponse,
  isFixedTerm,
  parseJobs,
  type WorkingHours
} from './parse-jobs';
import { parsePayBase } from './pay';

const API_ORIGIN = import.meta.env?.VITE_SELEKCIJA_URL || SELEKCIJA_URL;
const JOBS_PATH =
  '/MPUCSZ_Backend_Prod/rest/Natjecaji/ObjavljeniNatjecajiList/';
const JOB_DETAILS_PATH =
  '/MPUCSZ_Backend_Prod/rest/Natjecaji/SkupiDetaljeObjavljenogNatjecaja/';
const PUBLIC_COMPETITION_ID = 'f47ac10b-58cc-4372-a567-0e02b2c3d479';
const OPEN_STATUS = 'Prijave u tijeku';

interface IJobDetails {
  Osnovica?: string;
  BrojRadnihSati: number | null;
}

interface IOpenJobs {
  jobs: IJob[];
  payBase: number | undefined;
}

export function buildOpenJobsUrl(): string {
  const url = new URL(JOBS_PATH, API_ORIGIN);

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

async function fetchJobDetails(competitionId: string): Promise<IJobDetails> {
  const response = await fetchWithRetry(
    new URL(JOB_DETAILS_PATH, API_ORIGIN).href,
    {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ NatjecajID: competitionId })
    },
    0
  );

  return response.json();
}

async function fetchPayBase(record: IJobRecord): Promise<number | undefined> {
  try {
    return parsePayBase((await fetchJobDetails(record.ID)).Osnovica);
  } catch {
    return undefined;
  }
}

async function readWorkingHours(
  records: IJobRecord[],
  previousJobs: IJob[]
): Promise<WorkingHours> {
  const workingHours: WorkingHours = new Map(
    previousJobs.map(job => [job.code, job.workingHours])
  );
  const uncheckedRecords = records.filter(
    record =>
      isFixedTerm(record) &&
      workingHours.get(record.SifraNatjecaja) === undefined
  );

  await Promise.all(
    uncheckedRecords.map(async record => {
      const details = await fetchJobDetails(record.ID).catch(() => undefined);

      workingHours.set(record.SifraNatjecaja, details?.BrojRadnihSati);
    })
  );

  return workingHours;
}

export async function fetchOpenJobs(
  previousJobs: IJob[] = []
): Promise<IOpenJobs> {
  const response = await fetchWithRetry(buildOpenJobsUrl());
  const body: IJobsResponse = await response.json();
  const [firstRecord] = body.Records;
  const [workingHours, payBase] = await Promise.all([
    readWorkingHours(body.Records, previousJobs),
    firstRecord && fetchPayBase(firstRecord)
  ]);

  return { jobs: parseJobs(body, workingHours), payBase };
}
