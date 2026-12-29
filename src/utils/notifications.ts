import type { IJob } from '../models/job.model';
import { getDaysLeft } from './dates';
import {
  describeStatus,
  isNotifiedStatus,
  type JobStatuses
} from './job-statuses';
import { localize, localizeCount } from './localize';
import { loadPreferences } from './preferences';
import { loadSavedJobs, storeSavedJob } from './saved-jobs';

export const NOTIFICATIONS: chrome.permissions.Permissions = {
  permissions: ['notifications']
};
const LISTED_JOBS = 3;

const describeJob = (job: IJob): string => `${job.title}, ${job.town}`;

export const describeDaysLeft = (deadline: string, today: string): string => {
  const daysLeft = getDaysLeft(deadline, today);

  return daysLeft
    ? localizeCount('daysLeft', daysLeft)
    : localize('messageLastDay');
};

export async function canNotify(): Promise<boolean> {
  const { notify } = await loadPreferences();

  return notify && (await chrome.permissions.contains(NOTIFICATIONS));
}

async function showNotification(
  url: string,
  title: string,
  message: string
): Promise<void> {
  await chrome.notifications.create(url, {
    type: 'basic',
    iconUrl: chrome.runtime.getURL('icons/icon128.png'),
    title,
    message
  });
}

export async function notifyNewMatches(newMatches: IJob[]): Promise<void> {
  if (!newMatches.length || !(await canNotify())) {
    return;
  }

  await showNotification(
    newMatches.length === 1
      ? newMatches[0].url
      : chrome.runtime.getURL('popup.html'),
    localizeCount('newMatches', newMatches.length),
    newMatches.slice(0, LISTED_JOBS).map(describeJob).join('\n')
  );
}

export async function notifyStatusChanges(
  changedJobs: IJob[],
  statuses: JobStatuses
): Promise<void> {
  if (!(await canNotify())) {
    return;
  }

  for (const job of changedJobs) {
    const status = statuses[job.code];

    if (isNotifiedStatus(status)) {
      await showNotification(
        job.url,
        localize('notificationSavedJob', describeStatus(status)),
        describeJob(job)
      );
    }
  }
}

export async function notifyReminders(
  openJobs: IJob[],
  today: string
): Promise<void> {
  if (!(await canNotify())) {
    return;
  }

  const openCodes = new Set(openJobs.map(job => job.code));
  const dueJobs = (await loadSavedJobs()).filter(({ reminders }) =>
    reminders.some(day => day <= today)
  );

  for (const { job, reminders } of dueJobs) {
    if (openCodes.has(job.code) && job.deadline >= today) {
      await showNotification(
        job.url,
        localize('notificationSavedJob', describeDaysLeft(job.deadline, today)),
        describeJob(job)
      );
    }

    await storeSavedJob({
      job,
      reminders: reminders.filter(day => day > today)
    });
  }
}
