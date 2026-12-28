import { useEffect, useState } from 'react';
import { createRoot } from 'react-dom/client';
import towns from '../meta/towns.json';
import type { IJob } from '../models/job.model';
import {
  EDUCATION_LEVELS,
  type EducationLevel,
  type IPreferences
} from '../models/preferences.model';
import { loadJobCache, refreshJobs } from '../utils/job-cache';
import { getLocale, localize, type MessageKey } from '../utils/localize';
import { hasKeyword, isInTown } from '../utils/match-job';
import { canNotify, NOTIFICATIONS } from '../utils/notifications';
import { DEFAULT_PAY_BASE, formatEuros } from '../utils/pay';
import { loadPreferences, savePreferences } from '../utils/preferences';
import { ListField } from './list-field';
import './options.css';
import { Results } from './results';

const EDUCATION_LABELS: Record<EducationLevel, MessageKey> = {
  primary: 'educationPrimary',
  vocational: 'educationVocational',
  secondary: 'educationSecondary',
  bachelor: 'educationBachelor',
  master: 'educationMaster'
};

function Options() {
  const [preferences, setPreferences] = useState<IPreferences>();
  const [jobs, setJobs] = useState<IJob[]>([]);
  const [payBase, setPayBase] = useState(DEFAULT_PAY_BASE);
  const [status, setStatus] = useState<MessageKey>();

  useEffect(() => {
    const load = async () => {
      try {
        const storedPreferences = await loadPreferences();

        setPreferences({ ...storedPreferences, notify: await canNotify() });
      } catch {
        setStatus('messageSettingsLoadError');
      }
    };

    const loadJobs = async () => {
      try {
        const cache = (await loadJobCache()) ?? (await refreshJobs());

        setJobs(cache.jobs);
        setPayBase(cache.payBase);
      } catch (error) {
        console.warn('Job counts are not available', error);
      }
    };

    load();
    loadJobs();
  }, []);

  if (!preferences) {
    return <p role="status">{status && localize(status)}</p>;
  }

  const update = async (changes: Partial<IPreferences>): Promise<void> => {
    const newPreferences = { ...preferences, ...changes };

    setPreferences(newPreferences);

    try {
      await savePreferences(newPreferences);
      setStatus('messageSaved');
    } catch {
      setStatus('messageSaveError');
    }
  };

  const countJobsBy = (fits: (job: IJob, item: string) => boolean) =>
    jobs.length
      ? (item: string) => jobs.filter(job => fits(job, item)).length
      : undefined;

  const toggleEducation = (level: EducationLevel, isChecked: boolean) =>
    update({
      educationLevels: EDUCATION_LEVELS.filter(other =>
        other === level
          ? isChecked
          : preferences.educationLevels.includes(other)
      )
    });

  const toggleNotify = async (isChecked: boolean): Promise<void> => {
    if (!isChecked) {
      await update({ notify: false });
      await chrome.permissions.remove(NOTIFICATIONS).catch(() => false);
      return;
    }

    const isGranted = await chrome.permissions
      .request(NOTIFICATIONS)
      .catch(() => false);

    if (isGranted) {
      await update({ notify: true });
    } else {
      setStatus('messageNotifyDenied');
    }
  };

  return (
    <main>
      <h1>{localize('labelSettings')}</h1>
      <p className="intro">{localize('messageSettingsIntro')}</p>

      <ListField
        label={localize('labelKeywords')}
        hint={localize('hintKeywords')}
        placeholder={localize('placeholderKeywords')}
        items={preferences.keywords}
        suggestions={[...new Set(jobs.map(job => job.title))].sort()}
        countJobs={countJobsBy(hasKeyword)}
        onChange={keywords => update({ keywords })}
      />

      <ListField
        label={localize('labelTowns')}
        hint={localize('hintTowns')}
        placeholder={localize('placeholderTowns')}
        items={preferences.towns}
        suggestions={towns}
        countJobs={countJobsBy(isInTown)}
        onChange={newTowns => update({ towns: newTowns })}
      />

      <fieldset className="field">
        <legend>{localize('labelEducation')}</legend>
        <p className="hint">{localize('hintEducation')}</p>
        {EDUCATION_LEVELS.map(level => (
          <label key={level} className="check">
            <input
              type="checkbox"
              checked={preferences.educationLevels.includes(level)}
              onChange={event => toggleEducation(level, event.target.checked)}
            />
            {localize(EDUCATION_LABELS[level])}
          </label>
        ))}
      </fieldset>

      <fieldset className="field">
        <legend>{localize('labelNotifications')}</legend>
        <p className="hint">{localize('hintNotifications')}</p>
        <label className="check">
          <input
            type="checkbox"
            checked={preferences.notify}
            onChange={event => toggleNotify(event.target.checked)}
          />
          {localize('labelNotify')}
        </label>
      </fieldset>

      <p className="pay-note hint">
        {localize('hintPay', formatEuros(payBase, getLocale()))}
      </p>

      <Results jobs={jobs} preferences={preferences} status={status} />
    </main>
  );
}

document.documentElement.lang = getLocale();
createRoot(document.getElementById('root')!).render(<Options />);
