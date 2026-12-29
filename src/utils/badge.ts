import { getToday } from './dates';
import { loadJobCache } from './job-cache';
import { filterOpenJobs, isMatch } from './match-job';
import { loadPreferences } from './preferences';
import { loadSeenCodes } from './seen-jobs';

const NEW_COLOR = '#b3261e';
const SEEN_COLOR = '#5e5e59';

export async function updateBadge(): Promise<void> {
  const [cache, preferences, seenCodes] = await Promise.all([
    loadJobCache(),
    loadPreferences(),
    loadSeenCodes()
  ]);
  const matches = filterOpenJobs(
    cache?.jobs ?? [],
    preferences,
    getToday()
  ).filter(job => isMatch(job, preferences));
  const hasNewMatch = matches.some(job => !seenCodes.includes(job.code));

  await chrome.action.setBadgeTextColor({ color: '#ffffff' });
  await chrome.action.setBadgeBackgroundColor({
    color: hasNewMatch ? NEW_COLOR : SEEN_COLOR
  });
  await chrome.action.setBadgeText({
    text: matches.length ? String(matches.length) : ''
  });
}
