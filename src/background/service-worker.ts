import { updateBadge } from '../utils/badge';
import { getToday } from '../utils/dates';
import { JOB_CACHE_KEY, loadJobCache, refreshJobs } from '../utils/job-cache';
import { refreshJobStatuses } from '../utils/job-statuses';
import { filterOpenJobs, isMatch } from '../utils/match-job';
import {
  notifyNewMatches,
  notifyReminders,
  notifyStatusChanges
} from '../utils/notifications';
import { loadPreferences, PREFERENCES_KEY } from '../utils/preferences';
import { SEEN_CODES_KEY } from '../utils/seen-jobs';

const REFRESH_ALARM = 'refresh-jobs';
const REFRESH_PERIOD_MINUTES = 180;
const BADGE_KEYS = [PREFERENCES_KEY, JOB_CACHE_KEY, SEEN_CODES_KEY];

let lastBadgeUpdate = Promise.resolve();

// Two updates at once can finish in the wrong order and leave the old number.
function queueBadgeUpdate(): void {
  lastBadgeUpdate = lastBadgeUpdate
    .then(updateBadge)
    .catch(error => console.warn('Badge update failed', error));
}

async function scheduleRefresh(): Promise<void> {
  if (!(await chrome.alarms.get(REFRESH_ALARM))) {
    await chrome.alarms.create(REFRESH_ALARM, {
      periodInMinutes: REFRESH_PERIOD_MINUTES
    });
  }
}

async function refreshInBackground(): Promise<void> {
  queueBadgeUpdate();

  const today = getToday();

  try {
    const previousCache = await loadJobCache();
    const { jobs } = await refreshJobs();

    if (previousCache) {
      const knownCodes = new Set(previousCache.jobs.map(job => job.code));
      const preferences = await loadPreferences();

      await notifyNewMatches(
        filterOpenJobs(jobs, preferences, today).filter(
          job => !knownCodes.has(job.code) && isMatch(job, preferences)
        )
      );
    }

    const { statuses, changedJobs } = await refreshJobStatuses(jobs, today);

    await notifyStatusChanges(changedJobs, statuses);
    await notifyReminders(jobs, today);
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
chrome.storage.onChanged.addListener(changes => {
  if (BADGE_KEYS.some(key => key in changes)) {
    queueBadgeUpdate();
  }
});
chrome.permissions.onAdded.addListener(listenForNotificationClicks);
listenForNotificationClicks();
