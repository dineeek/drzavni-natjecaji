import type { IJob } from '../models/job.model';
import { describeEducation } from '../utils/education';
import {
  CANCELLED_STATUS,
  describeStatus,
  isFinalStatus
} from '../utils/job-statuses';
import { getLocale, localize, localizeCount } from '../utils/localize';
import { formatGrossPay } from '../utils/pay';
import { StarIcon } from './icons';

interface IJobRowProps {
  job: IJob;
  payBase: number;
  note?: string;
  status?: string;
  isSaved: boolean;
  onToggleSaved: (job: IJob) => void;
}

export function JobRow({
  job,
  payBase,
  note,
  status,
  isSaved,
  onToggleSaved
}: IJobRowProps) {
  const { positions = 1 } = job;
  const facts = [
    describeEducation(job.educationLevels),
    positions > 1 && localizeCount('positions', positions),
    job.isFixedTerm && localize('labelFixedTerm'),
    job.workingHours && localize('labelPartTime', String(job.workingHours))
  ].filter(Boolean);

  return (
    <li className={status === CANCELLED_STATUS ? 'job cancelled' : 'job'}>
      <button
        type="button"
        className="star"
        aria-pressed={isSaved}
        aria-label={localize('buttonSaveJob', job.title)}
        onClick={() => onToggleSaved(job)}
      >
        <StarIcon />
      </button>
      <a
        className="title"
        href={job.url}
        title={[job.title, job.department].filter(Boolean).join('\n')}
        target="_blank"
        rel="noreferrer"
      >
        {job.title}
      </a>
      <span className="town">{job.town}</span>
      <span className="pay">
        {formatGrossPay(job.payCoefficient, payBase, getLocale())}
      </span>
      <div className="info">
        {job.department && <p className="department">{job.department}</p>}
        <p className="detail">
          {job.isInternal && (
            <span className="tag">{localize('labelInternal')}</span>
          )}
          {job.employer}
          {'\u00a0· '}
          <span className="facts">
            {facts.join(' · ')}
            {note && facts.length > 0 && ' · '}
            {note && <span className="note">{note}</span>}
          </span>
        </p>
        {status && (
          <p className={isFinalStatus(status) ? 'stage' : 'stage running'}>
            {describeStatus(status)}
          </p>
        )}
      </div>
    </li>
  );
}
