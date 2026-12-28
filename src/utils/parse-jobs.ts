import { SELEKCIJA_URL } from '../meta/selekcija-url';
import type { IJob } from '../models/job.model';
import type { EducationLevel } from '../models/preferences.model';

interface IJobRecord {
  SifraNatjecaja: string;
  RadnoMjestoNaziv: string;
  DrzavnoTijeloNaziv: string;
  MjestoRada: string;
  StrucnaSprema: string;
  RokZaPrijavuISO8601: string;
}

export interface IJobsResponse {
  Records: IJobRecord[];
}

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

export function parseJobs(response: IJobsResponse): IJob[] {
  return response.Records.map(record => ({
    code: record.SifraNatjecaja,
    title: record.RadnoMjestoNaziv,
    employer: record.DrzavnoTijeloNaziv,
    town: record.MjestoRada.trim(),
    educationLevels: readEducationLevels(record.StrucnaSprema),
    deadline: record.RokZaPrijavuISO8601,
    url: buildJobUrl(record.SifraNatjecaja)
  }));
}
