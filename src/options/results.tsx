import type { IJob } from '../models/job.model';
import type { IPreferences } from '../models/preferences.model';
import { localize, localizeCount, type MessageKey } from '../utils/localize';
import { hasPreferences, isMatch } from '../utils/match-job';

interface IResultsProps {
  jobs: IJob[];
  preferences: IPreferences;
  status: MessageKey | undefined;
}

const LISTED_TITLES = 3;

function describeTitles(matches: IJob[]): string {
  const titles = [...new Set(matches.map(job => job.title))];
  const listedTitles = titles.slice(0, LISTED_TITLES).join(', ');

  return titles.length > LISTED_TITLES ? `${listedTitles}…` : listedTitles;
}

export function Results({ jobs, preferences, status }: IResultsProps) {
  const matches = jobs.filter(job => isMatch(job, preferences));
  const isShown = jobs.length > 0 && hasPreferences(preferences);

  return (
    <div className="results" role="status">
      {isShown && (
        <div>
          <strong>
            {matches.length
              ? localizeCount('matches', matches.length)
              : localize('messageNoMatches')}
          </strong>
          <p className="hint">
            {matches.length
              ? describeTitles(matches)
              : localize('hintNoResults')}
          </p>
        </div>
      )}
      {status && <span className="hint">{localize(status)}</span>}
    </div>
  );
}
