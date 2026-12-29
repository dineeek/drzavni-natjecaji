import { type ReactNode, useState } from 'react';
import { createRoot } from 'react-dom/client';
import type { IJob, ISavedJob } from '../models/job.model';
import { formatDay, getToday } from '../utils/dates';
import { OPEN_STATUS } from '../utils/fetch-jobs';
import { getLocale, localize, localizeCount } from '../utils/localize';
import { describeDaysLeft } from '../utils/notifications';
import { SettingsIcon } from './icons';
import { JobRow } from './job-row';
import { JobTable } from './job-table';
import { PopupHeader } from './popup-header';
import './popup.css';
import { useJobs } from './use-jobs';

const formatCheckTime = (fetchedAt: number): string =>
  localize('labelChecked', [
    formatDay(getToday(new Date(fetchedAt)), getLocale()),
    new Date(fetchedAt).toLocaleTimeString(getLocale(), { timeStyle: 'short' })
  ]);

const Footer = ({ children }: { children?: ReactNode }) => (
  <footer>
    <span role="status">{children}</span>
    <button type="button" onClick={() => chrome.runtime.openOptionsPage()}>
      <SettingsIcon />
      {localize('labelSettings')}
    </button>
  </footer>
);

function Popup() {
  const {
    view,
    newCodes,
    savedJobs,
    hasFailed,
    hasSaveFailed,
    retry,
    toggleSaved
  } = useJobs();
  const [searchText, setSearchText] = useState('');
  const today = getToday();

  if (!view) {
    return (
      <main>
        {hasFailed ? (
          <div className="head" role="alert">
            <h1>{localize('messageLoadError')}</h1>
            <p>{localize('hintLoadError')}</p>
            <button type="button" className="set-up" onClick={retry}>
              {localize('buttonRetry')}
            </button>
          </div>
        ) : (
          <p className="head">{localize('messageLoading')}</p>
        )}
        <Footer />
      </main>
    );
  }

  const { openJobs, openCodes, preferences, statuses, canRemind, payBase } =
    view;
  const isSearching = !!searchText.trim();
  const isNew = (job: IJob): boolean => newCodes.includes(job.code);
  const matches = view.matches.toSorted(
    (first, second) =>
      Number(isNew(second)) - Number(isNew(first)) ||
      second.payCoefficient - first.payCoefficient
  );
  const newMatchCount = matches.filter(isNew).length;
  const savedCodes = new Set(savedJobs.map(({ job }) => job.code));
  const otherJobs = openJobs.filter(
    job => !matches.includes(job) && !savedCodes.has(job.code)
  );

  const readStage = ({ code }: IJob): string | undefined =>
    openCodes.has(code) || statuses[code] === OPEN_STATUS
      ? undefined
      : statuses[code];

  const describeMatch = (job: IJob): string => {
    const daysLeft = describeDaysLeft(job.deadline, today);

    return isNew(job) && newMatchCount < matches.length
      ? `${localize('labelNew')} · ${daysLeft}`
      : daysLeft;
  };

  const describeSavedJob = ({
    job,
    reminders
  }: ISavedJob): string | undefined => {
    if (readStage(job)) {
      return undefined;
    }

    if (job.deadline < today) {
      return localize('messageDeadlinePassed');
    }

    if (!openCodes.has(job.code)) {
      return localize('messageNoLongerOpen');
    }

    const daysLeft = describeDaysLeft(job.deadline, today);

    return canRemind && reminders.length
      ? `${daysLeft} · ${localize('labelReminder', formatDay(reminders[0], getLocale()))}`
      : daysLeft;
  };

  const renderJob = (job: IJob, note?: string, status?: string) => (
    <JobRow
      key={job.code}
      job={job}
      payBase={payBase}
      note={note}
      status={status}
      isSaved={savedCodes.has(job.code)}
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
      {matches.length > 0 && !isSearching && (
        <ul className="matches">
          {matches.map(job => renderJob(job, describeMatch(job)))}
        </ul>
      )}
      {savedJobs.length > 0 && !isSearching && (
        <section className="saved">
          <h2>{localize('labelSaved')}</h2>
          <ul>
            {savedJobs.map(savedJob =>
              renderJob(
                savedJob.job,
                describeSavedJob(savedJob),
                readStage(savedJob.job)
              )
            )}
          </ul>
          {!canRemind &&
            savedJobs.some(({ job }) => openCodes.has(job.code)) && (
              <p className="reminders-off">
                {localize('messageRemindersOff')}{' '}
                <button
                  type="button"
                  className="text-button"
                  onClick={() => chrome.runtime.openOptionsPage()}
                >
                  {localize('buttonTurnOnNotifications')}
                </button>
              </p>
            )}
        </section>
      )}
      {openJobs.length ? (
        <JobTable
          heading={localizeCount(
            matches.length || savedJobs.length ? 'otherJobs' : 'openJobs',
            otherJobs.length
          )}
          jobs={isSearching ? openJobs : otherJobs}
          searchText={searchText}
          onSearch={setSearchText}
          renderJob={job =>
            renderJob(
              job,
              localize('labelDeadline', formatDay(job.deadline, getLocale()))
            )
          }
        />
      ) : (
        <p className="nothing-open">{localize('messageNoOpenJobs')}</p>
      )}
      <Footer>
        {hasFailed && `${localize('messageRefreshFailed')} `}
        {hasSaveFailed
          ? localize('messageSaveError')
          : formatCheckTime(view.fetchedAt)}
      </Footer>
    </main>
  );
}

document.documentElement.lang = getLocale();
createRoot(document.getElementById('root')!).render(<Popup />);
