import type { IJob } from '../models/job.model';
import { describeEducation } from '../utils/education';
import { getLocale, localize } from '../utils/localize';
import { formatGrossPay } from '../utils/pay';
import { StarIcon } from './icons';

interface IJobRowProps {
  job: IJob;
  payBase: number;
  note: string;
  isSaved: boolean;
  hasLookalike: boolean;
  onToggleSaved: (job: IJob) => void;
}

export function JobRow({
  job,
  payBase,
  note,
  isSaved,
  hasLookalike,
  onToggleSaved
}: IJobRowProps) {
  const details = [
    job.employer,
    hasLookalike && job.department,
    describeEducation(job.educationLevels),
    job.isFixedTerm && localize('labelFixedTerm'),
    job.workingHours && localize('labelPartTime', String(job.workingHours))
  ];

  return (
    <li className="job">
      <button
        type="button"
        className="star"
        aria-pressed={isSaved}
        aria-label={localize('buttonSaveJob', job.title)}
        onClick={() => onToggleSaved(job)}
      >
        <StarIcon />
      </button>
      <div>
        <a
          className="title"
          href={job.url}
          title={job.title}
          target="_blank"
          rel="noreferrer"
        >
          {job.title}
        </a>
        <p className="detail">
          {details.filter(Boolean).join(', ')},{' '}
          <span className="note">{note}</span>
        </p>
      </div>
      <span className="town">{job.town}</span>
      <span className="pay">
        {formatGrossPay(job.payCoefficient, payBase, getLocale())}
      </span>
    </li>
  );
}
