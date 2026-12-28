import type { IPreferences } from '../models/preferences.model';

const PREFERENCES_KEY = 'preferences';

export const EMPTY_PREFERENCES: IPreferences = {
  towns: [],
  educationLevels: [],
  keywords: []
};

export async function loadPreferences(): Promise<IPreferences> {
  const stored = await chrome.storage.sync.get<{
    [PREFERENCES_KEY]?: IPreferences;
  }>(PREFERENCES_KEY);

  return stored[PREFERENCES_KEY] ?? EMPTY_PREFERENCES;
}

export async function savePreferences(
  preferences: IPreferences
): Promise<void> {
  await chrome.storage.sync.set({ [PREFERENCES_KEY]: preferences });
}
