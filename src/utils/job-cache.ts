import type { IJobCache } from '../models/job.model';
import { fetchOpenJobs } from './fetch-jobs';
import { DEFAULT_PAY_BASE } from './pay';

export const JOB_CACHE_KEY = 'job_cache';
const FRESH_FOR_MS = 15 * 60 * 1000;

export async function loadJobCache(): Promise<IJobCache | undefined> {
  const stored = await chrome.storage.local.get<{
    [JOB_CACHE_KEY]?: IJobCache;
  }>(JOB_CACHE_KEY);

  return stored[JOB_CACHE_KEY];
}

export async function refreshJobs(): Promise<IJobCache> {
  const previousCache = await loadJobCache();
  const { jobs, payBase } = await fetchOpenJobs(previousCache?.jobs);
  const cache: IJobCache = {
    jobs,
    payBase: payBase ?? previousCache?.payBase ?? DEFAULT_PAY_BASE,
    fetchedAt: Date.now()
  };

  await chrome.storage.local.set({ [JOB_CACHE_KEY]: cache });

  return cache;
}

export const isCacheFresh = (cache: IJobCache): boolean =>
  Date.now() - cache.fetchedAt < FRESH_FOR_MS;
