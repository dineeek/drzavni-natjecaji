import type { EducationLevel } from './preferences.model';

export interface IJob {
  code: string;
  title: string;
  employer: string;
  department: string;
  town: string;
  educationLevels: EducationLevel[];
  payCoefficient: number;
  isFixedTerm: boolean;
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
