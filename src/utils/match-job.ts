import type { IJob } from '../models/job.model';
import type { IPreferences } from '../models/preferences.model';

const toWords = (text: string): string =>
  text
    .toLowerCase()
    .normalize('NFD')
    .replace(/\p{M}/gu, '')
    .replace(/đ/g, 'd')
    .replace(/[^a-z0-9]+/g, ' ')
    .trim();

export const hasPreferences = ({
  towns,
  educationLevels,
  keywords
}: IPreferences): boolean =>
  [towns, educationLevels, keywords].some(choices => choices.length > 0);

export function isMatch(job: IJob, preferences: IPreferences): boolean {
  if (!hasPreferences(preferences)) {
    return false;
  }

  const { towns, educationLevels, keywords } = preferences;
  const jobTown = ` ${toWords(job.town)} `;
  const jobTitle = toWords(job.title);
  const fitsTown =
    !towns.length || towns.some(town => jobTown.includes(` ${toWords(town)} `));
  const fitsEducation =
    !educationLevels.length ||
    educationLevels.some(level => job.educationLevels.includes(level));
  const fitsKeyword =
    !keywords.length ||
    keywords.some(keyword => jobTitle.includes(toWords(keyword)));

  return fitsTown && fitsEducation && fitsKeyword;
}
