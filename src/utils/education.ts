import type { EducationLevel } from '../models/preferences.model';

const EDUCATION_CODES: Record<EducationLevel, string> = {
  primary: 'NKV',
  vocational: 'KV',
  secondary: 'SSS',
  bachelor: 'VŠS',
  master: 'VSS'
};

export const describeEducation = (levels: EducationLevel[]): string =>
  levels.map(level => EDUCATION_CODES[level]).join('/');
