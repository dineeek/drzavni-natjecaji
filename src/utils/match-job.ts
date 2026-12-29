import type { IJob } from '../models/job.model';
import type { IPreferences } from '../models/preferences.model';
import { toPlainText } from './plain-text';
import { acceptsQualification } from './qualifications';
import { hasExactWords, hasSameWords, hasSimilarWords } from './word-forms';

export const isInTown = (job: IJob, town: string): boolean =>
  ` ${toPlainText(job.town)} `.includes(` ${toPlainText(town)} `);

export const hasKeyword = (job: IJob, keyword: string): boolean =>
  hasSimilarWords(job.title, keyword) ||
  hasSimilarWords(job.department, keyword) ||
  hasSameWords(job.employer, keyword) ||
  hasExactWords(job.schoolQualification ?? '', keyword);

export const filterOpenJobs = (
  jobs: IJob[],
  { showInternal }: IPreferences,
  today: string
): IJob[] =>
  jobs.filter(
    job => job.deadline >= today && (showInternal || !job.isInternal)
  );

export const hasPreferences = ({
  towns,
  educationLevels,
  qualifications,
  keywords
}: IPreferences): boolean =>
  [towns, educationLevels, qualifications, keywords].some(
    choices => choices.length > 0
  );

export function isMatch(job: IJob, preferences: IPreferences): boolean {
  if (!hasPreferences(preferences)) {
    return false;
  }

  const { towns, educationLevels, qualifications, keywords } = preferences;
  const fitsTown = !towns.length || towns.some(town => isInTown(job, town));
  const fitsEducation =
    !educationLevels.length ||
    !job.educationLevels.length ||
    educationLevels.some(level => job.educationLevels.includes(level));
  const fitsQualification =
    !qualifications.length ||
    qualifications.some(qualification =>
      acceptsQualification(job, qualification)
    );
  const fitsKeyword =
    !keywords.length || keywords.some(keyword => hasKeyword(job, keyword));

  return fitsTown && fitsEducation && fitsQualification && fitsKeyword;
}
