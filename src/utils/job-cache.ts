import type { IJobCache } from '../models/job.model';
import { fetchOpenJobs } from './fetch-jobs';

const JOB_CACHE_KEY = 'job_cache';

export async function loadJobCache(): Promise<IJobCache | undefined> {
  const stored = await chrome.storage.local.get<{
    [JOB_CACHE_KEY]?: IJobCache;
  }>(JOB_CACHE_KEY);

  return stored[JOB_CACHE_KEY];
}

export async function refreshJobs(): Promise<IJobCache> {
  const cache: IJobCache = {
    jobs: await fetchOpenJobs(),
    fetchedAt: Date.now()
  };

  await chrome.storage.local.set({ [JOB_CACHE_KEY]: cache });

  return cache;
}
