import type { IJob } from '../models/job.model';

export const SEEN_CODES_KEY = 'seen_codes';

export async function loadSeenCodes(): Promise<string[]> {
  const stored = await chrome.storage.local.get<{
    [SEEN_CODES_KEY]?: string[];
  }>(SEEN_CODES_KEY);

  return stored[SEEN_CODES_KEY] ?? [];
}

export async function markSeen(
  matches: IJob[],
  openJobs: IJob[]
): Promise<string[]> {
  const seenCodes = await loadSeenCodes();
  const newCodes = matches
    .map(job => job.code)
    .filter(code => !seenCodes.includes(code));
  const openCodes = new Set(openJobs.map(job => job.code));

  await chrome.storage.local.set({
    [SEEN_CODES_KEY]: [...seenCodes, ...newCodes].filter(code =>
      openCodes.has(code)
    )
  });

  return newCodes;
}
