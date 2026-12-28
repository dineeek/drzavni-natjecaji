import { createRoot } from 'react-dom/client';
import type { IJob, ISavedJob } from '../models/job.model';
import { formatDay, getToday } from '../utils/dates';
import { getLocale, localize, localizeCount } from '../utils/localize';
import { describeDaysLeft } from '../utils/notifications';
import { SettingsIcon } from './icons';
import { JobRow } from './job-row';
import { JobTable } from './job-table';
import { PopupHeader } from './popup-header';
import './popup.css';
import { useJobs } from './use-jobs';

const getLookKey = (job: IJob): string =>
  [job.title, job.employer, job.town].join('|');

function findLookalikes(jobs: IJob[]): Set<string> {
  const lookKeys = jobs.map(getLookKey);

  return new Set(
    lookKeys.filter((lookKey, index) => lookKeys.indexOf(lookKey) !== index)
  );
}

const formatCheckTime = (fetchedAt: number): string =>
  localize('labelChecked', [
    formatDay(getToday(new Date(fetchedAt)), getLocale()),
    new Date(fetchedAt).toLocaleTimeString(getLocale(), { timeStyle: 'short' })
  ]);

function Popup() {
  const { view, newCodes, savedJobs, hasFailed, retry, toggleSaved } =
    useJobs();
  const today = getToday();

  if (!view) {
    return (
      <main>
        {hasFailed ? (
          <div className="head" role="alert">
            <h1>{localize('messageLoadError')}</h1>
            <button type="button" className="set-up" onClick={retry}>
              {localize('buttonRetry')}
            </button>
          </div>
        ) : (
          <p className="head">{localize('messageLoading')}</p>
        )}
      </main>
    );
  }

  const { openJobs, preferences, canRemind, payBase } = view;
  const isNew = (job: IJob): boolean => newCodes.includes(job.code);
  const matches = view.matches.toSorted(
    (first, second) =>
      Number(isNew(second)) - Number(isNew(first)) ||
      second.payCoefficient - first.payCoefficient
  );
  const newMatchCount = matches.filter(isNew).length;
  const savedCodes = new Set(savedJobs.map(({ job }) => job.code));
  const openCodes = new Set(openJobs.map(job => job.code));
  const otherJobs = openJobs.filter(
    job => !matches.includes(job) && !savedCodes.has(job.code)
  );
  const lookalikes = findLookalikes(openJobs);

  const describeMatch = (job: IJob): string => {
    const daysLeft = describeDaysLeft(job.deadline, today);

    return isNew(job) && newMatchCount < matches.length
      ? `${localize('labelNew')}, ${daysLeft}`
      : daysLeft;
  };

  const describeSavedJob = ({ job, reminders }: ISavedJob): string => {
    if (job.deadline < today) {
      return localize('messageDeadlinePassed');
    }

    if (!openCodes.has(job.code)) {
      return localize('messageNoLongerOpen');
    }

    return canRemind && reminders.length
      ? localize('labelReminder', formatDay(reminders[0], getLocale()))
      : describeDaysLeft(job.deadline, today);
  };

  const renderJob = (job: IJob, note: string) => (
    <JobRow
      key={job.code}
      job={job}
      payBase={payBase}
      note={note}
      isSaved={savedCodes.has(job.code)}
      hasLookalike={lookalikes.has(getLookKey(job))}
      onToggleSaved={toggleSaved}
    />
  );

  return (
    <main>
      <PopupHeader
        preferences={preferences}
        matchCount={matches.length}
        newMatchCount={newMatchCount}
      />
      {matches.length > 0 && (
        <ul className="matches">
          {matches.map(job => renderJob(job, describeMatch(job)))}
        </ul>
      )}
      {savedJobs.length > 0 && (
        <section className="saved">
          <h2>{localize('labelSaved')}</h2>
          <ul>
            {savedJobs.map(savedJob =>
              renderJob(savedJob.job, describeSavedJob(savedJob))
            )}
          </ul>
        </section>
      )}
      {openJobs.length ? (
        <section className="others">
          <h2>
            {localizeCount(
              matches.length || savedJobs.length ? 'otherJobs' : 'openJobs',
              otherJobs.length
            )}
          </h2>
          <JobTable
            jobs={otherJobs}
            renderJob={job =>
              renderJob(
                job,
                localize('labelDeadline', formatDay(job.deadline, getLocale()))
              )
            }
          />
        </section>
      ) : (
        <p className="nothing-open">{localize('messageNoOpenJobs')}</p>
      )}
      <footer>
        <span role="status">
          {hasFailed && `${localize('messageRefreshFailed')} `}
          {formatCheckTime(view.fetchedAt)}
        </span>
        <button type="button" onClick={() => chrome.runtime.openOptionsPage()}>
          <SettingsIcon />
          {localize('labelSettings')}
        </button>
      </footer>
    </main>
  );
}

document.documentElement.lang = getLocale();
createRoot(document.getElementById('root')!).render(<Popup />);
