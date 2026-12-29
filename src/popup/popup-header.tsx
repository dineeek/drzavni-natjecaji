import type { IPreferences } from '../models/preferences.model';
import { describeEducation } from '../utils/education';
import { localize, localizeCount } from '../utils/localize';
import { hasPreferences } from '../utils/match-job';

interface IPopupHeaderProps {
  preferences: IPreferences;
  matchCount: number;
  newMatchCount: number;
}

const describePreferences = (preferences: IPreferences): string =>
  [
    describeEducation(preferences.educationLevels),
    preferences.qualifications.join(', '),
    preferences.towns.join(', '),
    preferences.keywords.join(', ')
  ]
    .filter(Boolean)
    .join(' · ');

export function PopupHeader({
  preferences,
  matchCount,
  newMatchCount
}: IPopupHeaderProps) {
  if (!hasPreferences(preferences)) {
    return (
      <header className="head">
        <h1>{localize('messageNoPreferences')}</h1>
        <p>{localize('hintNoPreferences')}</p>
        <button
          type="button"
          className="set-up"
          onClick={() => chrome.runtime.openOptionsPage()}
        >
          {localize('buttonSetUp')}
        </button>
      </header>
    );
  }

  if (!matchCount) {
    return (
      <header className="head">
        <h1>{localize('messageNoMatches')}</h1>
        <p>{localize('hintNoMatches', describePreferences(preferences))}</p>
        <button
          type="button"
          className="text-button"
          onClick={() => chrome.runtime.openOptionsPage()}
        >
          {localize('buttonChangeSettings')}
        </button>
      </header>
    );
  }

  return (
    <header className="head has-matches">
      <h1>
        {newMatchCount
          ? localizeCount('newMatches', newMatchCount)
          : localizeCount('matches', matchCount)}
      </h1>
      <p>{describePreferences(preferences)}</p>
    </header>
  );
}
