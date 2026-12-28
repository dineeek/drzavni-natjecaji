import { useEffect, useState } from 'react';
import { createRoot } from 'react-dom/client';
import towns from '../meta/towns.json';
import {
  EDUCATION_LEVELS,
  type EducationLevel,
  type IPreferences
} from '../models/preferences.model';
import { localize, type MessageKey } from '../utils/localize';
import { loadPreferences, savePreferences } from '../utils/preferences';
import { ListField } from './list-field';
import './options.css';

const EDUCATION_LABELS: Record<EducationLevel, MessageKey> = {
  primary: 'educationPrimary',
  vocational: 'educationVocational',
  secondary: 'educationSecondary',
  bachelor: 'educationBachelor',
  master: 'educationMaster'
};

function Options() {
  const [preferences, setPreferences] = useState<IPreferences>();
  const [status, setStatus] = useState<MessageKey>();

  useEffect(() => {
    loadPreferences()
      .then(setPreferences)
      .catch(() => setStatus('messageSettingsLoadError'));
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

  const toggleEducation = (level: EducationLevel, isChecked: boolean) =>
    update({
      educationLevels: EDUCATION_LEVELS.filter(other =>
        other === level
          ? isChecked
          : preferences.educationLevels.includes(other)
      )
    });

  return (
    <main>
      <h1>{localize('labelSettings')}</h1>
      <p className="intro">{localize('messageSettingsIntro')}</p>

      <ListField
        label={localize('labelTowns')}
        hint={localize('hintTowns')}
        items={preferences.towns}
        suggestions={towns}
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

      <ListField
        label={localize('labelKeywords')}
        hint={localize('hintKeywords')}
        items={preferences.keywords}
        onChange={keywords => update({ keywords })}
      />

      <p className="status" role="status">
        {status && localize(status)}
      </p>
    </main>
  );
}

document.documentElement.lang = localize('locale');
createRoot(document.getElementById('root')!).render(<Options />);
