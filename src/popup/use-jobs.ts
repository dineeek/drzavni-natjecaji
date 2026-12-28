import { useEffect, useState } from 'react';
import type { IJob } from '../models/job.model';
import type { IPreferences } from '../models/preferences.model';
import { loadJobCache, refreshJobs } from '../utils/job-cache';
import { EMPTY_PREFERENCES, loadPreferences } from '../utils/preferences';

export function useJobs() {
  const [jobs, setJobs] = useState<IJob[]>();
  const [preferences, setPreferences] =
    useState<IPreferences>(EMPTY_PREFERENCES);
  const [hasFailed, setHasFailed] = useState(false);

  useEffect(() => {
    const load = async () => {
      try {
        setPreferences(await loadPreferences());

        const cache = (await loadJobCache()) ?? (await refreshJobs());

        setJobs(cache.jobs);
      } catch {
        setHasFailed(true);
      }
    };

    load();
  }, []);

  return { jobs, preferences, hasFailed };
}
