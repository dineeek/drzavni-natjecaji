import type { EducationLevel } from './preferences.model';

export interface IJob {
  code: string;
  title: string;
  employer: string;
  town: string;
  educationLevels: EducationLevel[];
  deadline: string;
  url: string;
}

export interface IJobCache {
  jobs: IJob[];
  fetchedAt: number;
}
