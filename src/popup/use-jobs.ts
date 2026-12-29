import { useEffect, useState } from 'react';
import type { IJob, IJobCache, ISavedJob } from '../models/job.model';
import type { IPreferences } from '../models/preferences.model';
import { getToday } from '../utils/dates';
import { isCacheFresh, loadJobCache, refreshJobs } from '../utils/job-cache';
import { type JobStatuses, loadJobStatuses } from '../utils/job-statuses';
import { filterOpenJobs, isMatch } from '../utils/match-job';
import { canNotify } from '../utils/notifications';
import { loadPreferences } from '../utils/preferences';
import {
  getReminders,
  loadSavedJobs,
  removeSavedJob,
  storeSavedJob
} from '../utils/saved-jobs';
import { markSeen } from '../utils/seen-jobs';

interface IJobView {
  openJobs: IJob[];
  openCodes: Set<string>;
  matches: IJob[];
  preferences: IPreferences;
  statuses: JobStatuses;
  canRemind: boolean;
  payBase: number;
  fetchedAt: number;
}

async function createView(cache: IJobCache): Promise<IJobView> {
  const preferences = await loadPreferences();
  const today = getToday();
  const openJobs = filterOpenJobs(cache.jobs, preferences, today);

  return {
    openJobs,
    openCodes: new Set(
      cache.jobs.filter(job => job.deadline >= today).map(job => job.code)
    ),
    matches: openJobs.filter(job => isMatch(job, preferences)),
    preferences,
    statuses: await loadJobStatuses(),
    canRemind: await canNotify(),
    payBase: cache.payBase,
    fetchedAt: cache.fetchedAt
  };
}

export function useJobs() {
  const [view, setView] = useState<IJobView>();
  const [newCodes, setNewCodes] = useState<string[]>([]);
  const [savedJobs, setSavedJobs] = useState<ISavedJob[]>([]);
  const [hasFailed, setHasFailed] = useState(false);
  const [hasSaveFailed, setHasSaveFailed] = useState(false);
  const [loadCount, setLoadCount] = useState(1);

  useEffect(() => {
    const show = async (cache: IJobCache) => {
      const newView = await createView(cache);
      const unseenCodes = await markSeen(newView.matches, newView.openJobs);

      setNewCodes(codes => [...codes, ...unseenCodes]);
      setView(newView);
    };

    const load = async () => {
      try {
        setSavedJobs(await loadSavedJobs());

        const storedCache = await loadJobCache();

        if (storedCache) {
          await show(storedCache);
        }

        if (!storedCache || !isCacheFresh(storedCache)) {
          await show(await refreshJobs());
        }
      } catch {
        setHasFailed(true);
      }
    };

    load();
  }, [loadCount]);

  const retry = (): void => {
    setHasFailed(false);
    setLoadCount(loadCount + 1);
  };

  const toggleSaved = async (job: IJob): Promise<void> => {
    try {
      if (savedJobs.some(saved => saved.job.code === job.code)) {
        await removeSavedJob(job);
      } else {
        await storeSavedJob({
          job,
          reminders: getReminders(job.deadline, getToday())
        });
      }

      setHasSaveFailed(false);
    } catch {
      setHasSaveFailed(true);
    }

    setSavedJobs(await loadSavedJobs());
  };

  return {
    view,
    newCodes,
    savedJobs,
    hasFailed,
    hasSaveFailed,
    retry,
    toggleSaved
  };
}
