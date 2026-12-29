import type { IJob } from '../models/job.model';
import { addDays } from './dates';
import { fetchStatuses, OPEN_STATUS } from './fetch-jobs';
import { localize, type MessageKey } from './localize';
import { loadSavedJobs } from './saved-jobs';

export type JobStatuses = Record<string, string | undefined>;

interface IStatus {
  label: MessageKey;
  isFinal?: boolean;
  isNotified?: boolean;
}

interface IStoredStatuses {
  job_statuses?: JobStatuses;
  statuses_checked_on?: string;
}

interface IStatusRefresh {
  statuses: JobStatuses;
  changedJobs: IJob[];
}

export const CANCELLED_STATUS = 'Obustavljen';

const FOLLOWED_DAYS = 365;
const STATUSES = new Map<string | undefined, IStatus>([
  ['Zatvoren za prijavu', { label: 'statusClosed' }],
  ['Provjera formalnih uvjeta', { label: 'statusRequirements' }],
  ['Završena provjera formalnih uvjeta', { label: 'statusRequirementsDone' }],
  [
    'Pozivanje kandidata i postupak testiranja u tijeku',
    { label: 'statusTesting', isNotified: true }
  ],
  [
    'Postupak specifičnog testiranja',
    { label: 'statusSpecificTesting', isNotified: true }
  ],
  ['Završeno specifično testiranje', { label: 'statusSpecificTestingDone' }],
  ['Postupak intervjua', { label: 'statusInterviews', isNotified: true }],
  ['Završen intervju', { label: 'statusInterviewsDone' }],
  [
    'Doneseno rješenje',
    { label: 'statusDecision', isFinal: true, isNotified: true }
  ],
  [
    'Donesena odluka o izboru kandidata',
    { label: 'statusChoice', isFinal: true, isNotified: true }
  ],
  [
    CANCELLED_STATUS,
    { label: 'statusCancelled', isFinal: true, isNotified: true }
  ]
]);

export const isFinalStatus = (status?: string): boolean =>
  !!STATUSES.get(status)?.isFinal;

export const isNotifiedStatus = (status?: string): boolean =>
  !!STATUSES.get(status)?.isNotified;

export function describeStatus(status = ''): string {
  const label = STATUSES.get(status)?.label;

  return label ? localize(label) : status;
}

const loadStored = (): Promise<IStoredStatuses> =>
  chrome.storage.local.get<IStoredStatuses>([
    'job_statuses',
    'statuses_checked_on'
  ]);

export const loadJobStatuses = async (): Promise<JobStatuses> =>
  (await loadStored()).job_statuses ?? {};

export async function refreshJobStatuses(
  openJobs: IJob[],
  today: string
): Promise<IStatusRefresh> {
  const savedJobs = (await loadSavedJobs()).map(({ job }) => job);
  const { job_statuses: knownStatuses = {}, statuses_checked_on: checkedOn } =
    await loadStored();
  const openCodes = new Set(openJobs.map(job => job.code));
  const followedJobs = savedJobs.filter(
    ({ code, deadline }) =>
      !openCodes.has(code) &&
      !isFinalStatus(knownStatuses[code]) &&
      deadline >= addDays(today, -FOLLOWED_DAYS)
  );
  const officialStatuses =
    followedJobs.length && checkedOn !== today
      ? await fetchStatuses([
          ...new Set(followedJobs.map(job => job.deadline))
        ]).catch(() => undefined)
      : undefined;
  const statuses: JobStatuses = Object.fromEntries(
    savedJobs.map(({ code }) => [
      code,
      openCodes.has(code)
        ? OPEN_STATUS
        : (officialStatuses?.get(code) ?? knownStatuses[code])
    ])
  );

  await chrome.storage.local.set<IStoredStatuses>({
    job_statuses: statuses,
    ...(officialStatuses && { statuses_checked_on: today })
  });

  return {
    statuses,
    changedJobs: savedJobs.filter(
      ({ code }) =>
        knownStatuses[code] && statuses[code] !== knownStatuses[code]
    )
  };
}
