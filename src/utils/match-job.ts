import type { IJob } from '../models/job.model';
import type { IPreferences } from '../models/preferences.model';
import { toPlainText } from './plain-text';
import { hasSimilarWords } from './word-forms';

export const isInTown = (job: IJob, town: string): boolean =>
  ` ${toPlainText(job.town)} `.includes(` ${toPlainText(town)} `);

export const hasKeyword = (job: IJob, keyword: string): boolean =>
  hasSimilarWords(job.title, keyword);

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
  const fitsTown = !towns.length || towns.some(town => isInTown(job, town));
  const fitsEducation =
    !educationLevels.length ||
    educationLevels.some(level => job.educationLevels.includes(level));
  const fitsKeyword =
    !keywords.length || keywords.some(keyword => hasKeyword(job, keyword));

  return fitsTown && fitsEducation && fitsKeyword;
}
