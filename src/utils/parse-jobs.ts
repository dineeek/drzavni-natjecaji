import { SELEKCIJA_URL } from '../meta/selekcija-url';
import type { IJob } from '../models/job.model';
import type { EducationLevel } from '../models/preferences.model';
import { toOfficeName, toTitle } from './names';
import { findWholeAreas } from './qualifications';

export const PUBLIC_COMPETITION_ID = 'f47ac10b-58cc-4372-a567-0e02b2c3d479';
export const INTERNAL_AD_ID = '9b2e8f5a-3c4d-4f7a-8b9f-12d3456e7a89';

export interface IJobRecord {
  ID: string;
  SifraNatjecaja: string;
  RadnoMjestoNaziv: string;
  DrzavnoTijeloNaziv: string;
  UstrojstvenaJedinicaNaziv: string | null;
  MjestoRada: string;
  StrucnaSprema: string;
  Podrucje: string | null;
  Polje: string | null;
  Zanimanje: string | null;
  TrazeniBrojIzvrsitelja: number;
  VrstaNatjecajaID: string;
  Koeficijent: number;
  JeVjezbenik: boolean;
  VrstaRadnogOdnosa: string;
  RokZaPrijavuISO8601: string;
}

export interface IJobsResponse {
  Records: IJobRecord[];
}

export type WorkingHours = Map<string, number | null | undefined>;

const FIXED_TERM = 'Određeno';
const TRAINEE_PAY_SHARE = 0.9;
const FULL_DAY_HOURS = 8;
const FULL_WEEK_HOURS = 40;
const EDUCATION_LEVEL_BY_CODE = new Map<string, EducationLevel>([
  ['OŠ', 'primary'],
  ['NKV', 'primary'],
  ['KV', 'vocational'],
  ['SSS', 'secondary'],
  ['VŠS', 'bachelor'],
  ['VSS', 'master']
]);

const isInternal = (record: IJobRecord): boolean =>
  record.VrstaNatjecajaID === INTERNAL_AD_ID;

function buildJobUrl(record: IJobRecord): string {
  const path = isInternal(record)
    ? 'interni-oglasi/objavljeni-interni-oglasi'
    : 'natjecaji/objavljeni-natjecaji';

  return `${SELEKCIJA_URL}/${path}/${record.SifraNatjecaja.replaceAll('/', '-')}`;
}

const readCodes = (codes: string | null): string[] =>
  codes?.toUpperCase().split(/,\s*/).filter(Boolean) ?? [];

function readEducationLevels(education: string): EducationLevel[] {
  const levels = [...education.matchAll(/\(([^)]+)\)/g)]
    .flatMap(([, codes]) => codes.split(/,\s*/))
    .map(code => EDUCATION_LEVEL_BY_CODE.get(code))
    .filter(level => level !== undefined);

  return [...new Set(levels)];
}

export const isFixedTerm = (record: IJobRecord): boolean =>
  record.VrstaRadnogOdnosa === FIXED_TERM;

const getWorkingShare = (hours: number): number =>
  hours / (hours > FULL_DAY_HOURS ? FULL_WEEK_HOURS : FULL_DAY_HOURS);

function readPayCoefficient(
  record: IJobRecord,
  hours: number | null | undefined
): number {
  const traineeShare = record.JeVjezbenik ? TRAINEE_PAY_SHARE : 1;

  return (
    record.Koeficijent * traineeShare * (hours ? getWorkingShare(hours) : 1)
  );
}

export function parseJobs(
  response: IJobsResponse,
  workingHours: WorkingHours = new Map()
): IJob[] {
  return response.Records.map(record => ({
    code: record.SifraNatjecaja,
    title: toTitle(record.RadnoMjestoNaziv.trim()),
    employer: toOfficeName(record.DrzavnoTijeloNaziv),
    department: toOfficeName(record.UstrojstvenaJedinicaNaziv ?? ''),
    town: record.MjestoRada.trim(),
    educationLevels: readEducationLevels(record.StrucnaSprema),
    studyFieldCodes: [...new Set(readCodes(record.Polje))],
    studyAreaCodes: findWholeAreas(
      readCodes(record.Podrucje),
      readCodes(record.Polje)
    ),
    schoolQualification: record.Zanimanje?.trim(),
    positions: record.TrazeniBrojIzvrsitelja,
    payCoefficient: readPayCoefficient(
      record,
      workingHours.get(record.SifraNatjecaja)
    ),
    isFixedTerm: isFixedTerm(record),
    isInternal: isInternal(record),
    workingHours: workingHours.get(record.SifraNatjecaja),
    deadline: record.RokZaPrijavuISO8601,
    url: buildJobUrl(record)
  }));
}
