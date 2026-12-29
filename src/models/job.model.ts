import type { EducationLevel } from './preferences.model';

// Jobs saved or cached by version 1.0.0 have none of the optional fields.
export interface IJob {
  code: string;
  title: string;
  employer: string;
  department: string;
  town: string;
  educationLevels: EducationLevel[];
  studyFieldCodes?: string[];
  studyAreaCodes?: string[];
  schoolQualification?: string;
  positions?: number;
  payCoefficient: number;
  isFixedTerm: boolean;
  isInternal?: boolean;
  workingHours?: number | null;
  deadline: string;
  url: string;
}

export interface IJobCache {
  jobs: IJob[];
  payBase: number;
  fetchedAt: number;
}

export interface ISavedJob {
  job: IJob;
  reminders: string[];
}
