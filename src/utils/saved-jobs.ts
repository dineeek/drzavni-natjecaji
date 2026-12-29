import type { IJob, ISavedJob } from '../models/job.model';
import { addDays } from './dates';

const SAVED_JOB_PREFIX = 'saved:';
const REMINDER_DAYS = [3, 1, 0];

export const getReminders = (deadline: string, today: string): string[] =>
  REMINDER_DAYS.map(days => addDays(deadline, -days)).filter(
    day => day > today
  );

export async function loadSavedJobs(): Promise<ISavedJob[]> {
  const stored = await chrome.storage.sync.get<Record<string, ISavedJob>>(null);

  return Object.entries(stored)
    .filter(([key]) => key.startsWith(SAVED_JOB_PREFIX))
    .map(([, savedJob]) => savedJob)
    .sort((first, second) =>
      first.job.deadline.localeCompare(second.job.deadline)
    );
}

export async function storeSavedJob(savedJob: ISavedJob): Promise<void> {
  await chrome.storage.sync.set({
    [SAVED_JOB_PREFIX + savedJob.job.code]: savedJob
  });
}

export async function removeSavedJob(job: IJob): Promise<void> {
  await chrome.storage.sync.remove(SAVED_JOB_PREFIX + job.code);
}
