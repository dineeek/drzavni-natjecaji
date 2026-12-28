import { refreshJobs } from '../utils/job-cache';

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
    await refreshJobs();
  } catch (error) {
    console.warn('Job refresh failed', error);
  }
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
