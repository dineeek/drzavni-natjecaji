import type { IPreferences } from '../models/preferences.model';

export const PREFERENCES_KEY = 'preferences';

export const EMPTY_PREFERENCES: IPreferences = {
  towns: [],
  educationLevels: [],
  qualifications: [],
  keywords: [],
  showInternal: false,
  notify: false
};

export async function loadPreferences(): Promise<IPreferences> {
  const stored = await chrome.storage.sync.get<{
    [PREFERENCES_KEY]?: IPreferences;
  }>(PREFERENCES_KEY);

  return { ...EMPTY_PREFERENCES, ...stored[PREFERENCES_KEY] };
}

export async function savePreferences(
  preferences: IPreferences
): Promise<void> {
  await chrome.storage.sync.set({ [PREFERENCES_KEY]: preferences });
}
