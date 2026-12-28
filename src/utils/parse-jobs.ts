import { SELEKCIJA_URL } from '../meta/selekcija-url';
import type { IJob } from '../models/job.model';
import type { EducationLevel } from '../models/preferences.model';
import { toEmployerName, toTitle } from './names';

export interface IJobRecord {
  ID: string;
  SifraNatjecaja: string;
  RadnoMjestoNaziv: string;
  DrzavnoTijeloNaziv: string;
  UstrojstvenaJedinicaNaziv: string | null;
  MjestoRada: string;
  StrucnaSprema: string;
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

const buildJobUrl = (code: string): string =>
  `${SELEKCIJA_URL}/natjecaji/objavljeni-natjecaji/${code.replaceAll('/', '-')}`;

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
    employer: toEmployerName(record.DrzavnoTijeloNaziv),
    department: record.UstrojstvenaJedinicaNaziv ?? '',
    town: record.MjestoRada.trim(),
    educationLevels: readEducationLevels(record.StrucnaSprema),
    payCoefficient: readPayCoefficient(
      record,
      workingHours.get(record.SifraNatjecaja)
    ),
    isFixedTerm: isFixedTerm(record),
    workingHours: workingHours.get(record.SifraNatjecaja),
    deadline: record.RokZaPrijavuISO8601,
    url: buildJobUrl(record.SifraNatjecaja)
  }));
}
