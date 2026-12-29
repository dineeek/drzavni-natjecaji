import { afterEach, describe, expect, it, vi } from 'vitest';
import type { IPreferences } from '../models/preferences.model';
import { loadPreferences, savePreferences } from '../utils/preferences';

const stubSyncStorage = (items: Record<string, unknown> = {}) => {
  vi.stubGlobal('chrome', {
    storage: {
      sync: {
        get: async (key: string) => (key in items ? { [key]: items[key] } : {}),
        set: async (newItems: Record<string, unknown>) => {
          Object.assign(items, newItems);
        }
      }
    }
  });
};

describe('preferences', () => {
  afterEach(() => {
    vi.unstubAllGlobals();
  });

  it('should start empty', async () => {
    stubSyncStorage();

    expect(await loadPreferences()).toEqual({
      towns: [],
      educationLevels: [],
      qualifications: [],
      keywords: [],
      showInternal: false,
      notify: false
    });
  });

  it('should load what was saved', async () => {
    const preferences: IPreferences = {
      towns: ['Rijeka'],
      educationLevels: ['master'],
      qualifications: ['Pravo'],
      keywords: ['inspektor'],
      showInternal: true,
      notify: true
    };
    stubSyncStorage();
    await savePreferences(preferences);

    expect(await loadPreferences()).toEqual(preferences);
  });
});
