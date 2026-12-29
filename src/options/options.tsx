import { useEffect, useState } from 'react';
import { createRoot } from 'react-dom/client';
import towns from '../meta/towns.json';
import type { IJob } from '../models/job.model';
import {
  EDUCATION_LEVELS,
  type EducationLevel,
  type IPreferences
} from '../models/preferences.model';
import { getToday } from '../utils/dates';
import { loadJobCache, refreshJobs } from '../utils/job-cache';
import { getLocale, localize, type MessageKey } from '../utils/localize';
import { filterOpenJobs, hasKeyword, isInTown } from '../utils/match-job';
import { canNotify, NOTIFICATIONS } from '../utils/notifications';
import { DEFAULT_PAY_BASE, formatEuros } from '../utils/pay';
import {
  EMPTY_PREFERENCES,
  loadPreferences,
  PREFERENCES_KEY,
  savePreferences
} from '../utils/preferences';
import { acceptsQualification, QUALIFICATIONS } from '../utils/qualifications';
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
  const [isNotifying, setIsNotifying] = useState(false);
  const [listedJobs, setListedJobs] = useState<IJob[]>([]);
  const [payBase, setPayBase] = useState(DEFAULT_PAY_BASE);
  const [status, setStatus] = useState<MessageKey>();

  useEffect(() => {
    const load = async () => {
      try {
        setIsNotifying(await canNotify());
        setPreferences(await loadPreferences());
      } catch {
        setStatus('messageSettingsLoadError');
      }
    };

    const loadJobs = async () => {
      try {
        const cache = (await loadJobCache()) ?? (await refreshJobs());

        setListedJobs(cache.jobs);
        setPayBase(cache.payBase);
      } catch (error) {
        console.warn('Job counts are not available', error);
      }
    };

    const followOtherComputers = (
      changes: Record<string, chrome.storage.StorageChange>
    ): void => {
      if (PREFERENCES_KEY in changes) {
        setPreferences({
          ...EMPTY_PREFERENCES,
          ...(changes[PREFERENCES_KEY].newValue as Partial<IPreferences>)
        });
      }
    };

    load();
    loadJobs();
    chrome.storage.sync.onChanged.addListener(followOtherComputers);

    return () =>
      chrome.storage.sync.onChanged.removeListener(followOtherComputers);
  }, []);

  if (!preferences) {
    return <p role="status">{status && localize(status)}</p>;
  }

  const jobs = filterOpenJobs(listedJobs, preferences, getToday());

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

  const countLevel = countJobsBy((job, level) =>
    job.educationLevels.some(other => other === level)
  );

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
      setIsNotifying(false);
      await update({ notify: false });
      await chrome.permissions.remove(NOTIFICATIONS).catch(() => false);
      return;
    }

    const isGranted = await chrome.permissions
      .request(NOTIFICATIONS)
      .catch(() => false);

    if (isGranted) {
      setIsNotifying(true);
      await update({ notify: true });
    } else {
      setStatus('messageNotifyDenied');
    }
  };

  return (
    <main>
      <div className="fields">
        <h1>{localize('labelSettings')}</h1>
        <p className="intro">{localize('messageSettingsIntro')}</p>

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
              {countLevel && <span className="count">{countLevel(level)}</span>}
            </label>
          ))}
        </fieldset>

        <ListField
          label={localize('labelQualifications')}
          hint={localize('hintQualifications')}
          placeholder={localize('placeholderQualifications')}
          items={preferences.qualifications}
          suggestions={QUALIFICATIONS}
          listOnlyMessage={localize('messageListOnly')}
          countJobs={countJobsBy(acceptsQualification)}
          onChange={qualifications => update({ qualifications })}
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

        <ListField
          label={localize('labelKeywords')}
          hint={localize('hintKeywords')}
          placeholder={localize('placeholderKeywords')}
          items={preferences.keywords}
          suggestions={[...new Set(jobs.map(job => job.title))].sort()}
          countJobs={countJobsBy(hasKeyword)}
          onChange={keywords => update({ keywords })}
        />

        <fieldset className="field behavior">
          <legend>{localize('labelInternalAds')}</legend>
          <p className="hint">{localize('hintInternalAds')}</p>
          <label className="check">
            <input
              type="checkbox"
              checked={preferences.showInternal}
              onChange={event => update({ showInternal: event.target.checked })}
            />
            {localize('labelShowInternal')}
          </label>
        </fieldset>

        <fieldset className="field">
          <legend>{localize('labelNotifications')}</legend>
          <p className="hint">{localize('hintNotifications')}</p>
          <label className="check">
            <input
              type="checkbox"
              checked={isNotifying}
              onChange={event => toggleNotify(event.target.checked)}
            />
            {localize('labelNotify')}
          </label>
        </fieldset>

        <p className="pay-note hint">
          {localize('hintPay', formatEuros(payBase, getLocale()))}
        </p>
      </div>

      <Results jobs={jobs} preferences={preferences} status={status} />
    </main>
  );
}

document.documentElement.lang = getLocale();
createRoot(document.getElementById('root')!).render(<Options />);
