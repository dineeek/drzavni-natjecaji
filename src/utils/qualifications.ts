import studyFields from '../meta/study-fields.json' with { type: 'json' };
import type { IJob } from '../models/job.model';
import { toPlainText } from './plain-text';
import { hasSimilarWords } from './word-forms';

const SCHOOL_QUALIFICATIONS = [
  'gimnazija',
  'birotehnička struka',
  'društvena struka',
  'ekonomska struka',
  'elektrotehnička struka',
  'geodetska struka',
  'gospodarska struka',
  'informatička struka',
  'kuhar',
  'medicinska struka',
  'obrtnička struka',
  'poljoprivredna struka',
  'prirodna struka',
  'prometna struka',
  'strojarska struka',
  'tehnička struka',
  'ugostiteljska struka',
  'upravna struka',
  'zdravstvena struka'
];
const SCHOOL_WORDS = /\b(struk|skol)\w*/g;
const VOCATIONAL_SCHOOL = /strukovn/i;
const NO_QUALIFICATION = /nije propisan/i;
const NAMED_QUALIFICATION = /\bstruk[aeu]\b|\bsmjer| - /i;

const FIELD_BY_NAME = new Map(
  Object.entries(studyFields).map(([name, field]) => [toPlainText(name), field])
);
const AREA_BY_FIELD_CODE = new Map(
  Object.values(studyFields).flatMap(({ area, codes }) =>
    codes.map(code => [code, area])
  )
);

export const QUALIFICATIONS = [
  ...Object.keys(studyFields),
  ...SCHOOL_QUALIFICATIONS
];

const countItem = (items: (string | undefined)[], item: string): number =>
  items.filter(other => other === item).length;

export function findWholeAreas(
  areaCodes: string[],
  fieldCodes: string[]
): string[] {
  const areasOfFields = fieldCodes.map(code => AREA_BY_FIELD_CODE.get(code));

  return [...new Set(areaCodes)].filter(
    area => countItem(areaCodes, area) > countItem(areasOfFields, area)
  );
}

function acceptsSchool(
  schoolQualification: string,
  qualification: string
): boolean {
  const isAnyVocationalSchool =
    VOCATIONAL_SCHOOL.test(schoolQualification) &&
    !NAMED_QUALIFICATION.test(schoolQualification);

  return (
    isAnyVocationalSchool ||
    NO_QUALIFICATION.test(schoolQualification) ||
    hasSimilarWords(
      schoolQualification,
      toPlainText(qualification).replace(SCHOOL_WORDS, '')
    )
  );
}

export function acceptsQualification(
  { studyFieldCodes = [], studyAreaCodes = [], schoolQualification }: IJob,
  qualification: string
): boolean {
  const field = FIELD_BY_NAME.get(toPlainText(qualification));

  if (field) {
    return (
      studyAreaCodes.includes(field.area) ||
      field.codes.some(code => studyFieldCodes.includes(code))
    );
  }

  return (
    !!schoolQualification && acceptsSchool(schoolQualification, qualification)
  );
}
