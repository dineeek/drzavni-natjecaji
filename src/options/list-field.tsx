import { type FormEvent, useId, useState } from 'react';
import { localize } from '../utils/localize';

interface IListFieldProps {
  label: string;
  hint: string;
  items: string[];
  suggestions?: string[];
  onChange: (items: string[]) => void;
}

export function ListField({
  label,
  hint,
  items,
  suggestions = [],
  onChange
}: IListFieldProps) {
  const [text, setText] = useState('');
  const id = useId();

  const onSubmit = (event: FormEvent<HTMLFormElement>): void => {
    event.preventDefault();

    const newItem = text.trim();
    const isListed = items.some(
      item => item.toLowerCase() === newItem.toLowerCase()
    );

    if (/[\p{L}\d]/u.test(newItem) && !isListed) {
      onChange([...items, newItem]);
    }

    setText('');
  };

  return (
    <form className="field" onSubmit={onSubmit}>
      <label htmlFor={id}>{label}</label>
      <p id={`${id}-hint`} className="hint">
        {hint}
      </p>
      <div className="add-row">
        <input
          id={id}
          type="text"
          autoComplete="off"
          list={`${id}-suggestions`}
          aria-describedby={`${id}-hint`}
          value={text}
          onChange={event => setText(event.target.value)}
        />
        <datalist id={`${id}-suggestions`}>
          {suggestions.map(suggestion => (
            <option key={suggestion} value={suggestion} />
          ))}
        </datalist>
        <button type="submit">{localize('buttonAdd')}</button>
      </div>
      {items.length > 0 && (
        <ul className="items" aria-label={label}>
          {items.map(item => (
            <li key={item}>
              {item}
              <button
                type="button"
                aria-label={localize('buttonRemove', item)}
                onClick={() => onChange(items.filter(other => other !== item))}
              >
                <svg viewBox="0 0 12 12" aria-hidden="true">
                  <path d="M2.5 2.5l7 7m0-7l-7 7" />
                </svg>
              </button>
            </li>
          ))}
        </ul>
      )}
    </form>
  );
}
