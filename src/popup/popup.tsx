import { createRoot } from 'react-dom/client';
import type { IJob } from '../models/job.model';
import { localize } from '../utils/localize';
import { hasPreferences, isMatch } from '../utils/match-job';
import './popup.css';
import { useJobs } from './use-jobs';

const formatDeadline = (deadline: string): string =>
  new Date(deadline).toLocaleDateString(localize('locale'), {
    timeZone: 'UTC'
  });

function JobList({ jobs }: { jobs: IJob[] }) {
  return (
    <ul>
      {jobs.map(job => (
        <li key={job.code}>
          <a href={job.url} target="_blank" rel="noreferrer">
            {job.title}
          </a>
          <p>
            {job.employer}, {job.town}
          </p>
          <p>{localize('labelDeadline', formatDeadline(job.deadline))}</p>
        </li>
      ))}
    </ul>
  );
}

function Jobs() {
  const { jobs, preferences, hasFailed } = useJobs();

  if (hasFailed) {
    return <p role="alert">{localize('messageLoadError')}</p>;
  }

  if (!jobs) {
    return <p>{localize('messageLoading')}</p>;
  }

  const matches = jobs.filter(job => isMatch(job, preferences));
  const otherJobs = jobs.filter(job => !matches.includes(job));

  return (
    <>
      {hasPreferences(preferences) ? (
        <section className="matches">
          <h1>{localize('labelMatches', String(matches.length))}</h1>
          <JobList jobs={matches} />
        </section>
      ) : (
        <p>{localize('messageNoPreferences')}</p>
      )}
      <section>
        <h2>{localize('labelOtherJobs', String(otherJobs.length))}</h2>
        <JobList jobs={otherJobs} />
      </section>
    </>
  );
}

function Popup() {
  return (
    <main>
      <Jobs />
      <footer>
        <button onClick={() => chrome.runtime.openOptionsPage()}>
          {localize('labelSettings')}
        </button>
      </footer>
    </main>
  );
}

document.documentElement.lang = localize('locale');
createRoot(document.getElementById('root')!).render(<Popup />);
