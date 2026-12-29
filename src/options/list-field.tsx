import { type FormEvent, useId, useState } from 'react';
import { addItems, readItems } from '../utils/add-items';
import { localize } from '../utils/localize';

interface IListFieldProps {
  label: string;
  hint: string;
  placeholder: string;
  items: string[];
  suggestions: string[];
  listOnlyMessage?: string;
  countJobs?: (item: string) => number;
  onChange: (items: string[]) => void;
}

export function ListField({
  label,
  hint,
  placeholder,
  items,
  suggestions,
  listOnlyMessage,
  countJobs,
  onChange
}: IListFieldProps) {
  const [text, setText] = useState('');
  const [hasUnknownItem, setHasUnknownItem] = useState(false);
  const id = useId();

  const onSubmit = (event: FormEvent<HTMLFormElement>): void => {
    event.preventDefault();

    const typedItems = readItems(text, suggestions);

    if (
      listOnlyMessage &&
      typedItems.some(item => !suggestions.includes(item))
    ) {
      setHasUnknownItem(true);
      return;
    }

    const newItems = addItems(items, typedItems);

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
          onChange={event => {
            setText(event.target.value);
            setHasUnknownItem(false);
          }}
        />
        <datalist id={`${id}-suggestions`}>
          {suggestions.map(suggestion => (
            <option key={suggestion} value={suggestion} />
          ))}
        </datalist>
        <button type="submit">{localize('buttonAdd')}</button>
      </div>
      {hasUnknownItem && (
        <p className="unknown-item" role="alert">
          {listOnlyMessage}
        </p>
      )}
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
