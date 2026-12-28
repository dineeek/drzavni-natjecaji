import { type FormEvent, useId, useState } from 'react';
import { localize } from '../utils/localize';
import { toPlainText } from '../utils/plain-text';

interface IListFieldProps {
  label: string;
  hint: string;
  placeholder: string;
  items: string[];
  suggestions: string[];
  countJobs?: (item: string) => number;
  onChange: (items: string[]) => void;
}

const addItems = (items: string[], text: string): string[] =>
  text
    .split(',')
    .map(item => item.trim())
    .filter(toPlainText)
    .reduce(
      (list, item) =>
        list.some(other => toPlainText(other) === toPlainText(item))
          ? list
          : [...list, item],
      items
    );

export function ListField({
  label,
  hint,
  placeholder,
  items,
  suggestions,
  countJobs,
  onChange
}: IListFieldProps) {
  const [text, setText] = useState('');
  const id = useId();

  const onSubmit = (event: FormEvent<HTMLFormElement>): void => {
    event.preventDefault();

    const newItems = addItems(items, text);

    if (newItems.length > items.length) {
      onChange(newItems);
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
          placeholder={placeholder}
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
        <ul className="items">
          {items.map(item => (
            <li key={item}>
              {item}
              {countJobs && <span className="count"> {countJobs(item)}</span>}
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
