export const EDUCATION_LEVELS = [
  'primary',
  'vocational',
  'secondary',
  'bachelor',
  'master'
] as const;

export type EducationLevel = (typeof EDUCATION_LEVELS)[number];

export interface IPreferences {
  towns: string[];
  educationLevels: EducationLevel[];
  qualifications: string[];
  keywords: string[];
  showInternal: boolean;
  notify: boolean;
}
