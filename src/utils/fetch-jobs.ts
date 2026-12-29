import { SELEKCIJA_URL } from '../meta/selekcija-url';
import type { IJob } from '../models/job.model';
import { fetchWithRetry } from './fetchWithRetry';
import {
  type IJobRecord,
  type IJobsResponse,
  INTERNAL_AD_ID,
  isFixedTerm,
  parseJobs,
  PUBLIC_COMPETITION_ID,
  type WorkingHours
} from './parse-jobs';
import { parsePayBase } from './pay';

export const OPEN_STATUS = 'Prijave u tijeku';

const API_ORIGIN = import.meta.env?.VITE_SELEKCIJA_URL || SELEKCIJA_URL;
const JOBS_PATH =
  '/MPUCSZ_Backend_Prod/rest/Natjecaji/ObjavljeniNatjecajiList/';
const JOB_DETAILS_PATH =
  '/MPUCSZ_Backend_Prod/rest/Natjecaji/SkupiDetaljeObjavljenogNatjecaja/';

interface IFilter {
  Property: string;
  Operation: 'Equals' | 'In';
  Value: string | string[];
}

interface IStatusesResponse {
  Records: { SifraNatjecaja: string; StatusNaziv: string }[];
}

interface IJobDetails {
  Osnovica?: string;
  BrojRadnihSati: number | null;
}

interface IOpenJobs {
  jobs: IJob[];
  payBase: number | undefined;
}

function buildListUrl(filters: IFilter[]): string {
  const url = new URL(JOBS_PATH, API_ORIGIN);

  url.searchParams.set('filters', JSON.stringify(filters));
  url.searchParams.set('sort', 'DatumObjaveNatjecaja desc');

  return url.href;
}

export const buildOpenJobsUrl = (): string =>
  buildListUrl([
    {
      Property: 'VrstaNatjecajaID',
      Operation: 'In',
      Value: [PUBLIC_COMPETITION_ID, INTERNAL_AD_ID]
    },
    { Property: 'StatusNaziv', Operation: 'Equals', Value: OPEN_STATUS }
  ]);

export async function fetchStatuses(
  deadlines: string[]
): Promise<Map<string, string>> {
  const response = await fetchWithRetry(
    buildListUrl([
      {
        Property: 'RokZaPrijavuISO8601',
        Operation: 'In',
        Value: deadlines
      }
    ])
  );
  const body: IStatusesResponse = await response.json();

  return new Map(
    body.Records.map(record => [record.SifraNatjecaja, record.StatusNaziv])
  );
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
