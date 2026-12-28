import { type ReactNode, useState } from 'react';
import type { IJob } from '../models/job.model';
import { getLocale, localize } from '../utils/localize';
import { hasSimilarWords } from '../utils/word-forms';
import { ArrowIcon, SearchIcon } from './icons';

type SortKey = 'town' | 'pay';

interface IJobTableProps {
  jobs: IJob[];
  renderJob: (job: IJob) => ReactNode;
}

const compareJobs: Record<SortKey, (first: IJob, second: IJob) => number> = {
  town: (first, second) => first.town.localeCompare(second.town, getLocale()),
  pay: (first, second) => first.payCoefficient - second.payCoefficient
};

export function JobTable({ jobs, renderJob }: IJobTableProps) {
  const [searchText, setSearchText] = useState('');
  const [sortKey, setSortKey] = useState<SortKey>('pay');
  const [isAscending, setIsAscending] = useState(false);
  const foundJobs = jobs
    .filter(job =>
      hasSimilarWords(`${job.title} ${job.employer} ${job.town}`, searchText)
    )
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
      className={isAscending ? 'ascending' : undefined}
      aria-pressed={key === sortKey}
      onClick={() => sortBy(key)}
    >
      {label}
      <ArrowIcon />
    </button>
  );

  return (
    <>
      <div className="tools">
        <div className="search">
          <SearchIcon />
          <input
            type="search"
            placeholder={localize('placeholderSearch')}
            aria-label={localize('labelSearch')}
            value={searchText}
            onChange={event => setSearchText(event.target.value)}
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
    </>
  );
}
