import { updateBadge } from '../utils/badge';
import { getToday } from '../utils/dates';
import { loadJobCache, refreshJobs } from '../utils/job-cache';
import { isMatch } from '../utils/match-job';
import { notifyNewMatches, notifyReminders } from '../utils/notifications';
import { loadPreferences, PREFERENCES_KEY } from '../utils/preferences';

const REFRESH_ALARM = 'refresh-jobs';
const REFRESH_PERIOD_MINUTES = 180;

async function scheduleRefresh(): Promise<void> {
  if (!(await chrome.alarms.get(REFRESH_ALARM))) {
    await chrome.alarms.create(REFRESH_ALARM, {
      periodInMinutes: REFRESH_PERIOD_MINUTES
    });
  }
}

async function refreshInBackground(): Promise<void> {
  try {
    await updateBadge();

    const previousCache = await loadJobCache();
    const { jobs } = await refreshJobs();

    await updateBadge();

    if (previousCache) {
      const knownCodes = new Set(previousCache.jobs.map(job => job.code));
      const preferences = await loadPreferences();

      await notifyNewMatches(
        jobs.filter(
          job => !knownCodes.has(job.code) && isMatch(job, preferences)
        )
      );
    }

    await notifyReminders(jobs, getToday());
  } catch (error) {
    console.warn('Job refresh failed', error);
  }
}

async function openNotification(url: string): Promise<void> {
  await chrome.tabs.create({ url });
  await chrome.notifications.clear(url);
}

function listenForNotificationClicks(): void {
  chrome.notifications?.onClicked.addListener(openNotification);
}

chrome.runtime.onInstalled.addListener(() => {
  scheduleRefresh();
  refreshInBackground();
});
chrome.runtime.onStartup.addListener(() => {
  scheduleRefresh();
  refreshInBackground();
});
chrome.alarms.onAlarm.addListener(alarm => {
  if (alarm.name === REFRESH_ALARM) {
    refreshInBackground();
  }
});
chrome.storage.onChanged.addListener((changes, areaName) => {
  if (areaName === 'sync' && PREFERENCES_KEY in changes) {
    updateBadge();
  }
});
chrome.permissions.onAdded.addListener(listenForNotificationClicks);
listenForNotificationClicks();
