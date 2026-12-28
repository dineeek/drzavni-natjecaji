import { loadJobCache } from './job-cache';
import { isMatch } from './match-job';
import { loadPreferences } from './preferences';
import { loadSeenCodes } from './seen-jobs';

const BADGE_COLOR = '#b3261e';

export async function updateBadge(): Promise<void> {
  const [cache, preferences, seenCodes] = await Promise.all([
    loadJobCache(),
    loadPreferences(),
    loadSeenCodes()
  ]);
  const newMatches = (cache?.jobs ?? []).filter(
    job => isMatch(job, preferences) && !seenCodes.includes(job.code)
  );

  await chrome.action.setBadgeBackgroundColor({ color: BADGE_COLOR });
  await chrome.action.setBadgeText({
    text: newMatches.length ? String(newMatches.length) : ''
  });
}
