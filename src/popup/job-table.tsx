import { type ReactNode, useState } from 'react';
import type { IJob } from '../models/job.model';
import { getLocale, localize, localizeCount } from '../utils/localize';
import { hasSimilarWords } from '../utils/word-forms';
import { ArrowIcon, SearchIcon } from './icons';

type SortKey = 'town' | 'pay';

interface IJobTableProps {
  heading: string;
  jobs: IJob[];
  searchText: string;
  onSearch: (searchText: string) => void;
  renderJob: (job: IJob) => ReactNode;
}

const compareJobs: Record<SortKey, (first: IJob, second: IJob) => number> = {
  town: (first, second) => first.town.localeCompare(second.town, getLocale()),
  pay: (first, second) => first.payCoefficient - second.payCoefficient
};

const describeForSearch = (job: IJob): string =>
  [job.title, job.employer, job.department, job.town].join(' ');

export function JobTable({
  heading,
  jobs,
  searchText,
  onSearch,
  renderJob
}: IJobTableProps) {
  const [sortKey, setSortKey] = useState<SortKey>('pay');
  const [isAscending, setIsAscending] = useState(false);
  const foundJobs = jobs
    .filter(job => hasSimilarWords(describeForSearch(job), searchText))
    .sort(
      (first, second) =>
        (isAscending ? 1 : -1) * compareJobs[sortKey](first, second)
    );

  const sortBy = (key: SortKey): void => {
    setIsAscending(key === sortKey ? !isAscending : key === 'town');
    setSortKey(key);
  };

  const renderSortButton = (key: SortKey, label: string) => (
    <button
      type="button"
      className={isAscending && key === sortKey ? 'ascending' : undefined}
      aria-pressed={key === sortKey}
      onClick={() => sortBy(key)}
    >
      {label}
      <ArrowIcon />
    </button>
  );

  return (
    <section className="others">
      <h2>
        {searchText.trim()
          ? localizeCount('foundJobs', foundJobs.length)
          : heading}
      </h2>
      <div className="tools">
        <div className="search">
          <SearchIcon />
          <input
            type="search"
            placeholder={localize('placeholderSearch')}
            aria-label={localize('labelSearch')}
            value={searchText}
            onChange={event => onSearch(event.target.value)}
          />
        </div>
        <div className="columns">
          <span>{localize('labelJob')}</span>
          {renderSortButton('town', localize('labelTown'))}
          {renderSortButton('pay', localize('labelGrossPay'))}
        </div>
      </div>
      {foundJobs.length ? (
        <ul>{foundJobs.map(renderJob)}</ul>
      ) : (
        <p className="empty">{localize('messageNothingFound', searchText)}</p>
      )}
    </section>
  );
}
